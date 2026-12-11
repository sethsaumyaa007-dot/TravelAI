"""Valhalla pedestrian routing and itinerary grouping."""

import json
from math import isfinite

from travel_ai.discovery import DiscoveryUnavailable, ProviderHTTP, coordinates


class WalkingRouter:
    def __init__(self, base_url):
        base_url = base_url.rstrip("/")
        self.http = ProviderHTTP(
            f"{base_url}/sources_to_targets", "Valhalla walking router", ttl=3600
        )
        self.routes = ProviderHTTP(f"{base_url}/route", "Valhalla route geometry", ttl=3600, interval=1)
        self.driving = ProviderHTTP(f"{base_url}/route", "Valhalla driving routes", ttl=3600, interval=1)

    def _legs(self, points, costing, provider):
        query = json.dumps({
            "locations": [{"lat": lat, "lon": lon} for lat, lon in points],
            "costing": costing,
            "shape_format": "polyline6",
        }, separators=(",", ":"))
        legs, _ = provider.get({"json": query}, items_key="trip.legs")
        if len(legs) != len(points) - 1:
            raise DiscoveryUnavailable("The walking router returned an incomplete route.")
        return legs

    def paths(self, points):
        legs = self._legs(points, "pedestrian", self.routes)
        paths = []
        for leg in legs:
            shape = leg.get("shape") if isinstance(leg, dict) else None
            path = decode_shape(shape)
            paths.append(path)
        return paths

    def driving_times(self, points):
        legs = self._legs(points, "auto", self.driving)
        times = []
        for leg in legs:
            summary = leg.get("summary") if isinstance(leg, dict) else None
            seconds = summary.get("time") if isinstance(summary, dict) else None
            if type(seconds) not in (int, float) or not isfinite(seconds) or seconds < 0:
                raise DiscoveryUnavailable("The driving router returned an invalid duration.")
            times.append(seconds)
        return times

    def matrix(self, places):
        points = [{"lat": place.latitude, "lon": place.longitude} for place in places]
        query = json.dumps(
            {"sources": points, "targets": points, "costing": "pedestrian", "units": "kilometers"},
            separators=(",", ":"),
        )
        rows, _ = self.http.get({"json": query}, items_key="sources_to_targets")
        count = len(places)
        if len(rows) != count or any(not isinstance(row, list) or len(row) != count for row in rows):
            raise DiscoveryUnavailable("The walking router returned an incomplete matrix.")
        matrix = []
        for row in rows:
            durations = []
            for leg in row:
                seconds = leg.get("time") if isinstance(leg, dict) else None
                if seconds is not None and (
                    type(seconds) not in (int, float) or not isfinite(seconds) or seconds < 0
                ):
                    raise DiscoveryUnavailable("The walking router returned an invalid duration.")
                durations.append(seconds)
            matrix.append(durations)
        return matrix


def decode_shape(shape):
    """Decode the precision-six latitude/longitude pairs returned by Valhalla."""
    if not isinstance(shape, str):
        raise DiscoveryUnavailable("The walking route has no geometry.")
    values = []
    subtotal = shift = 0
    for character in shape:
        chunk = ord(character) - 63
        if not 0 <= chunk <= 63 or shift > 30:
            raise DiscoveryUnavailable("The walking route geometry is invalid.")
        subtotal |= (chunk & 31) << shift
        if chunk & 32:
            shift += 5
            continue
        values.append(-(subtotal >> 1) - 1 if subtotal & 1 else subtotal >> 1)
        subtotal = shift = 0
    if shift or len(values) < 4 or len(values) % 2:
        raise DiscoveryUnavailable("The walking route geometry is incomplete.")
    lat = lon = 0
    result = []
    for index in range(0, len(values), 2):
        lat += values[index]
        lon += values[index + 1]
        point = coordinates({"lat": lat / 1_000_000, "lon": lon / 1_000_000})
        if point is None:
            raise DiscoveryUnavailable("The walking route coordinates are invalid.")
        result.append(point)
    return result


def group_walkable_days(matrix, days, stops_per_day, *, max_walk_seconds=1800):
    """Start each day with the strongest remaining rank and add routed legs."""
    remaining = list(range(len(matrix)))
    groups = []
    for _ in range(days):
        group = [remaining.pop(0)] if remaining else []
        while group and remaining and len(group) < stops_per_day:
            current = group[-1]
            reachable = [
                index for index in remaining
                if matrix[current][index] is not None and matrix[current][index] <= max_walk_seconds
            ]
            if not reachable:
                break
            next_stop = min(reachable, key=lambda index: (matrix[current][index], index))
            remaining.remove(next_stop)
            group.append(next_stop)
        groups.append(group)
    return groups
