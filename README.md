# TravelAI

TravelAI is a local Python CLI with sourced destination discovery, a structured traveler profile, and a Goa itinerary demo. Ollama can select places from the demo catalog. When Ollama is unavailable, the CLI uses the catalog order for the rest of that itinerary. The demo uses fixed morning, afternoon, and evening slots.

## Run locally

Install Python 3.12, [uv](https://docs.astral.sh/uv/), and optionally [Ollama](https://ollama.com/). Start the Ollama app or run `ollama serve` if it is installed and the service is stopped.

```sh
uv sync --locked
ollama pull qwen
uv run --locked python main.py
uv run --locked python -m unittest discover -s tests -v
```

Type a trip brief such as “3 days, budget ₹25,000, beaches and food, relaxed pace.” The CLI asks for missing information and accepts a bare number for the field it just asked about. Type `exit` to leave.

Set these options in the process environment or in a local `.env` beside `main.py`. Existing environment values take precedence.

| Variable | Default | Purpose |
| --- | --- | --- |
| `OLLAMA_HOST` | `http://localhost:11434` | Base URL for the configured Ollama server, including scheme |
| `OLLAMA_MODEL` | `qwen` | Model already available on that server |
| `TRAVELAI_GENOME_PATH` | `src/travel_ai/database/genome.json` | Local profile path. Set a separate file in an existing directory to start with a fresh profile. |
| `TRAVELAI_GEOCODER_URL` | `https://geocoding-api.open-meteo.com/v1/search` | Open-Meteo-compatible geocoding endpoint |
| `TRAVELAI_GEOCODER_KEY` | Unset | Optional key for the configured geocoder |
| `TRAVELAI_OVERPASS_URL` | Unset | Overpass interpreter endpoint for place lookup |

The profile is a single-user JSON file. A missing file starts an empty profile. An unreadable or invalid JSON file stops startup with an error so the original file can be recovered. Keep personal profiles outside version control.

## Discover a destination

### Local dashboard

The browser dashboard uses your saved duration, interests, and pace to rank discovered places. A Valhalla pedestrian matrix determines walking times and the stop order. The planner requests one matrix of up to nine places. Mapped hours are shown with their verification status. Each day tab displays numbered pins and Valhalla walking geometry on an interactive Leaflet map with OpenStreetMap tiles. Select a pin to see the stop. If routing is unavailable, the map keeps the pins and offers a retry.

```powershell
$env:TRAVELAI_OVERPASS_URL = 'https://ovp.dresel.systems/api-as/interpreter'
$env:TRAVELAI_VALHALLA_URL = 'https://valhalla1.openstreetmap.de'
uv run --locked python main.py dashboard
```

Open [the Kyoto trip](http://127.0.0.1:8765/?destination=Kyoto%2C%20Japan&select=1857910) or search for another city from [the dashboard](http://127.0.0.1:8765/). The example endpoints are for local testing. Set both URLs to the relevant providers for a deployment.

To display a manually reviewed trip, start the server with `--reviewed-trip PATH` and open `http://127.0.0.1:8765/?reviewed=1`. The trip JSON supplies `destination`, `pace`, `interests`, and nested `days` arrays, with optional `dateLabel` and `dayLabels`. Each stop supplies `name`, `category`, `latitude`, `longitude`, an HTTPS `source`, and optional `visitTime` and `visitorInfo`. The dashboard preserves the reviewed schedule and requests live walking times for its legs.

To enable date changes for that trip, provide `startDate` and `endDate` (ISO dates). Each reviewed stop can provide a `calendar` with `publicAccess`, `validFrom`, `validThrough`, `weekdays` (Monday = 0), optional `closedDates`, `opens`, `closes`, optional `lastEntry`, and `visitMinutes`. The scheduler retains as many eligible stops as it can, favors their original day assignments, and uses routed walking times to choose the visit order. Stops outside a reviewed window or without confirmed public access are listed separately.

For newly discovered destinations, set travel dates in the dashboard after searching for a city. The scheduler checks mapped opening intervals, access restrictions, reservation requirements, date-specific closures, and mapped reopening dates. National public holidays come from Nager.Date. Set `TRAVELAI_HOLIDAY_URL` to override the default v3 base URL `https://date.nager.at/api/v3`. Regional or missing holiday data, unsupported opening-hours rules, and unknown holiday hours are held for review. Automated visits use a 45-minute planning allowance and remain provisional because venue notices, last admission, and unmapped closures require independent confirmation. [OpenStreetMap opening hours specification](https://wiki.openstreetmap.org/wiki/Key%3Aopening_hours/specification) · [Nager.Date](https://github.com/nager/Nager.Date)

For venues in `config/official-venues.json`, the dated planner fetches the configured official pages and uses their supported visitor hours, last admission, holiday rules, and closure dates ahead of mapped hours. Set `TRAVELAI_OFFICIAL_VENUES` to use a different approved source registry. A page that is unavailable or no longer matches the reader falls back to clearly labeled provisional data. Official details are cached for up to an hour.

Open **Travel personality** to edit interests, pace, categories to avoid, dietary needs, and accessibility preferences. **Save as default** writes the local profile. **Apply to this trip** recalculates the active generated itinerary without writing to that profile. **Use saved defaults** clears the active override. The dashboard shows how stops and walking totals changed.

Select accommodation types in **Travel personality**, then open **Find a stay** from a generated itinerary. The shortlist filters by mapped type and wheelchair access and ranks properties using straight-line distance to the day's first stops. For short-walk profiles it minimizes the farthest daily start. Listings can link out to a mapped website. Rates, room availability, and accessibility of individual rooms require provider or property confirmation.

### Booking review and transport

Use **Review rooms and payment** on a hotel to enter check-in, check-out, adults, and the booker's country code. The Booking.com Demand integration needs `TRAVELAI_BOOKING_TOKEN`, `TRAVELAI_BOOKING_AFFILIATE_ID`, and `TRAVELAI_BOOKING_PROPERTY_MAP` pointing to a JSON object that pairs verified OpenStreetMap listing URLs with supplier accommodation IDs. Keep credentials in the local environment or ignored `.env`. It supports one adult-only room request at a time. It refreshes the selected offer and shows the provider's total, payment schedule, and cancellation charges. The order creation and payment collection endpoints are not part of this review flow. [Booking.com prerequisites](https://developers.booking.com/demand/docs/getting-started/prerequisites) · [Supplier review](https://developers.booking.com/demand/docs/orders-api/order-preview-create)

The trip input accepts briefs such as “Plan a trip to Osaka, Japan for 3 days.” Region-level requests ask for base cities. The current planner schedules one city at a time. **Transport comparison** compares routed pedestrian and driving times, recommends a car transfer only for a meaningful time saving, and flags accessible transport for review where relevant. Public transit schedules, step-free routing, and automatic intercity routing remain pending.

Categories to avoid are excluded. A dietary requirement filters mapped restaurants and cafés against their recorded menu tags. Wheelchair access requires a mapped `wheelchair=yes` at the venue, and the short-walk option limits each routed leg to 10 minutes. These map tags do not verify ingredients, cross-contact, venue details, or step-free routes. Saved trips, account-backed preferences, conversational changes, and authoritative dietary and accessibility data remain pending.

### Command line

Set `TRAVELAI_OVERPASS_URL` to the interpreter URL for your managed or self-hosted Overpass service. The PowerShell example uses the regional endpoint that returned live results for Kyoto. Choose an endpoint with coverage for your destination and follow its usage policy. The default Open-Meteo endpoint is suited to non-commercial use. [Overpass endpoint directory](https://wiki.openstreetmap.org/wiki/Overpass_API#Public_Overpass_API_instances) · [Open-Meteo geocoding](https://open-meteo.com/en/docs/geocoding-api)

```powershell
$env:TRAVELAI_OVERPASS_URL = 'https://ovp.dresel.systems/api-as/interpreter'
uv run --locked python main.py discover "Kyoto, Japan" --select 1 --limit 5
```

When multiple candidates match, choose one by number. For scripted runs, pass `--select` with the candidate number. Use a city or locality as the search center. Discovery returns a bounded sample of named places near that point and prints OpenStreetMap source links, straight-line distances, and mapped opening-hours tags where present. The source may have incomplete or stale details.

Add `--plan` to build a provisional itinerary from the real places found. The command reads saved interests, days, and pace. Use `--days`, repeatable `--interest`, and `--pace` to override them for one run. It prioritizes matching categories, mapped heritage or reference tags, and proximity, then groups stops by straight-line distance. Relaxed, balanced, and packed plans cap each day at two, three, and four stops respectively. Actual routes, date-specific hours, and costs are still pending.

Discovery and planning do not use Ollama or write to the traveler profile. The service caches successful responses in memory and paces requests per endpoint instance. Those limits reset on CLI exit. Shared rate limiting and persistent caches belong with the deployed service.

## Repository audit

| Area | Current state and disposition |
| --- | --- |
| `main.py` | Retain the CLI entry point, clarification flow, and bounded place selection. Phase 1 fixes the duration–budget collision and makes provider failure visible. Move trip and planning logic out of the CLI as discovery is integrated. |
| `src/travel_ai/database/` | Retain the profile schema and existing records. Phase 1 adds atomic file replacement and explicit read errors. Phase 3 adds a migration path for legacy JSON. Budget and days currently share a file with long-term preferences. |
| `src/travel_ai/ollama.py` | New Phase 1 adapter that uses the existing requests dependency. The demo planner accepts an injected generation callable. |
| `pyproject.toml`, `uv.lock` | Retain Python 3.12 and the locked requests and python-dotenv dependencies. Phase 1 adds no packages. |
| `frontend/`, `experiments/`, `scripts/`, `tests/` | All four directories were empty at inspection. Phase 1 adds regression tests. There is no existing web interface or alternative planner to integrate. |
| `docs/` | Retain the product charter, interview and Traveler Genome designs, and earlier MVP notes. `09_Competitive_Moat.md` contains the moat document. `16_Competitive_Moat.md` is an empty duplicate title. |

The prototype can produce labeled slots using the fixed list, avoid repeats until the list is exhausted, and persist data across sessions. The initial planner has no destination input, geographic constraints, schedule validation, or plan edit operations. Its interest and pace inputs only inform Ollama's place selection.

## Target architecture

The CLI and future React application share a trip workflow, with FastAPI providing the browser API. The workflow validates extracted trip fields, asks for missing details, and calls discovery, ranking, scheduling, routing, and budget services. The model can propose structured actions and explain results. Service code validates actions and resolves place IDs against retrieved records before saving any plan changes.

PostgreSQL holds user-owned preferences, trips, and versioned itineraries. A trip has its own destinations, dates, pace, and budget. The preference model records explicitly saved values separately from trip-specific choices. Apply day edits to a selected itinerary version and reject stale edits so unrelated days and concurrent updates are preserved.

Discovery normalizes records to stable source IDs, name, coordinates, category, provenance, retrieval time, and verification status. Address, description, opening hours, duration, and costs are optional. Ranking uses reliable fields where present. A map record establishes provenance, with freshness and verification tracked independently.

## Delivery plan

The [autonomous travel agent extension](docs/17_Autonomous_Travel_Agent.md) records the requirements for trip monitoring, replanning, notifications, bookings, payments, and approvals.

| Phase | Deliverable and acceptance check |
| --- | --- |
| 1. Foundation | Audit the repo, document setup and service boundaries, and harden the existing CLI. Verify profile compatibility and provider failure behavior. |
| 2. Discovery | The first slice uses Open-Meteo geocoding and configured Overpass endpoints. It shows destination candidates, bounds local searches, distinguishes empty results from provider failures, and attributes OSM data. Extend discovery with category filters, ranking signals, broader coverage for multicity trips, and shared cache and pacing before deployment. Evaluate managed or self-hosted Nominatim if richer geocoding is needed. |
| 3. Context and memory | Create the application workflow and repositories. Add SQLAlchemy, a PostgreSQL driver, and Alembic with the first schema. Import legacy data explicitly. Test clarification across turns, explicit preference saves, ownership, and trip isolation. |
| 4. Itineraries | Create deterministic ranking and scheduling modules. Apply known opening windows, pace, durations, and daily limits. Save plans by source ID and test targeted day edits against realistic fixtures. |
| 5. Routes | Create adapters for OSRM distance matrices and route geometry with configured walking and driving profiles. Evaluate OpenTripPlanner and regional GTFS feeds for transit. Check that geographic grouping reduces travel and label estimates when routed legs are unavailable. |
| 6. Budgets | Add currency-aware money values and line items for accommodation, transport, food, attractions, activities, shopping, and emergency allowance. Track currency, rate date if converted, and the evidence behind each amount. Test totals, overruns, and mixed currencies. |
| 7. Interface | Add FastAPI transport and a responsive React frontend. Build landing, sign-in, dashboard, chat and trip creation, discovery, editable itinerary, map and routes, budget, saved trips, and preferences. Use MapLibre with a licensed tile provider. Test the full create, save, and edit flow. |
| 8. Reliability | Verify migrations, backups, deployment configuration, secret handling, endpoint authorization, provider timeouts and error reporting. Add integration tests and an end-to-end smoke check. |
| 9. Booking | Select suppliers with availability and booking APIs. Require user confirmation before purchase, store idempotency keys for retries, and show a confirmed booking only when the provider confirms it. |

The shared services will use the chosen provider's policies and quotas. The public OSM Foundation Nominatim endpoint has a strict usage policy and is excluded from the proposed default configuration. Routing and transit coverage depend on the configured profiles and regional feeds. [Nominatim policy](https://operations.osmfoundation.org/policies/nominatim/) · [Overpass instances](https://wiki.openstreetmap.org/wiki/Overpass_API#Public_Overpass_API_instances) · [OSRM routing API](https://project-osrm.org/docs/v26.6.1/http) · [OpenTripPlanner data sources](https://docs.opentripplanner.org/en/v2.0.0/Interfaces-Data-Sources/)
