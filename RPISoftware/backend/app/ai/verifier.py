"""Deterministic fact-checker for local LLM-generated incident briefs and Q&A replies.

Small local models (1.5B–4B on the Raspberry Pi AI HAT+ 2) can occasionally hallucinate
headcounts, times, or percentages — especially in Romanian. This verifier inspects the
generated text against the structured `facts` dict before anything reaches a dispatcher.
If verification fails, callers fall back immediately to the deterministic template.
"""

from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass, field
from decimal import Decimal

from app.enums import ALARMED_STATES

_THINK_TAG = re.compile(r"</?think>", re.I)
_EMAIL = re.compile(r"\b[\w.+-]+@[\w-]+\.[\w.-]+\b")
_PHONE = re.compile(r"(?:\+?\d[\d\s\-()]{6,}\d)")
_TIME_RE = re.compile(r"\b(\d{1,2}:\d{2})\b")
_NUMBER = r"[+-]?\d+(?:[.,]+\d+)*"
_PCT_RE = re.compile(rf"(?<!\w)({_NUMBER})\s*%")
_NUMBER_RE = re.compile(rf"(?<!\w)({_NUMBER})(?!\w|[.,]\d)")
_GROUPED_NUMBER = re.compile(r"[+-]?[1-9]\d{0,2}(?:,\d{3})+(?:\.\d+)?")
_AMBIGUOUS_DOT = re.compile(r"[+-]?[1-9]\d{0,2}(?:\.\d{3})+")
_DECIMAL_NUMBER = re.compile(r"[+-]?\d+(?:\.\d+|,\d{1,2})?")
_CLAUSE_START = r"(?:^|(?<=[.!?;\n]))\s*"
_EN_LINK = r"(?:(?:is|are|has been|have been|was|were) )?(?:now )?(?:(?:declared|considered) )?"
_EN_STATUS = r"(?:fully |completely )?(?:all[ -]clear|all safe|safe|resolved|over(?!\s+[+-]?\d)|cleared|clear|normal|ended)"
_RO_LINK = r"(?:este|sunt) (?:acum )?"
_RO_STATUS = r"(?:in siguranta|sigura?|rezolvata?|incheiata?|(?:in stare )?normal[ae])"
_ALL_CLEAR = re.compile(
    rf"(?:\b(?:(?:the )?(?:building|incident|alarm|hazard|evacuation|emergency|situation|area|zone) "
    rf"{_EN_LINK}(?:{_EN_STATUS}|under control|false alarm)|"
    rf"(?:everyone|all (?:the )?(?:residents|occupants|people)) {_EN_LINK}{_EN_STATUS}|"
    rf"(?:it is|it['’]s) (?:{_EN_STATUS}|under control)|"
    rf"(?:cladirea|incidentul|alarma|evacuarea|urgenta|pericolul|situatia|zona|toate zonele|"
    rf"toti (?:locatarii|rezidentii|ocupantii)|toata lumea|totul) {_RO_LINK}"
    rf"(?:{_RO_STATUS}|sub control|in regula|fara pericol|alarma falsa)|"
    rf"(?:incidentul|alarma|evacuarea|urgenta|pericolul) "
    rf"(?:s-a incheiat|a (?:trecut|fost (?:rezolvata?|oprita))))|"
    rf"{_CLAUSE_START}(?:(?:all (?:the )?)?(?:residents|occupants|people) "
    rf"(?:(?:may|can) (?:return|re-?enter|go back)|are all safe)|"
    rf"all[ -]clear|all safe|stand down|false alarm|under control|safe to (?:return|re-?enter|stay|go back)|"
    rf"(?:there (?:is|are) )?no (?:active (?:alarm|incident|hazard|threat)s?|danger|risks?)|"
    rf"no (?:action|evacuation) (?:is )?(?:needed|required)|"
    rf"(?:locatarii |rezidentii )?se pot intoarce|alarma falsa|fara pericol|(?:{_RO_LINK})?sub control|"
    rf"(?:{_EN_LINK}{_EN_STATUS}|(?:{_RO_LINK})?{_RO_STATUS})(?=\s*(?:[.!?;\n]|$))))\b"
)
_NEGATION_BEFORE = re.compile(r"\b(?:not|no\s+longer|nu)\s*$")
# Control chars other than newline/tab or obvious CJK/Cyrillic garbling in EN/RO text
_GARBLED_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\u4e00-\u9fff\u0400-\u04ff]")


