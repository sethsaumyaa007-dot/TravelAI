"""Compare intercity transfers and allocate time across ordered bases."""

import re
from math import ceil

from travel_ai.discovery import DiscoveryUnavailable
from travel_ai.trip_prompt import regional_destination


def plan_tour(query, days, templates, discovery, router):
    template = next((item for item in templates.values() if query.casefold() in item["aliases"]), None)
    if template:
        bases = template["bases"]
        title = template["title"]
    elif re.search(r"→|->", query):
        names = re.split(r"\s*(?:→|->)\s*", query)
        if not 2 <= len(names) <= 7 or any(len(name) < 2 for name in names):
            raise ValueError("Enter two to seven cities in order, separated by →.")
        bases = []
        seen = set()
        for name in names:
            city_name, _, area = name.partition(",")
            cities = [
                city for city in discovery.search(city_name, wait_for_slot=True)
                if not regional_destination(city)
                and (not area.strip() or area.strip().casefold() in city.label.casefold())
            ]
            if not cities:
                return {"clarification": f"Which city did you mean by {name}? Try its full city name."}
            city = cities[0]
            if city.geonames_id in seen:
                raise ValueError("Use distinct bases for a multi-city tour.")
            seen.add(city.geonames_id)
            bases.append({"name": city.name, "label": city.label, "days": 2,
                          "lat": city.latitude, "lon": city.longitude})
        title = "Multi-city tour"
    else:
        return None

    default_days = sum(base["days"] for base in bases)
    days = days if days is not None else default_days
    if days < len(bases):
        raise ValueError(f"Allow at least {len(bases)} days for this route, one per base.")
    extras = days - len(bases)
    weight = default_days - len(bases)
    scheduled = []
    first = 1
    allocated = 0
    for index, base in enumerate(bases, 1):
        allocated += base["days"] - 1 if weight else 1
        last = index + extras * allocated // (weight or len(bases))
        scheduled.append({**base, "firstDay": first, "lastDay": last})
        first = last + 1

    road = None
    if router:
        try:
            road = router.driving_times([{key: base[key] for key in ("lat", "lon")} for base in bases])
        except DiscoveryUnavailable:
            pass

    legs = []
    for index, (origin, destination) in enumerate(zip(bases, bases[1:])):
        published = template["legs"][index] if template else {}
        modes = {}
        for mode in ("train", "bus"):
            minutes, note = published.get(mode, (None, "Journey time unavailable"))
            modes[mode] = {"minutes": minutes, "note": note}
        if road:
            car = {"minutes": ceil(road[index] / 60), "note": "Valhalla road estimate"}
        else:
            minutes = published.get("car")
            car = {"minutes": minutes, "note": "Published drive estimate" if minutes else "Route time unavailable"}
        modes["car"] = car
        public = min(
            (mode for mode in ("train", "bus") if modes[mode]["minutes"] is not None),
            key=lambda mode: modes[mode]["minutes"], default=None,
        )
        recommendation = public
        if car["minutes"] is not None and (public is None or modes[public]["minutes"] - car["minutes"] >= 45):
            recommendation = "car"
        legs.append({"from": origin["name"], "to": destination["name"], "modes": modes,
                     "recommendation": recommendation, "source": published.get("source")})
    return {"tour": {"title": title, "days": days, "bases": scheduled, "legs": legs,
                     "guide": template.get("guide") if template else None,
                     "railAccess": template.get("railAccess") if template else None}}
