"""Editable traveler preferences shared by the dashboard and planner."""

from threading import Lock

from travel_ai.database.memory import load_genome, save_genome
from travel_ai.place_planner import INTEREST_CATEGORIES, SIGHTSEEING, STOPS_PER_DAY


_write_lock = Lock()
DISLIKES = sorted(SIGHTSEEING | set().union(*INTEREST_CATEGORIES.values()))
DIETS = ("vegetarian", "vegan", "halal", "kosher", "gluten_free")
ACCESSIBILITY = ("wheelchair", "short_walks")
LODGING = ("hotel", "hostel", "guest_house", "apartment", "motel", "resort", "camp_site")
LIST_FIELDS = {
    "interests": INTEREST_CATEGORIES,
    "dislikes": DISLIKES,
    "dietary": DIETS,
    "accessibility": ACCESSIBILITY,
    "lodging": LODGING,
}


def _saved_choices(profile, field, choices):
    values = profile.get(field)
    return [value for value in values if isinstance(value, str) and value in choices] if isinstance(values, list) else []


def personality(profile):
    pace = profile.get("pace") or profile.get("travel_style")
    return {
        **{field: _saved_choices(profile, field, choices) for field, choices in LIST_FIELDS.items()},
        "pace": pace if isinstance(pace, str) and pace in STOPS_PER_DAY else "balanced",
        "options": [interest for interest in INTEREST_CATEGORIES if interest != "beaches"],
        "dislikeOptions": DISLIKES,
        "dietOptions": DIETS,
        "accessibilityOptions": ACCESSIBILITY,
        "lodgingOptions": LODGING,
    }


def validate_choices(data):
    if not isinstance(data, dict):
        raise ValueError("Submit a traveler personality object.")
    if set(data) - ({"pace"} | LIST_FIELDS.keys()):
        raise ValueError("The request includes unsupported preferences.")
    changes = {}
    if "pace" in data and (not isinstance(data["pace"], str) or data["pace"] not in STOPS_PER_DAY):
        raise ValueError("Choose relaxed, balanced, or packed pacing.")
    if "pace" in data:
        changes["pace"] = data["pace"]
    for field, choices in LIST_FIELDS.items():
        if field not in data:
            continue
        values = data[field]
        if not isinstance(values, list) or len(values) > len(choices) or any(
            not isinstance(value, str) or value not in choices for value in values
        ):
            raise ValueError(f"Choose {field} from the available options.")
        changes[field] = list(dict.fromkeys(values))
    return changes


def update_personality(data):
    changes = validate_choices(data)
    if "pace" in changes:
        changes["travel_style"] = changes["pace"]
    with _write_lock:
        profile = load_genome()
        profile.update(changes)
        save_genome(profile)
    return personality(profile)


def plan_preferences(profile, overrides=None):
    saved = personality(profile)
    return {**saved, **validate_choices(overrides)} if overrides is not None else saved


def preference_exclusion(place, preferences):
    if place.category in preferences["dislikes"]:
        return "Excluded by your trip's categories to avoid."
    if "wheelchair" in preferences["accessibility"] and place.wheelchair != "yes":
        if place.wheelchair in {"no", "limited"}:
            return "Mapped wheelchair access is unavailable or limited."
        return "Wheelchair access is not recorded."
    if place.category in {"restaurant", "café"}:
        missing = set(preferences["dietary"]) - set(place.dietary)
        if missing:
            return "The required dietary options aren't confirmed by the mapped tags."
    return None
