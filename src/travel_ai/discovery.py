"""Destination and place discovery backed by Open-Meteo and Overpass."""

from collections import OrderedDict
from dataclasses import dataclass
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from math import asin, cos, radians, sin, sqrt
from threading import Lock
from time import monotonic, sleep

import requests


GEOCODER_URL = "https://geocoding-api.open-meteo.com/v1/search"
SEARCH_RADIUS_METRES = 5000
OSM_ATTRIBUTION = "© OpenStreetMap contributors (ODbL) https://www.openstreetmap.org/copyright"

# Earlier selectors take precedence when a feature matches multiple categories.
PLACE_TYPES = (
    ("tourism", "museum|gallery", "museum or gallery"),
    ("amenity", "place_of_worship", "place of worship"),
    ("historic", "", "historic site"),
    ("natural", "beach", "beach"),
    ("leisure", "nature_reserve|park", "park or reserve"),
    ("natural", "peak|waterfall", "natural feature"),
    ("leisure", "sports_centre|climbing", "sports or adventure"),
    ("amenity", "restaurant", "restaurant"),
    ("amenity", "cafe", "café"),
    ("amenity", "nightclub|bar|pub", "nightlife"),
    ("shop", "mall|department_store", "shopping"),
    ("amenity", "marketplace", "shopping"),
    ("tourism", "hotel|hostel|guest_house|apartment|motel|resort|camp_site", "accommodation"),
    ("tourism", "attraction|viewpoint|zoo|theme_park", "attraction"),
)


class DiscoveryUnavailable(Exception):
    """A provider is unavailable or returned an incomplete response."""


@dataclass(frozen=True)
class Destination:
    name: str
    label: str
    latitude: float
    longitude: float
    geonames_id: int
    country_code: str | None = None
    feature_code: str | None = None


@dataclass(frozen=True)
class Place:
    name: str
    category: str
    latitude: float
    longitude: float
    source_url: str
    retrieved_at: datetime
    opening_hours: str | None
    address: str | None
    description: str | None
    fee_tag: str | None
    duration_tag: str | None
    verification: str = "mapped; visit details unverified"
    heritage: bool = False
    has_reference: bool = False
    access: str | None = None
    foot_access: str | None = None
    access_conditional: bool = False
    reservation_required: bool = False
    inactive: bool = False
    opening_date: str | None = None
    wheelchair: str | None = None
    dietary: tuple[str, ...] = ()
    lodging_type: str | None = None
    website: str | None = None


def coordinates(record):
    """Return bounded coordinates or None for malformed records."""
    if not isinstance(record, dict):
        return None
    lat, lon = record.get("lat"), record.get("lon")
    if type(lat) in (int, float) and type(lon) in (int, float):
        if -90 <= lat <= 90 and -180 <= lon <= 180:
            return lat, lon
    return None


def distance_km(destination: Destination | Place, place: Place) -> float:
    lat1, lat2 = radians(destination.latitude), radians(place.latitude)
    delta_lon = radians(place.longitude - destination.longitude)
    haversine = sin((lat2 - lat1) / 2) ** 2 + cos(lat1) * cos(lat2) * sin(delta_lon / 2) ** 2
    return 12742 * asin(sqrt(min(1, haversine)))


def retry_delay(value: str) -> float:
    if value.isascii() and value.isdecimal() and len(value) <= 10:
        return max(60, int(value))
    try:
        deadline = parsedate_to_datetime(value)
        return max(60, (deadline - datetime.now(timezone.utc)).total_seconds())
    except (ValueError, TypeError, OverflowError):
        return 60


