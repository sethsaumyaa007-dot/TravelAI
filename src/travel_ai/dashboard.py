"""Serve the TravelAI dashboard and its destination planning API locally."""

import argparse
import json
import os
from datetime import timedelta
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from types import SimpleNamespace
from urllib.parse import parse_qs, urlsplit

from travel_ai.booking import BookingDemand
from travel_ai.database.memory import load_genome
from travel_ai.discovery import GEOCODER_URL, DestinationDiscovery, DiscoveryUnavailable, coordinates
from travel_ai.lodging import find_stays, parse_anchors
from travel_ai.official_venues import OfficialVenues
from travel_ai.personality import personality, plan_preferences, preference_exclusion, update_personality
from travel_ai.place_planner import SIGHTSEEING, STOPS_PER_DAY, preferred_categories, rank_places
from travel_ai.scheduling import schedule_trip, trip_dates
from travel_ai.trip_prompt import asks_for_whole_region, parse_prompt, regional_destination
from travel_ai.tours import plan_tour
from travel_ai.venue_availability import HolidayCalendar, mapped_availability
from travel_ai.walking import WalkingRouter, group_walkable_days


def mapped_stop(place):
    return {
        "name": place.name,
        "category": place.category,
        "source": place.source_url,
        "latitude": place.latitude,
        "longitude": place.longitude,
        "hours": place.opening_hours,
        "wheelchair": place.wheelchair,
        "dietary": place.dietary if place.category in {"restaurant", "café"} else (),
    }


def schedule_discovered(trip, ranked, destination, dates, holidays, router, official, excluded, max_walk_seconds):
    # Some venues move a weekly closure to the next working day after a holiday.
    holiday_dates = [dates[0] - timedelta(days=i) for i in range(6, 0, -1)] + dates
    holiday_status = holidays.for_dates(destination.country_code, holiday_dates)
    places = []
    checks = {}
    official_results = {}
    for place in ranked:
        official_days = official.check(place, dates, holiday_status) if official else {}
        official_results[place.source_url] = official_days
        by_day = {}
        for day in dates:
            finding = official_days.get(day)
            if finding and not finding.fallback:
                by_day[day] = finding.windows, finding.reason
            else:
                by_day[day] = mapped_availability(place, day, holiday_status[day])
        if any(windows for windows, _ in by_day.values()):
            places.append(place)
            checks[place.source_url] = by_day
        else:
            reasons = dict.fromkeys(reason for _, reason in by_day.values())
            excluded.append({
                "name": place.name, "reason": " ".join(reasons),
                "source": next((finding.source for finding in official_days.values()), place.source_url),
            })
        if len(places) == 9:
            break

    matrix = router.matrix(places) if len(places) > 1 else ([[0]] if places else [])
    trip["days"] = [[mapped_stop(place) for place in places]]
    result = schedule_trip(
        trip, matrix, dates, check=lambda stop, day: checks[stop["source"]][day], compare=False,
        max_walk_seconds=max_walk_seconds,
    )
    for day, stops in zip(dates, result["days"]):
        for stop in stops:
            finding = official_results[stop["source"]].get(day)
            if finding:
                stop["officialSource"] = finding.source
                if finding.hours_note:
                    stop["visitorInfo"] = finding.hours_note
                elif finding.fallback:
                    stop["officialNote"] = finding.reason
    result["officialClosures"] = [
        {"date": day.isoformat(), "name": place.name, "source": finding.source, "reason": finding.reason}
        for place in ranked
        for day, finding in official_results.get(place.source_url, {}).items()
        if finding.reason and not finding.fallback
    ]
    result["unscheduled"].extend(excluded[:8])
    result["additionalHeld"] = max(0, len(excluded) - 8)
    result["availabilityNote"] = (
        "Official venue schedules take priority where supported. Other visits are provisional "
        "and use OpenStreetMap and the public holiday calendar."
    )
    result["publicHolidays"] = [day.isoformat() for day in dates if holiday_status[day] is True]
    result["dayNotes"] = [
        "Public holiday. A venue needs an explicit holiday schedule or date-specific hours to be included."
        if holiday_status[day] is True else ""
        for day in dates
    ]
    if any(holiday_status[day] is None for day in dates):
        result["availabilityNote"] += " Some dates were held for holiday review."
    return result


