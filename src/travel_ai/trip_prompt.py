"""Extract a city and duration from common trip prompts."""

import re


def asks_for_whole_region(text):
    return bool(re.match(r"\s*(?:full|whole|all of)\s+", text, re.I))


def parse_prompt(text):
    text = " ".join(text.split()).strip(" .?!")
    count = re.search(r"\b(?:for\s+)?([1-9]\d?)\s+days?\b", text, re.I)
    days = int(count[1]) if count else None
    if days is not None and days > 14:
        raise ValueError("Use up to 14 days per city in this planner.")
    if count:
        text = (text[:count.start()] + text[count.end():]).strip(" ,–-")
    text = re.sub(r"^(?:(?:plan|organize|build|make)(?: me)? (?:a |an |my )?)?(?:trip|tour|itinerary) (?:to|for|in) ", "", text, flags=re.I)
    wide = asks_for_whole_region(text) or bool(re.search(r"\s+tour$", text, re.I))
    text = re.sub(r"^(?:full|whole|all of)\s+|\s+(?:trip|tour|itinerary)$", "", text, flags=re.I).strip()
    return text, days, wide


def regional_destination(match):
    return match.feature_code in {"CONT", "PCL", "PCLI", "PCLD", "PCLF", "PCLIX", "PCLS", "RGN"} or (
        isinstance(match.feature_code, str) and match.feature_code.startswith("ADM")
    )