class ProviderHTTP:
    """Bounded, in-process cache and request pacing for one endpoint."""

    def __init__(self, url: str, name: str, *, ttl: int, interval: int = 2):
        self.url = url
        self.name = name
        self.ttl = ttl
        self.interval = interval
        self.cache = OrderedDict()
        self.next_request = 0.0
        self.lock = Lock()

    def get(self, params: dict, *, items_key: str, wait_for_slot=False):
        key = tuple(sorted(params.items()))
        with self.lock:
            now = monotonic()
            if key in self.cache:
                expires, result = self.cache[key]
                if now < expires:
                    self.cache.move_to_end(key)
                    return result
                del self.cache[key]

            if now < self.next_request:
                if not wait_for_slot or self.next_request - now > self.interval:
                    raise DiscoveryUnavailable(f"{self.name} is cooling down. Try again shortly.")
                sleep(self.next_request - now)
                now = monotonic()
            self.next_request = now + self.interval
            try:
                response = requests.get(
                    self.url,
                    params=params,
                    headers={"User-Agent": "TravelAI/0.1 (destination discovery CLI)"},
                    timeout=(5, 25),
                    allow_redirects=False,
                )
                if response.status_code == 429:
                    self.next_request = monotonic() + retry_delay(response.headers.get("Retry-After", ""))
                    raise DiscoveryUnavailable(f"{self.name} is rate limiting requests.")
                if response.status_code != 200:
                    raise DiscoveryUnavailable(f"{self.name} returned HTTP {response.status_code}.")
                payload = response.json()
            except (requests.RequestException, ValueError) as exc:
                raise DiscoveryUnavailable(f"{self.name} request failed ({type(exc).__name__}).") from exc

            if items_key and (not isinstance(payload, dict) or payload.get("error") or payload.get("remark")):
                raise DiscoveryUnavailable(f"{self.name} returned an incomplete response.")
            # Open-Meteo omits results for unmatched queries.
            items = payload
            for field in items_key.split(".") if items_key else ():
                items = items.get(field, [] if items_key == "results" else None) if isinstance(items, dict) else None
            if not isinstance(items, list):
                raise DiscoveryUnavailable(f"{self.name} returned an invalid list.")

            received = datetime.now(timezone.utc)
            result = items, received
            self.cache[key] = monotonic() + (self.ttl if items else 60), result
            if len(self.cache) > 128:
                self.cache.popitem(last=False)
            return result


class DestinationDiscovery:
    def __init__(self, *, geocoder_url=GEOCODER_URL, geocoder_key=None, overpass_url=None):
        self.geocoder = ProviderHTTP(geocoder_url, "Open-Meteo geocoder", ttl=86400)
        self.geocoder_key = geocoder_key
        self.overpass = (
            ProviderHTTP(overpass_url, "Overpass", ttl=3600) if overpass_url else None
        )

    def search(self, query: str, *, wait_for_slot=False) -> list[Destination]:
        query = " ".join(query.split())
        if not 2 <= len(query) <= 120:
            raise ValueError("Enter a destination name between 2 and 120 characters.")
        params = {"name": query, "count": 5, "language": "en"}
        if self.geocoder_key:
            params["apikey"] = self.geocoder_key
        pacing = {"wait_for_slot": True} if wait_for_slot else {}
        rows, _ = self.geocoder.get(params, items_key="results", **pacing)
        destinations = []
        for row in rows:
            if not isinstance(row, dict):
                continue
            point = coordinates({"lat": row.get("latitude"), "lon": row.get("longitude")})
            if point is None or not isinstance(row.get("name"), str) or type(row.get("id")) is not int:
                continue
            parts = (row["name"], row.get("admin1"), row.get("country"))
            label = ", ".join(dict.fromkeys(part for part in parts if isinstance(part, str) and part))
            code = row.get("country_code")
            feature = row.get("feature_code")
            destinations.append(Destination(row["name"], label, *point, row["id"], code, feature))
        if rows and not destinations:
            raise DiscoveryUnavailable("Open-Meteo returned invalid destination records.")
        return destinations

    def nearby(
        self, destination: Destination, *, categories: frozenset[str] = frozenset(),
        availability_first: bool = False, wheelchair_required: bool = False, dietary=(),
        lodging_types=(),
    ) -> list[Place]:
        if self.overpass is None:
            raise DiscoveryUnavailable("Set TRAVELAI_OVERPASS_URL to an Overpass interpreter endpoint.")
        point = coordinates({"lat": destination.latitude, "lon": destination.longitude})
        if point is None:
            raise ValueError("Destination coordinates are invalid.")
        lat, lon = point
        around = f"(around:{SEARCH_RADIUS_METRES},{lat:.6f},{lon:.6f})"
        # Use an indexed bounding box for ordinary city searches. Keep the
        # radius query near the poles and antimeridian where boxes wrap.
        if availability_first:
            latitude_span = SEARCH_RADIUS_METRES / 110000
            longitude_span = latitude_span / max(0.01, cos(radians(abs(lat) + latitude_span)))
            if abs(lat) + latitude_span < 90 and abs(lon) + longitude_span < 180:
                around = f"({lat - latitude_span:.6f},{lon - longitude_span:.6f},{lat + latitude_span:.6f},{lon + longitude_span:.6f})"
        selectors = []
        timed_selectors = []
        wheelchair = '["wheelchair"="yes"]' if wheelchair_required else ""
        diet = "".join(
            f'["diet:{need}"~"^(yes|only)$"]' for need in dietary
            if need in {"vegetarian", "vegan", "halal", "kosher", "gluten_free"}
        )
        for key, pattern, category in PLACE_TYPES:
            if categories and category not in categories:
                continue
            if category == "accommodation" and lodging_types:
                pattern = "|".join(kind for kind in pattern.split("|") if kind in lodging_types)
                if not pattern:
                    continue
            filter_tag = f'["{key}"~"^({pattern})$"]' if pattern else f'["{key}"]'
            selector = f'nwr{around}["name"]{filter_tag}{wheelchair}'
            if category in {"restaurant", "café"}:
                selector += diet
            selectors.append(selector + ";")
            timed_selectors.append(selector + '["opening_hours"];')
        selection = "".join(selectors)
        if categories == {"accommodation"}:
            query = "[out:json][timeout:18];(" + selection + ");out center qt 120;"
        elif availability_first:
            # Sample tagged venues independently so densely mapped landmarks
            # without hours cannot crowd them out of the bounded response.
            timed = "".join(timed_selectors)
            query = "[out:json][timeout:18];(" + timed + ");out center qt 140;"
        else:
            query = "[out:json][timeout:18];(" + selection + ");out center 300;"
        rows, received = self.overpass.get({"data": query}, items_key="elements")
        places = {}
        for row in rows:
            place = parse_place(row, received)
            if place:
                places[place.source_url] = place
        return sorted(
            (place for place in places.values() if distance_km(destination, place) <= SEARCH_RADIUS_METRES / 1000),
            key=lambda place: (distance_km(destination, place), place.source_url),
        )


