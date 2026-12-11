"""Rank mapped accommodation by explicit preferences and trip geography."""

from dataclasses import dataclass
from unicodedata import normalize
from urllib.parse import urlsplit

from travel_ai.discovery import coordinates, distance_km


@dataclass(frozen=True)
class StayAnchor:
    latitude: float
    longitude: float


def parse_anchors(raw):
    if not isinstance(raw, list) or len(raw) > 14:
        raise ValueError("Submit up to 14 itinerary anchors.")
    anchors = []
    for point in raw:
        location = coordinates(point)
        if location is None:
            raise ValueError("An itinerary anchor contains invalid coordinates.")
        anchors.append(StayAnchor(*location))
    return anchors


def listed_website(value):
    if not value:
        return None
    try:
        url = urlsplit(value)
        if url.scheme in {"http", "https"} and url.hostname and not url.username and not url.password:
            return value
    except ValueError:
        pass
    return None


def find_stays(destination, discovery, preferences, anchors):
    wheelchair = "wheelchair" in preferences["accessibility"]
    kinds = preferences["lodging"]
    places = discovery.nearby(
        destination, categories=frozenset({"accommodation"}),
        availability_first=True, wheelchair_required=wheelchair, lodging_types=kinds,
    )
    ranked = []
    for place in places:
        if place.inactive or place.access in {"private", "no"}:
            continue
        if (wheelchair and place.wheelchair != "yes") or (kinds and place.lodging_type not in kinds):
            continue
        legs = [distance_km(anchor, place) for anchor in (anchors or [destination])]
        # Short-walk profiles favor the smallest worst-case distance.
        metric = max(legs) if "short_walks" in preferences["accessibility"] else sum(legs) / len(legs)
        ranked.append((metric, place))
    ranked.sort(key=lambda pair: (pair[0], pair[1].source_url))

    seen, results = set(), []
    for metric, place in ranked:
        identity = normalize("NFKC", place.name).casefold()
        if identity in seen:
            continue
        seen.add(identity)
        results.append({
            "name": place.name, "type": place.lodging_type, "address": place.address,
            "wheelchair": place.wheelchair, "distanceKm": round(metric, 2),
            "source": place.source_url, "website": listed_website(place.website),
        })
        if len(results) == 8:
            break
    return {
        "stays": results,
        "distanceBasis": (
            ("Farthest daily start" if "short_walks" in preferences["accessibility"] else "Average distance to daily starts")
            if anchors else "Distance to destination center"
        ),
        "lodging": kinds, "wheelchairRequired": wheelchair,
        "dietary": preferences["dietary"],
    }