@dataclass(frozen=True)
class VerificationResult:
    ok: bool
    reasons: list[str] = field(default_factory=list)
    checked_numbers: list[str] = field(default_factory=list)


def _decimal(value: str) -> Decimal | None:
    if _GROUPED_NUMBER.fullmatch(value):
        return Decimal(value.replace(",", ""))
    if _DECIMAL_NUMBER.fullmatch(value) and not _AMBIGUOUS_DOT.fullmatch(value):
        return Decimal(value.replace(",", "."))
    return None


def _grounded(value: str, allowed: set[Decimal]) -> bool:
    if _AMBIGUOUS_DOT.fullmatch(value):
        # Multiple dots have no valid decimal reading.
        return value.count(".") == 1 and Decimal(value) in allowed and Decimal(value.replace(".", "")) in allowed
    return _decimal(value) in allowed


def _allowed_tokens(facts: dict) -> tuple[set[str], set[Decimal], set[Decimal]]:
    """Collect allowed times, percentages, and numbers present anywhere in `facts`."""
    times: set[str] = set()
    pcts: set[Decimal] = set()
    numbers: set[Decimal] = set()

    def walk(obj: object) -> None:
        if obj is None or isinstance(obj, bool):
            return
        if isinstance(obj, int):
            numbers.add(Decimal(obj))
        elif isinstance(obj, float):
            num = Decimal(str(obj))
            if not num.is_finite():
                return
            numbers.update((num, Decimal(round(num))))
            if 0.0 <= obj <= 1.0:
                pct = num * 100
                pcts.update((pct, Decimal(round(pct))))
        elif isinstance(obj, str):
            for t in _TIME_RE.findall(obj):
                times.add(t)
            pcts.update(num for p in _PCT_RE.findall(obj) if (num := _decimal(p)) is not None)
            stripped = _PCT_RE.sub(" ", _TIME_RE.sub(" ", obj))
            numbers.update(num for n in _NUMBER_RE.findall(stripped) if (num := _decimal(n)) is not None)
        elif isinstance(obj, dict):
            for v in obj.values():
                walk(v)
        elif isinstance(obj, (list, tuple, set)):
            for item in obj:
                walk(item)

    walk(facts)
    return times, pcts, numbers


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
    if facts.get("state") in ALARMED_STATES or facts.get("building_state") in ALARMED_STATES:
        normalized = "".join(
            c for c in unicodedata.normalize("NFKD", cleaned.casefold()) if not unicodedata.combining(c)
        )
        if any(not _NEGATION_BEFORE.search(normalized, 0, match.start()) for match in _ALL_CLEAR.finditer(normalized)):
            reasons.append("contradicts_active_alarm")
    for match in _PHONE.findall(cleaned):
        digits = re.sub(r"\D", "", match)
        if len(digits) >= 7:
            reasons.append("pii_phone_detected")
            break

    allowed_times, allowed_pcts, allowed_numbers = _allowed_tokens(facts)
    checked: list[str] = []

    # 1. Every HH:MM clock time must appear in facts
    for t in _TIME_RE.findall(cleaned):
        checked.append(t)
        if t not in allowed_times:
            reasons.append(f"invented_time:{t}")

    # 2. Every percentage must match facts (e.g., triangulation confidence)
    for p in _PCT_RE.findall(cleaned):
        checked.append(f"{p}%")
        if not _grounded(p, allowed_pcts):
            reasons.append(f"invented_percent:{p}%")

    # 3. Strip verified times and percentages before checking standalone numbers
    stripped = _TIME_RE.sub(" ", cleaned)
    stripped = _PCT_RE.sub(" ", stripped)
    for n in _NUMBER_RE.findall(stripped):
        checked.append(n)
        if not _grounded(n, allowed_numbers):
            reasons.append(f"invented_number:{n}")

    return VerificationResult(ok=len(reasons) == 0, reasons=reasons, checked_numbers=checked)