def parse_place(row, received: datetime) -> Place | None:
    if not isinstance(row, dict):
        return None
    tags = row.get("tags")
    kind, identifier = row.get("type"), row.get("id")
    point = coordinates(row.get("center", row))
    if (
        not isinstance(tags, dict)
        or kind not in ("node", "way", "relation")
        or type(identifier) is not int
        or identifier < 1
        or point is None
    ):
        return None

    def tag(key):
        value = tags.get(key)
        if isinstance(value, str):
            return " ".join(value.split()) or None
        return None

    name = tag("name:en") or tag("name")
    if not name:
        return None
    for key, pattern, category in PLACE_TYPES:
        value = tag(key)
        if value and (not pattern or value in pattern.split("|")):
            break
    else:
        return None

    street = " ".join(filter(None, (tag("addr:housenumber"), tag("addr:street"))))
    address = ", ".join(filter(None, (street, tag("addr:city"), tag("addr:postcode"))))
    return Place(
        name, category, *point, f"https://www.openstreetmap.org/{kind}/{identifier}",
        received, tag("opening_hours"), address or None, tag("description"), tag("fee"), tag("duration"),
        heritage=bool(tag("heritage") not in (None, "no")),
        has_reference=bool(tag("wikipedia") or tag("wikidata")),
        access=tag("access"),
        foot_access=tag("foot"),
        access_conditional=bool(tag("access:conditional") or tag("foot:conditional")),
        reservation_required=any(tag(key) in {"required", "only"} for key in ("reservation", "appointment")),
        inactive=any(
            key.startswith(("disused:", "abandoned:", "construction:"))
            or (key in {"disused", "abandoned", "closed", "construction"} and value == "yes")
            for key, value in tags.items()
        ),
        opening_date=tag("opening_date"),
        wheelchair=tag("wheelchair"),
        dietary=tuple(
            key.removeprefix("diet:") for key, value in tags.items()
            if key.startswith("diet:") and value in ("yes", "only")
        ),
        lodging_type=tag("tourism") if category == "accommodation" else None,
        website=tag("website") or tag("contact:website"),
    )
