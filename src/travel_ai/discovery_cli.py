"""Command-line entry point for sourced destination exploration."""

import argparse
import os
import sys

from travel_ai.database.memory import load_genome
from travel_ai.discovery import (
    GEOCODER_URL,
    OSM_ATTRIBUTION,
    DestinationDiscovery,
    DiscoveryUnavailable,
    distance_km,
)
from travel_ai.place_planner import SIGHTSEEING, STOPS_PER_DAY, build_days, preferred_categories, rank_places


def print_itinerary(destination, places, interests, days, pace):
    ranked = rank_places(destination, places, preferred_categories(interests))
    print(f"Provisional itinerary · {days} days · {pace} pace · interests: {', '.join(interests) or 'general sightseeing'}")
    print("Stops are grouped by straight-line distance. Check hours, admission and transport before visiting.")
    for number, stops in enumerate(build_days(ranked, days, pace), start=1):
        print(f"\nDay {number}")
        if not stops:
            print("  Open day. No more ranked places available in this search.")
        for place in stops:
            print(f"- {place.name} · {place.category} · {place.source_url}")
            if place.opening_hours:
                print(f"  Mapped hours (unverified): {place.opening_hours}")


def discover(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(prog="python main.py discover")
    parser.add_argument("destination", help="City or locality, optionally qualified by country")
    parser.add_argument("--select", type=int, help="Number of the destination candidate to use")
    parser.add_argument("--limit", type=int, choices=range(1, 51), default=12, metavar="1..50")
    parser.add_argument("--plan", action="store_true", help="Build an itinerary from the saved traveler profile")
    parser.add_argument("--days", type=int, choices=range(1, 15), metavar="1..14")
    parser.add_argument("--interest", action="append", help="Override saved interests. Repeat to specify several.")
    parser.add_argument("--pace", choices=STOPS_PER_DAY, help="Override the saved pace")
    args = parser.parse_args(argv)
    if not args.plan and (args.days is not None or args.interest or args.pace):
        parser.error("--days, --interest and --pace require --plan")
    interests, days, pace = [], None, None
    categories = frozenset()
    if args.plan:
        try:
            profile = load_genome()
        except RuntimeError as exc:
            print(str(exc), file=sys.stderr)
            return 1
        stored_interests = profile.get("interests")
        if isinstance(stored_interests, list):
            interests = [interest for interest in stored_interests if isinstance(interest, str)]
        interests = args.interest or interests
        days = args.days if args.days is not None else profile.get("days", 3)
        if type(days) is not int or not 1 <= days <= 14:
            parser.error("saved trip duration is outside 1–14 days. Pass --days to set the trip duration.")
        stored_pace = profile.get("pace") or profile.get("travel_style")
        pace = args.pace or (stored_pace if isinstance(stored_pace, str) and stored_pace in STOPS_PER_DAY else "balanced")
        categories = preferred_categories(interests) or SIGHTSEEING
    service = DestinationDiscovery(
        geocoder_url=os.environ.get("TRAVELAI_GEOCODER_URL", GEOCODER_URL),
        geocoder_key=os.environ.get("TRAVELAI_GEOCODER_KEY"),
        overpass_url=os.environ.get("TRAVELAI_OVERPASS_URL"),
    )

    try:
        matches = service.search(args.destination)
        if not matches:
            print("No matching destination. Try the city and country.")
            return 0

        selection = args.select
        if selection is None and len(matches) > 1:
            print("Destination matches (Open-Meteo / GeoNames)")
            for index, match in enumerate(matches, start=1):
                print(f"{index}. {match.label} ({match.latitude:.4f}, {match.longitude:.4f})")
            if not sys.stdin.isatty():
                print("Run again with --select and the match number to discover nearby places.")
                return 0
            try:
                selection = int(input("Choose a destination number: "))
            except (EOFError, KeyboardInterrupt):
                print()
                return 1
            except ValueError:
                print("Enter a match number.", file=sys.stderr)
                return 1
        if selection is None:
            selection = 1
        if not 1 <= selection <= len(matches):
            print("Selection is outside the list of matches.", file=sys.stderr)
            return 1
        destination = matches[selection - 1]
        print(f"{destination.label} · {destination.latitude:.4f}, {destination.longitude:.4f}")
        print(
            f"Destination data: Open-Meteo / GeoNames https://www.geonames.org/{destination.geonames_id}/",
            flush=True,
        )
        places = service.nearby(destination, categories=categories)
    except (DiscoveryUnavailable, ValueError) as exc:
        print(f"Discovery unavailable. {exc}", file=sys.stderr)
        return 1

    if not places:
        print("No named places returned for the selected area.")
        return 0

    if args.plan:
        print_itinerary(destination, places, interests, days, pace)
        print(OSM_ATTRIBUTION)
        return 0

    print("Nearby mapped places · straight-line distances from the destination center")
    for place in places[:args.limit]:
        distance = distance_km(destination, place)
        print(f"- {place.name} · {place.category} · {distance:.1f} km")
        print(f"  {place.latitude:.5f}, {place.longitude:.5f} · {place.source_url}")
        if place.opening_hours:
            print(f"  Mapped hours (unverified): {place.opening_hours}")
    print(OSM_ATTRIBUTION)
    return 0
