"""Rank mapped places and group a short list into provisional trip days."""

import unicodedata

from travel_ai.discovery import Destination, Place, distance_km


INTEREST_CATEGORIES = {
    "culture": {"museum or gallery", "historic site", "place of worship"},
    "history": {"historic site", "museum or gallery", "place of worship"},
    "art": {"museum or gallery"},
    "nature": {"park or reserve", "natural feature", "beach"},
    "beach": {"beach"},
    "beaches": {"beach"},
    "adventure": {"sports or adventure", "natural feature"},
    "food": {"restaurant", "café"},
    "shopping": {"shopping"},
    "nightlife": {"nightlife"},
}
SIGHTSEEING = frozenset({
    "museum or gallery", "historic site", "place of worship", "park or reserve",
    "natural feature", "beach", "attraction", "sports or adventure",
})
STOPS_PER_DAY = {"relaxed": 2, "balanced": 3, "packed": 4}


def preferred_categories(interests: list[str]) -> frozenset[str]:
    return frozenset(
        category
        for interest in interests
        for category in INTEREST_CATEGORIES.get(interest.strip().casefold(), ())
    )


def rank_places(destination: Destination, places: list[Place], preferences: frozenset[str]) -> list[Place]:
    candidates = (place for place in places if place.category in SIGHTSEEING | preferences)
    ranked = sorted(
        candidates,
        key=lambda place: (
            place.category not in preferences,
            not place.heritage,
            not place.has_reference,
            distance_km(destination, place),
            place.source_url,
        ),
    )
    unique = {}
    for place in ranked:
        name = unicodedata.normalize("NFKC", place.name).casefold()
        unique.setdefault(name, place)
    return list(unique.values())


def build_days(ranked: list[Place], days: int, pace: str) -> list[list[Place]]:
    remaining = list(ranked)
    itinerary = []
    for _ in range(days):
        stops = remaining[:1]
        del remaining[:1]
        while stops and remaining and len(stops) < STOPS_PER_DAY[pace]:
            # Keep each stop within the day's neighborhood and prefer higher ranks.
            nearby = next(
                (place for place in remaining if distance_km(stops[0], place) <= 1.5),
                None,
            )
            if nearby is None:
                break
            stops.append(nearby)
            remaining.remove(nearby)
        if len(stops) > 2:
            stops[1:] = sorted(stops[1:], key=lambda place: distance_km(stops[0], place))
        itinerary.append(stops)
    return itinerary