def make_plan(destination, discovery, router, profile, dates=None, holidays=None, official=None, overrides=None):
    preferences_profile = plan_preferences(profile, overrides)
    interests = preferences_profile["interests"]
    preferences = preferred_categories(interests)
    pace = preferences_profile["pace"]
    saved_days = profile.get("days")
    day_count = saved_days if type(saved_days) is int and 1 <= saved_days <= 14 else 3
    per_day = STOPS_PER_DAY[pace]
    # A 9×9 matrix fits the public demo service's pedestrian request limit.
    candidates = discovery.nearby(
        destination, categories=preferences or SIGHTSEEING, availability_first=bool(dates),
        wheelchair_required="wheelchair" in preferences_profile["accessibility"],
        dietary=preferences_profile["dietary"],
    )
    ranked = rank_places(destination, candidates, preferences)
    eligible, excluded = [], []
    for place in ranked:
        reason = preference_exclusion(place, preferences_profile)
        if reason:
            excluded.append({"name": place.name, "reason": reason, "source": place.source_url})
        else:
            eligible.append(place)
    trip = {
        "destination": destination.label, "interests": interests, "pace": pace,
        "dislikes": preferences_profile["dislikes"], "dietary": preferences_profile["dietary"],
        "accessibility": preferences_profile["accessibility"], "overridden": bool(overrides),
    }
    max_walk_seconds = 600 if "short_walks" in trip["accessibility"] else 1800
    if dates:
        return schedule_discovered(
            trip, eligible, destination, dates, holidays, router, official, excluded, max_walk_seconds,
        )
    places = eligible[:min(9, day_count * per_day + 2)]
    if not places:
        return {**trip, "days": [[] for _ in range(day_count)], "unscheduled": excluded[:8]}
    matrix = router.matrix(places) if len(places) > 1 else [[0]]
    groups = group_walkable_days(matrix, day_count, per_day, max_walk_seconds=max_walk_seconds)
    days = []
    for group in groups:
        stops = []
        for position, index in enumerate(group):
            place = places[index]
            stops.append({
                **mapped_stop(place),
                "walkSeconds": matrix[group[position - 1]][index] if position else None,
            })
        days.append(stops)
    return {**trip, "days": days, "unscheduled": excluded[:8],
            "additionalHeld": max(0, len(excluded) - 8)}


def route_reviewed_trip(trip, router, dates=None):
    """Route the original shortlist or reschedule it for explicit travel dates."""
    stops = [stop for day in trip["days"] for stop in day]
    if not 1 <= len(stops) <= 9:
        raise ValueError("A reviewed trip must contain 1–9 stops.")
    points = []
    for stop in stops:
        point = coordinates({"lat": stop["latitude"], "lon": stop["longitude"]})
        if point is None or urlsplit(stop["source"]).scheme != "https":
            raise ValueError("Reviewed stops require valid coordinates and HTTPS sources.")
        points.append(SimpleNamespace(latitude=point[0], longitude=point[1]))
    matrix = router.matrix(points) if len(points) > 1 else [[0]]
    if dates:
        return schedule_trip(trip, matrix, dates)
    days = []
    offset = 0
    for day in trip["days"]:
        routed = []
        for position, stop in enumerate(day):
            index = offset + position
            seconds = matrix[index - 1][index] if position else None
            if position and seconds is None:
                raise DiscoveryUnavailable("A reviewed stop has no walking route from the previous stop.")
            routed.append({**stop, "walkSeconds": seconds})
        days.append(routed)
        offset += len(day)
    return {**trip, "days": days}


