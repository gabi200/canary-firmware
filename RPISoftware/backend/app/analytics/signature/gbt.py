"""Pure-Python Gradient-Boosted Trees (GBT) shadow evaluator for hazard signatures.

Evaluates a multi-class boosted regression tree ensemble exported as JSON, with zero
third-party dependencies (no numpy, no scikit-learn, no xgboost) so it runs directly
on the Raspberry Pi hub alongside the rules engine and random-forest shadow model.

Each class k starts at `base_score[k]` and accumulates `learning_rate * leaf_value`
across its sequence of regression trees, with native `missing_left` branching for
`None` features. Final class probabilities are computed via numerically stable softmax.
A missing or invalid model file disables the GBT shadow output and never raises.
"""

from __future__ import annotations

import json
import logging
import math
from dataclasses import dataclass
from pathlib import Path

from app.analytics.signature.features import FEATURE_NAMES, SignatureFeatures

log = logging.getLogger("canary.signature.gbt")

MODEL_PATH = Path(__file__).with_name("signature_gbt_v1.json")
CLASSES: tuple[str, ...] = (
    "normal",
    "smouldering_fire",
    "flaming_fire",
    "gas_leak",
    "steam",
    "cooking",
    "aerosol",
)
_TREE_KEYS = ("feature", "threshold", "left", "right", "value", "missing_left")


@dataclass(frozen=True)
class GbtPrediction:
    label: str
    confidence: float
    probabilities: dict[str, float]
    model_version: str


@dataclass(frozen=True)
class GbtModel:
    version: str
    classes: tuple[str, ...]
    learning_rate: float
    base_score: tuple[float, ...]
    trees: tuple[tuple[dict, ...], ...]  # trees[class_idx] -> sequence of regression trees


def _validate_tree(tree: object, n_features: int) -> dict:
    if not isinstance(tree, dict):
        raise ValueError("tree must be a dict")
    try:
        n = len(tree["left"])
        if n == 0 or any(len(tree[key]) != n for key in _TREE_KEYS):
            raise ValueError("tree arrays differ in length")
        for idx in range(n):
            left = tree["left"][idx]
            right = tree["right"][idx]
            if left == -1:
                if not isinstance(tree["value"][idx], (int, float)):
                    raise ValueError("leaf value must be numeric")
            else:
                feat = tree["feature"][idx]
                if not isinstance(feat, int) or feat < 0 or feat >= n_features:
                    raise ValueError(f"invalid feature index {feat!r}")
                if not (0 <= left < n and 0 <= right < n):
                    raise ValueError("child index out of range")
    except (KeyError, TypeError) as exc:
        raise ValueError(f"malformed tree: {exc!r}") from exc
    return tree


def gbt_from_dict(data: object) -> GbtModel:
    if not isinstance(data, dict):
        raise ValueError("model root must be a dict")
    try:
        if list(data["feature_names"]) != list(FEATURE_NAMES):
            raise ValueError("feature_names do not match FEATURE_NAMES")
        version = str(data["version"])
        classes = tuple(str(c) for c in data["classes"])
        learning_rate = float(data["learning_rate"])
        raw_base = data.get("base_score", 0.0)
        if isinstance(raw_base, (int, float)):
            base_score = tuple(float(raw_base) for _ in classes)
        else:
            base_score = tuple(float(v) for v in raw_base)
            if len(base_score) != len(classes):
                raise ValueError("base_score length does not match classes")
        raw_trees = data["trees"]
        if isinstance(raw_trees, dict):
            trees_by_class = tuple(
                tuple(_validate_tree(t, len(FEATURE_NAMES)) for t in raw_trees[c])
                for c in classes
            )
        else:
            if len(raw_trees) != len(classes):
                raise ValueError("trees outer length does not match classes")
            trees_by_class = tuple(
                tuple(_validate_tree(t, len(FEATURE_NAMES)) for t in class_trees)
                for class_trees in raw_trees
            )
    except (KeyError, TypeError, ValueError) as exc:
        raise ValueError(f"malformed GBT model: {exc}") from exc

    if not classes or any(len(ct) == 0 for ct in trees_by_class):
        raise ValueError("GBT model must have non-empty classes and trees per class")
    if not math.isfinite(learning_rate) or learning_rate <= 0.0:
        raise ValueError("learning_rate must be positive and finite")
    return GbtModel(version, classes, learning_rate, base_score, trees_by_class)


def load_gbt(path: Path = MODEL_PATH) -> GbtModel:
    with open(path, encoding="utf-8") as fh:
        return gbt_from_dict(json.load(fh))


def _eval_tree(tree: dict, x: list[float | None]) -> float:
    left, right = tree["left"], tree["right"]
    feature, threshold, missing_left = tree["feature"], tree["threshold"], tree["missing_left"]
    node = 0
    for _ in range(len(left)):  # bounded: malformed cyclic tree cannot loop forever
        if left[node] == -1:
            return float(tree["value"][node])
        value = x[feature[node]]
        if value is None or (isinstance(value, float) and not math.isfinite(value)):
            go_left = bool(missing_left[node])
        else:
            go_left = value <= threshold[node]
        node = left[node] if go_left else right[node]
    raise ValueError("tree deeper than its node count")


def _softmax(logits: list[float]) -> list[float]:
    m = max(logits)
    exps = [math.exp(z - m) for z in logits]
    total = sum(exps)
    return [e / total for e in exps]


def predict_proba(model: GbtModel, features: SignatureFeatures) -> dict[str, float]:
    x = features.as_vector()
    logits = list(model.base_score)
    lr = model.learning_rate
    for k, class_trees in enumerate(model.trees):
        acc = logits[k]
        for tree in class_trees:
            acc += lr * _eval_tree(tree, x)
        logits[k] = acc
    probs = _softmax(logits)
    return {cls: round(p, 6) for cls, p in zip(model.classes, probs)}


_cache: dict[Path, GbtModel | None] = {}


def clear_cache() -> None:
    _cache.clear()


def loaded_version(path: Path = MODEL_PATH) -> str | None:
    if path not in _cache:
        try:
            _cache[path] = load_gbt(path)
        except (OSError, ValueError) as exc:
            log.warning("signature GBT model %s unavailable: %s", path, exc)
            _cache[path] = None
    model = _cache[path]
    return model.version if model is not None else None


def predict_gbt(features: SignatureFeatures, path: Path = MODEL_PATH) -> GbtPrediction | None:
    if path not in _cache:
        try:
            _cache[path] = load_gbt(path)
        except (OSError, ValueError) as exc:
            log.warning("signature GBT model %s unavailable: %s", path, exc)
            _cache[path] = None
    model = _cache[path]
    if model is None:
        return None
    try:
        probs = predict_proba(model, features)
    except (IndexError, TypeError, ValueError) as exc:
        log.warning("signature GBT model %s failed: %s", path, exc)
        return None
    best_label = max(model.classes, key=lambda c: probs[c])
    return GbtPrediction(
        label=best_label,
        confidence=probs[best_label],
        probabilities=probs,
        model_version=model.version,
    )
