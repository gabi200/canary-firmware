"""Deterministic fact-checker for local LLM-generated incident briefs and Q&A replies.

Small local models (1.5B–4B on the Raspberry Pi AI HAT+ 2) can occasionally hallucinate
headcounts, times, or percentages — especially in Romanian. This verifier inspects the
generated text against the structured `facts` dict before anything reaches a dispatcher.
If verification fails, callers fall back immediately to the deterministic template.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field

_THINK_TAG = re.compile(r"</?think>", re.I)
_EMAIL = re.compile(r"\b[\w.+-]+@[\w-]+\.[\w.-]+\b")
_PHONE = re.compile(r"(?:\+?\d[\d\s\-()]{6,}\d)")
_TIME_RE = re.compile(r"\b(\d{1,2}:\d{2})\b")
_PCT_RE = re.compile(r"\b(\d+(?:\.\d+)?)\s*%")
_INT_RE = re.compile(r"\b(\d+)\b")
# Control chars other than newline/tab or obvious CJK/Cyrillic garbling in EN/RO text
_GARBLED_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\u4e00-\u9fff\u0400-\u04ff]")


@dataclass(frozen=True)
class VerificationResult:
    ok: bool
    reasons: list[str] = field(default_factory=list)
    checked_numbers: list[str] = field(default_factory=list)


def _allowed_tokens(facts: dict) -> tuple[set[str], set[str], set[str]]:
    """Collect allowed times, percentages, and integers present anywhere in `facts`."""
    times: set[str] = set()
    pcts: set[str] = set()
    ints: set[str] = set()

    def walk(obj: object) -> None:
        if obj is None or isinstance(obj, bool):
            return
        if isinstance(obj, int):
            ints.add(str(obj))
        elif isinstance(obj, float):
            ints.add(str(int(round(obj))))
            if 0.0 <= obj <= 1.0:
                pct = str(int(round(obj * 100)))
                pcts.add(pct)
                ints.add(pct)
        elif isinstance(obj, str):
            for t in _TIME_RE.findall(obj):
                times.add(t)
            for p in _PCT_RE.findall(obj):
                pcts.add(p.rstrip(".0") or "0")
            for n in _INT_RE.findall(obj):
                ints.add(n)
        elif isinstance(obj, dict):
            for v in obj.values():
                walk(v)
        elif isinstance(obj, (list, tuple, set)):
            for item in obj:
                walk(item)

    walk(facts)
    return times, pcts, ints


def verify_brief(text: str | None, facts: dict) -> VerificationResult:
    """Verify that `text` is clean, PII-free, and introduces no invented times, %, or counts."""
    reasons: list[str] = []
    if not text or not text.strip():
        return VerificationResult(ok=False, reasons=["empty_output"])

    cleaned = text.strip()
    if len(cleaned) < 15:
        reasons.append("too_short")
    if _THINK_TAG.search(cleaned):
        reasons.append("think_tag_leak")
    if _GARBLED_RE.search(cleaned):
        reasons.append("garbled_characters")
    if _EMAIL.search(cleaned):
        reasons.append("pii_email_detected")
    for match in _PHONE.findall(cleaned):
        digits = re.sub(r"\D", "", match)
        if len(digits) >= 7:
            reasons.append("pii_phone_detected")
            break

    allowed_times, allowed_pcts, allowed_ints = _allowed_tokens(facts)
    checked: list[str] = []

    # 1. Every HH:MM clock time must appear in facts
    for t in _TIME_RE.findall(cleaned):
        checked.append(t)
        if t not in allowed_times:
            reasons.append(f"invented_time:{t}")

    # 2. Every percentage must match facts (e.g., triangulation confidence)
    for p in _PCT_RE.findall(cleaned):
        norm = str(int(round(float(p))))
        checked.append(f"{p}%")
        if norm not in allowed_pcts and p not in allowed_pcts:
            reasons.append(f"invented_percent:{p}%")

    # 3. Strip verified times and percentages before checking standalone integers
    stripped = _TIME_RE.sub(" ", cleaned)
    stripped = _PCT_RE.sub(" ", stripped)
    for n in _INT_RE.findall(stripped):
        checked.append(n)
        if n not in allowed_ints:
            reasons.append(f"invented_number:{n}")

    return VerificationResult(ok=len(reasons) == 0, reasons=reasons, checked_numbers=checked)