def serve(argv, frontend: Path):
    parser = argparse.ArgumentParser(prog="python main.py dashboard")
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--reviewed-trip", type=Path, help="Load a reviewed itinerary JSON file")
    options = parser.parse_args(argv)
    property_map = os.environ.get("TRAVELAI_BOOKING_PROPERTY_MAP")
    properties = {}
    if property_map:
        try:
            properties = json.loads(Path(property_map).read_text(encoding="utf-8"))
            if not isinstance(properties, dict):
                parser.error("The booking property map must be a JSON object.")
        except (OSError, ValueError):
            parser.error("Could not read the booking property map.")
    booking = BookingDemand(
        os.environ.get("TRAVELAI_BOOKING_TOKEN"), os.environ.get("TRAVELAI_BOOKING_AFFILIATE_ID"), properties,
    )
    discovery = DestinationDiscovery(
        geocoder_url=os.environ.get("TRAVELAI_GEOCODER_URL", GEOCODER_URL),
        geocoder_key=os.environ.get("TRAVELAI_GEOCODER_KEY"),
        overpass_url=os.environ.get("TRAVELAI_OVERPASS_URL"),
    )
    router_url = os.environ.get("TRAVELAI_VALHALLA_URL")
    router = WalkingRouter(router_url) if router_url else None
    holidays = HolidayCalendar(os.environ.get("TRAVELAI_HOLIDAY_URL", "https://date.nager.at/api/v3"))
    source_file = Path(os.environ.get(
        "TRAVELAI_OFFICIAL_VENUES", frontend.parent / "config" / "official-venues.json",
    ))
    try:
        official = OfficialVenues(json.loads(source_file.read_text(encoding="utf-8")))
    except (OSError, ValueError):
        parser.error("Could not read the official venue configuration.")
    tours = json.loads((frontend.parent / "config" / "tours.json").read_text(encoding="utf-8"))
    reviewed = None
    if options.reviewed_trip:
        try:
            reviewed = json.loads(options.reviewed_trip.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            parser.error("Could not read the reviewed itinerary JSON.")
    static = {"/": ("index.html", "text/html"), "/dashboard.js": ("dashboard.js", "text/javascript"),
              "/trip-map.js": ("trip-map.js", "text/javascript"),
              "/dashboard.css": ("dashboard.css", "text/css")}

    class Handler(BaseHTTPRequestHandler):
        def respond(self, status, body, content_type):
            self.send_response(status)
            self.send_header("Content-Type", f"{content_type}; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def send_json(self, status, data):
            self.respond(status, json.dumps(data, ensure_ascii=False).encode(), "application/json")

        def read_preferences(self):
            size = int(self.headers.get("Content-Length", 0))
            if not 1 <= size <= 4096:
                raise ValueError("The preference request is empty or too large.")
            return json.loads(self.rfile.read(size))

        def do_POST(self):
            path = urlsplit(self.path).path
            if path not in ("/api/trip", "/api/stays", "/api/booking-review"):
                self.send_json(404, {"error": "Page not found."})
                return
            if self.headers.get_content_type() != "application/json":
                self.send_json(415, {"error": "Send JSON planning preferences."})
                return
            try:
                payload = self.read_preferences()
                if not isinstance(payload, dict):
                    raise ValueError("Submit a planning request object.")
                if path == "/api/booking-review":
                    self.send_json(200, booking.quote(payload))
                    return
                anchors = parse_anchors(payload.get("anchors", [])) if path == "/api/stays" else None
                overrides = payload.get("overrides") if path == "/api/stays" else payload
            except ValueError as exc:
                self.send_json(400, {"error": str(exc)})
                return
            except DiscoveryUnavailable as exc:
                self.send_json(503, {"error": str(exc)})
                return
            self.do_GET(overrides, anchors)

        def do_PUT(self):
            if self.path != "/api/personality":
                self.send_json(404, {"error": "Page not found."})
                return
            expected = f"http://127.0.0.1:{self.server.server_port}"
            localhost = f"http://localhost:{self.server.server_port}"
            if self.headers.get("Origin") not in {expected, localhost}:
                self.send_json(403, {"error": "Save preferences from the local dashboard."})
                return
            if self.headers.get_content_type() != "application/json":
                self.send_json(415, {"error": "Send JSON preferences."})
                return
            try:
                self.send_json(200, update_personality(self.read_preferences()))
            except ValueError as exc:
                self.send_json(400, {"error": str(exc)})
            except (OSError, RuntimeError):
                self.send_json(500, {"error": "The traveler personality could not be saved."})

        def do_GET(self, overrides=None, anchors=None):
            request = urlsplit(self.path)
            if request.path in static:
                name, content_type = static[request.path]
                self.respond(200, (frontend / name).read_bytes(), content_type)
                return
            if request.path == "/api/personality":
                try:
                    self.send_json(200, personality(load_genome()))
                except RuntimeError:
                    self.send_json(500, {"error": "The traveler personality could not be read."})
                return
            if request.path not in ("/api/trip", "/api/reviewed-trip", "/api/walking-shape", "/api/driving-times") and anchors is None:
                self.send_json(404, {"error": "Page not found."})
                return
            params = parse_qs(request.query)
            try:
                if request.path in ("/api/walking-shape", "/api/driving-times"):
                    if router is None:
                        raise DiscoveryUnavailable("Set TRAVELAI_VALHALLA_URL to a pedestrian routing service.")
                    raw_points = params.get("point", [])
                    if not 2 <= len(raw_points) <= 9:
                        raise ValueError("A walking route requires 2–9 stops.")
                    points = []
                    for raw in raw_points:
                        lat, lon = map(float, raw.split(","))
                        point = coordinates({"lat": lat, "lon": lon})
                        if point is None:
                            raise ValueError("Walking route coordinates are invalid.")
                        points.append(point)
                    result = {"paths": router.paths(points)} if request.path == "/api/walking-shape" else {
                        "times": router.driving_times(points),
                    }
                    self.send_json(200, result)
                    return
                if request.path == "/api/reviewed-trip":
                    if reviewed is None:
                        self.send_json(404, {"error": "No reviewed trip is loaded."})
                        return
                    if router is None:
                        raise DiscoveryUnavailable("Set TRAVELAI_VALHALLA_URL to a pedestrian routing service.")
                    try:
                        start = params.get("start", [reviewed.get("startDate")])[0]
                        end = params.get("end", [reviewed.get("endDate")])[0]
                        if bool(start) != bool(end):
                            raise ValueError("Enter both travel dates.")
                        dates = trip_dates(start, end) if start and end else None
                        self.send_json(200, route_reviewed_trip(reviewed, router, dates))
                    except (KeyError, TypeError, AttributeError):
                        self.send_json(400, {"error": "The reviewed itinerary file is incomplete."})
                    return
                requested = params.get("destination", [""])[0]
                from_prompt = params.get("prompt") == ["1"]
                query, prompted_days, wide = parse_prompt(requested) if from_prompt else (
                    requested, None, False,
                )
                if from_prompt and anchors is None:
                    result = plan_tour(query, prompted_days, tours, discovery, router)
                    if result:
                        self.send_json(200, result)
                        return
                if from_prompt and asks_for_whole_region(requested):
                    self.send_json(200, {"clarification": "Which cities should be your bases? List them in order separated by →."})
                    return
                matches = discovery.search(query)
                if not matches:
                    if wide:
                        self.send_json(200, {"clarification": "Which cities or areas should be your bases for this tour? Start with a city and country."})
                    else:
                        self.send_json(404, {"error": "No destination matched. Try a city and country."})
                    return
                selected = params.get("select", [None])[0]
                if selected is None and regional_destination(matches[0]) and (wide or len(matches) == 1):
                    self.send_json(200, {"clarification": f"{matches[0].label} is a region or country. Which cities should be your bases? Start with one city to plan its part of the trip."})
                    return
                if selected is None and len(matches) > 1:
                    self.send_json(200, {"matches": [
                        {"id": match.geonames_id, "label": match.label} for match in matches
                    ]})
                    return
                destination = matches[0] if selected is None else next(
                    (match for match in matches if str(match.geonames_id) == selected), None
                )
                if destination is None:
                    raise ValueError("Select one of the returned destinations.")
                if regional_destination(destination):
                    self.send_json(200, {"clarification": "Choose a base city within " + destination.label + " to start planning."})
                    return
                if anchors is not None:
                    preferences = plan_preferences(load_genome(), overrides)
                    stays = find_stays(destination, discovery, preferences, anchors)
                    for stay in stays["stays"]:
                        stay["supplierMapped"] = stay["source"] in properties
                    self.send_json(200, {**stays, "supplierConnected": booking.enabled})
                    return
                if router is None:
                    raise DiscoveryUnavailable("Set TRAVELAI_VALHALLA_URL to a pedestrian routing service.")
                start, end = (params.get(field, [None])[0] for field in ("start", "end"))
                if bool(start) != bool(end):
                    raise ValueError("Enter both travel dates.")
                dates = trip_dates(start, end) if start and end else None
                profile = load_genome()
                if prompted_days:
                    profile["days"] = prompted_days
                self.send_json(200, make_plan(
                    destination, discovery, router, profile, dates, holidays, official, overrides,
                ))
            except ValueError as exc:
                self.send_json(400, {"error": str(exc)})
            except DiscoveryUnavailable as exc:
                self.send_json(503, {"error": str(exc)})
            except RuntimeError:
                self.send_json(500, {"error": "The saved traveler profile could not be read."})

    with ThreadingHTTPServer(("127.0.0.1", options.port), Handler) as server:
        print(f"TravelAI dashboard: http://127.0.0.1:{server.server_port}", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
    return 0
