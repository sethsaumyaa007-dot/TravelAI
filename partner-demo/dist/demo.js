"use strict";

const trips = {
  kerala: {
    prompt: "Full Kerala tour", title: "Kerala, India", days: 10, currency: "INR", rate: 4200,
    bases: [
      ["Kozhikode", "Day 1", "Malabar coast and local food", 1],
      ["Kochi", "Days 2–3", "Fort Kochi and Mattancherry", 2],
      ["Munnar", "Days 4–5", "Tea hills and the Western Ghats", 2],
      ["Alappuzha", "Days 6–7", "Backwaters and canals", 2],
      ["Varkala", "Days 8–9", "Cliffside coast", 2],
      ["Thiruvananthapuram", "Day 10", "Capital city and heritage", 0],
    ],
    durations: [
      ["3h 46m", "5h 20m", "2h 59m"], ["No direct rail", "4h 50m", "2h 03m"],
      ["No direct rail", "3h 50m", "2h 30m"], ["1h 38m", "3h 12m", "1h 47m"],
      ["41m", "1h 20m", "44m"],
    ],
  },
  japan: {
    prompt: "Tokyo, Kyoto and Osaka", title: "Tokyo, Kyoto and Osaka, Japan", days: 7, currency: "JPY", rate: 12400,
    bases: [
      ["Tokyo", "Days 1–3", "Asakusa, Ueno and Shibuya", 3],
      ["Kyoto", "Days 4–5", "Higashiyama and Arashiyama", 2],
      ["Osaka", "Days 6–7", "Osaka Castle and Dōtonbori", 1],
    ],
    durations: [["2h 20m", "7h 30m", "5h 30m"], ["30m", "1h 15m", "1h"]],
  },
};

const outside = "Public exterior · check local access";
const fort = "https://www.keralatourism.org/faq/what-are-the-attractions-in-kochi";
const palace = "https://shop.museumsofindia.org/node/320";
const lighthouse = "https://lighthouse.nic.in/eticket/assets/pdf/List_of_Lighthouses_with_Visitor_Timing.pdf#page=5";
const coast = "https://www.keralatourism.org/faq/kerala-photography-spots-viewpoints-in-hills-and-beaches";
// [name, published adult fee or null, local hours, neighborhood, source, stair or extended walk].
const keralaDays = [
  ["Kozhikode", [["SM Street", 0, outside, "center"], ["Mananchira Square", null, "Park gate hours unverified", "center"], ["Kozhikode Beach promenade", 0, outside, "coast", null, true]]],
  ["Kochi", [["Chinese fishing nets viewpoint", 0, outside, "fort", fort], ["St. Francis Church exterior", 0, outside, "fort", fort], ["Fort Kochi waterfront", 0, outside, "fort", fort]]],
  ["Kochi", [["Jew Town lanes", 0, outside, "mattancherry", "https://www.keralatourism.org/destination/jew-street-fort-kochi/215/"], ["Mattancherry Palace", 5, "10:00–17:00 · closed Fri", "mattancherry", palace, true]]],
  ["Munnar", [["Munnar town stroll", 0, outside, "town"], ["Tea Museum", null, "Kerala Tourism lists 10:00–17:00 · confirm with venue", "town", "https://www.keralatourism.org/munnar/tata-tea-museum.php"]]],
  ["Munnar", [["Mattupetty Dam viewpoint", 0, "Roadside view · check local access", "dam", "https://www.dtpcidukki.com/destination/mattupetty-dam"], ["Mattupetty pedal boat (2 seats)", 400, "09:30–13:00, 13:30–17:00 · ₹400 per boat", "dam", "https://www.keralahydeltourism.com/articles/view/Mattupetty-Dam-Pedal-Boating-Centre/1"], ["Echo Point Boating Centre", 10, "Entry pass · hours unverified", "lake", "https://www.keralahydeltourism.com/attractions"]]],
  ["Alappuzha", [["Alappuzha Beach promenade", 0, outside, "beach", "https://alappuzha.nic.in/en/tourist-place/alappuzha-beach/"], ["Alappuzha Lighthouse", 11.8, "10:00–12:30, 14:00–17:00 · closed Mon", "beach", lighthouse, true]]],
  ["Alappuzha", [["Canal-side viewpoint", 0, outside, "canal"], ["Canal-side walk", 0, outside, "canal", null, true], ["Backwaters canoe outing", null, "Confirm departure and price with operator", "canal"]]],
  ["Varkala", [["Varkala Cliff viewpoint", 0, outside, "cliff", coast], ["Cliff promenade", 0, outside, "cliff", coast, true], ["Papanasam Beach via stairs", 0, outside, "cliff", null, true]]],
  ["Varkala", [["Kappil Lake viewpoint", 0, outside, "kappil"], ["Kappil Beach walk", 0, outside, "kappil", null, true]]],
  ["Thiruvananthapuram", [["Napier Museum", 30, "10:00–16:30 · Wed from 11:00 · closed Mon and listed holidays", "museum", "https://www.museumandzoo.kerala.gov.in/eng/index.php/ticket-rates-napier-museum"], ["Thiruvananthapuram Zoo", 40, "Tue–Sun 09:00–17:15 · closed Mon", "museum", "https://www.museumandzoo.kerala.gov.in/eng/index.php/ticket-rates-zoo", true], ["Museum Junction exterior", 0, outside, "museum", "https://www.dtpcthiruvananthapuram.com/destination/napier-museum-complex"]]],
];

// Valhalla pedestrian path estimates between mapped approaches, rounded up to minutes.
const routedWalks = [
  ["Chinese fishing nets viewpoint", "St. Francis Church exterior", 4, 0.256],
  ["St. Francis Church exterior", "Fort Kochi waterfront", 7, 0.548],
  ["Chinese fishing nets viewpoint", "Fort Kochi waterfront", 9, 0.676],
  ["Mattancherry Palace", "Jew Town lanes", 3, 0.239],
  ["Mattancherry Palace", "Jew Town spice shops and lanes", 3, 0.239],
  ["Alappuzha Lighthouse", "Alappuzha Beach promenade", 6, 0.458],
];

function buildKeralaPlan(preferences) {
  const limits = { relaxed: 1, balanced: 2, packed: 3 };
  const cap = preferences.activityBudget ?? Infinity;
  const short = preferences.local === "short";
  const walk = preferences.local === "walk";
  return keralaDays.map(([city, candidates]) => {
    const group = candidates[0][3];
    const nearby = (stop) => stop[3] === group;
    const stops = [];
    let spend = 0;
    for (const stop of candidates) {
      if (stops.length >= (limits[preferences.pace] || 2)) break;
      const [name, fee, , , , extended] = stop;
      const previous = stops.at(-1)?.[0];
      const leg = routedWalks.find(([a, b]) => (a === name && b === previous) || (b === name && a === previous));
      if ((walk || short) && !nearby(stop)) continue;
      if (short && (extended || (previous && (!leg || leg[2] > 5)))) continue;
      if ((fee === null && Number.isFinite(cap)) || spend + (fee ?? 0) > cap) continue;
      stops.push(stop);
      spend += fee ?? 0;
    }
    return { city, stops, spend };
  });
}

function showKeralaDays() {
  get("#kerala-days").hidden = trip !== trips.kerala;
  if (trip !== trips.kerala) return;
  function renderDays(list, preferences) {
    const days = buildKeralaPlan(preferences);
    list.replaceChildren(...days.map(({ city, stops, spend }, index) => {
      const item = make("li", "");
      item.append(make("strong", `Day ${index + 1} · ${city}`));
      for (const [position, [name, fee, hours, , source]] of stops.entries()) {
        const previous = stops[position - 1]?.[0];
        if (previous) {
          const leg = routedWalks.find(([a, b]) => (a === name && b === previous) || (b === name && a === previous));
          const route = make("p", leg ? `~${leg[2]} min walk · ${Math.round(leg[3] * 1000)} m` : "Walking route unverified");
          route.className = "route-time";
          item.append(route);
        }
        const detail = make("p", "");
        const title = make(source ? "a" : "span", name);
        if (source) { title.href = source; title.target = "_blank"; title.rel = "noopener"; }
        const price = fee === null ? "Fee unverified" : fee === 0 ? "No ticket budgeted for exterior" : `₹${fee.toLocaleString("en-IN")}`;
        detail.append(title, make("small", `${price} · ${hours}`));
        if (name === "Alappuzha Lighthouse") {
          const feeLink = make("a", "DGLL tariff · ₹10 + 18% GST");
          feeLink.href = "https://lighthouse.nic.in/eticket/signup";
          feeLink.target = "_blank";
          feeLink.rel = "noopener";
          detail.append(feeLink);
        }
        item.append(detail);
      }
      if (!stops.length) item.append(make("p", "No verified-price stop fits these settings."));
      else item.append(make("p", `₹${spend.toLocaleString("en-IN")} in listed fees`));
      return item;
    }));
    return days;
  }
  renderDays(get("#daily-plan"), profile);
  get("#plan-comparison").replaceChildren(...[
    ["Easy and low-cost", {activityBudget: 25, local: "short", pace: "relaxed"}, "₹25/day · Short walks · Relaxed"],
    ["Fuller days on foot", {activityBudget: 500, local: "walk", pace: "packed"}, "₹500/day · Prefer walking · Full days"],
  ].map(([name, preferences, label]) => {
    const card = make("section", "");
    const list = make("ol", "");
    list.className = "daily-plan";
    const days = renderDays(list, preferences);
    const stops = days.reduce((total, day) => total + day.stops.length, 0);
    const spend = days.reduce((total, day) => total + day.spend, 0);
    card.append(make("h3", name), make("p", label),
      make("p", `${stops} stops · ₹${spend.toLocaleString("en-IN")} in listed fees`), list);
    return card;
  }));
}

const get = (selector) => document.querySelector(selector);
const make = (tag, text) => {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
};
const tabs = [...document.querySelectorAll("[data-step]")];
let trip;
let approved = false;
let profile = {};
const profileKey = "travelai-demo-genome";
try { profile = JSON.parse(localStorage.getItem(profileKey)) || {}; } catch {}

function updateRecommendations() {
  const active = tripProfile(trip.intent);
  const local = {
    either: "Walk or take transit between neighborhoods",
    walk: "Start with walkable neighborhood clusters",
    transit: "Use public transit between neighborhoods",
    "transit-only": "Public transit and walking only",
    short: "Keep walks short and use transit between clusters",
  };
  const pace = { balanced: "balanced days", relaxed: "fewer stops with longer breaks", packed: "fuller days with optional stops" };
  get("#profile-summary").textContent = `${local[active.local || "either"]} · ${pace[active.pace || "balanced"]}` +
    (profile.budget?.[trip.currency] ? ` · Hotel limit ${trip.currency} ${profile.budget[trip.currency]} per night` : "");
  showKeralaDays();
  showWorldDays();
  const names = ["Train", "Bus", "Car"];
  const preferred = names.findIndex((mode) => mode.toLowerCase() === active.intercity);
  get("#legs").replaceChildren(...trip.durations.map((modes, index) => {
    const row = make("tr", "");
    const label = make("th", `${trip.bases[index][0]} → ${trip.bases[index + 1][0]}`);
    label.scope = "row";
    const minutes = modes.map((mode) => {
      const match = /^(?:(\d+)h )?(\d+)m$/.exec(mode);
      return match ? Number(match[1] || 0) * 60 + Number(match[2]) : Infinity;
    });
    const fastest = names[minutes.indexOf(Math.min(...minutes))];
    let suggestion = fastest;
    if (preferred >= 0) suggestion = Number.isFinite(minutes[preferred]) ? names[preferred] : `${fastest} · no direct rail`;
    if (profile.intercity === "flight") suggestion = `${fastest} · flights unavailable in demo`;
    if (trip.custom) suggestion = preferred >= 0 ? `Check ${names[preferred].toLowerCase()}` :
      profile.intercity === "flight" ? "Check flights" : "Check connections";
    row.append(label, ...modes.map((mode) => make("td", mode)), make("td", suggestion));
    return row;
  }));
}

function showStep(step) {
  for (const tab of tabs) {
    const key = tab.dataset.step;
    tab.setAttribute("aria-pressed", String(key === step));
    tab.disabled = key === "hotels" && !approved;
    get("#" + key).hidden = key !== step;
  }
}

function quote() {
  const [city, , , nights] = trip.bases[Number(get("#base-choice").value)];
  if (trip.custom) {
    get("#review").hidden = true;
    get("#review-room").hidden = true;
    get("#room").replaceChildren(make("strong", city),
      make("p", nights ? `${nights} planned nights · Hotel rates pending` : "Departure day"));
    return;
  }
  const rate = new Intl.NumberFormat("en", { style: "currency", currency: trip.currency });
  const budget = profile.budget?.[trip.currency];
  const options = [
    { name: "Economy", rate: Math.round(trip.rate * 0.7) },
    { name: "Standard", rate: trip.rate },
    { name: "Comfort", rate: Math.round(trip.rate * 1.4) },
  ];
  const matching = options.filter((option) => !budget || option.rate <= budget);
  const selected = matching.includes(options[1]) ? options[1] : matching.at(-1);
  const total = selected ? rate.format(selected.rate * nights) : "";
  get("#review").hidden = true;
  get("#review-room").hidden = !nights || !selected;
  get("#room").replaceChildren(
    make("strong", nights ? `Sample rooms in ${city}` : `Trip ends in ${city}`),
    make("p", !nights ? "No overnight stay in this sample itinerary." : matching.length
      ? matching.map((option) => `${option.name} ${rate.format(option.rate)}/night`).join(" · ")
      : "No sample room fits your nightly budget."),
    make("p", nights && selected ? `Suggested ${selected.name.toLowerCase()} room · ${nights} ${nights === 1 ? "night" : "nights"} · ${total} sample total` : ""),
  );
  get("#review").replaceChildren(
    make("strong", `Review sample total ${total}`),
    make("p", "Example terms: pay at the property and cancel free up to 48 hours before arrival."),
    make("p", "This preview does not place reservations or collect payments."),
  );
}

function render(key, customTrip) {
  trip = customTrip ?? trips[key];
  get("#trip-save-status").textContent = trip.saved ? "Saved on this device" : "";
  approved = false;
  get("#trip-prompt").value = trip.prompt;
  get("#itinerary").classList.toggle("trip-board", Boolean(trip.custom));
  get("#trip-title").textContent = trip.custom ? (trip.region ? trip.region[0] + " trip" : "Your trip") : trip.title;
  get("#trip-summary").textContent = `${trip.days} ${trip.days === 1 ? "day" : "days"} · ${trip.bases.length} ${trip.bases.length === 1 ? "base" : "bases"}${trip.custom ? "" : " · Sample itinerary"}`;
  get("#budget-currency").textContent = `(${trip.currency})`;
  for (const input of document.querySelectorAll("[data-theme]")) {
    input.value = ["love", "avoid", "block"].find(level => genomeThemes(profile, level).includes(input.dataset.theme)) ?? "";
  }
  get("#trip-start").value = profile.startDate ?? "";
  get("#genome-skip").value = profile.skipCities ?? "";
  get("#hotel-budget").disabled = Boolean(trip.custom);
  get("#budget-currency").textContent = trip.custom ? "· Rates pending for custom routes" : `(${trip.currency})`;
  get("#hotel-budget").value = profile.budget?.[trip.currency] || "";
  get("#activity-budget-label").hidden = trip !== trips.kerala && !trip.custom;
  get("#activity-budget-title").textContent = trip === trips.kerala
    ? "Activities per person, per day (INR)" : trip.currency
      ? `Activities per person, per day (${trip.currency})` : "Activity spending limit · mapped public stops only";
  get("#activity-budget").value = trip.custom ? profile.worldBudget?.[trip.currency || "public"] ?? "" : profile.activityBudget ?? "";
  get("#local-mode").value = profile.local || "either";
  get("#intercity-mode").value = profile.intercity || "fastest";
  get("#pace").value = profile.pace || "balanced";
  get("#approve").textContent = "Approve itinerary and view hotels";
  let firstDay = 1;
  get("#bases").replaceChildren(...trip.bases.map(([city, day, focus, , count]) => {
    const item = make("li", "");
    if (trip.custom) {
      const link = make("a", city);
      link.href = "#trip-day-" + firstDay;
      link.append(make("span", day));
      item.append(link);
      firstDay += count;
    } else item.append(make("span", day), make("strong", city), make("span", focus));
    return item;
  }));
  get("#base-choice").replaceChildren(...trip.bases.map(([city], index) => {
    const option = make("option", city);
    option.value = index;
    return option;
  }));
  updateRecommendations();
  const url = new URL(location.href);
  if (trip.custom) url.searchParams.delete("trip");
  else url.searchParams.set("trip", key);
  history.replaceState(null, "", url);
  quote();
}

function planCustom(prompt) {
  const europe = /^europe(?:an)?(?: (?:tour|trip))?(?: for \d+ days?)?$/i.test(prompt);
  const duration = /\s+for\s+(\d+)\s+days?$/i.exec(prompt);
  const route = europe ? ["Paris", "Amsterdam", "Berlin"] :
    prompt.replace(/^(?:plan (?:a )?(?:trip|tour) to |(?:trip|tour) to )/i, "")
      .replace(/\s+for\s+\d+\s+days?$/i, "").replace(/\s+(?:trip|tour)$/i, "").split(/\s*(?:→|->)\s*/)
      .map(city => Object.keys(europeCities).find(known => known.toLowerCase() === city.toLowerCase()) ?? city);
  const days = duration ? Number(duration[1]) : route.length * 3;
  if (route.length > 8 || route.some(city => city.length < 2) ||
      new Set(route.map(city => city.toLowerCase())).size !== route.length || days < route.length || days > 30) return null;
  let start = 1;
  const bases = route.map((city, index) => {
    const daysHere = Math.floor(days / route.length) + Number(index < days % route.length);
    const end = start + daysHere - 1;
    const label = start === end ? `Day ${start}` : `Days ${start}–${end}`;
    start = end + 1;
    return [city, label, index === 0 ? "Arrival" : "Transfer on first day", daysHere - Number(index === route.length - 1), daysHere];
  });
  const knownEurope = route.every(city => Object.hasOwn(europeCities, city));
  return { custom: true, currency: route.every(city => city === "London") ? "GBP" : knownEurope ? "EUR" : null, prompt,
    title: europe ? "Europe tour · Paris, Amsterdam and Berlin" : route.join(" → "),
    days, bases, durations: route.slice(1).map(() => ["—", "—", "—"]) };
}

const discovered = new Map();
let itineraryRun = 0;

const localRoutes = new Map();
async function updateRoutedTime(from, to, note) {
  const mode = stopDistance(from, to) > 2 ? "auto" : "pedestrian";
  const url = new URL("https://valhalla1.openstreetmap.de/route");
  url.searchParams.set("json", JSON.stringify({costing:mode, locations:[from,to].map(stop => ({lat:stop[1],lon:stop[2]}))}));
  try {
    if (!localRoutes.has(url.href)) {
      localRoutes.set(url.href, readTravelJson(url.href).catch(() => null));
    }
    const route = await localRoutes.get(url.href);
    const seconds = route?.trip?.summary?.time;
    if (Number.isFinite(seconds) && seconds > 0) {
      note.textContent = "→ ~" + Math.ceil(seconds / 60) + " min " + (mode === "auto" ? "drive" : "walk");
    }
  } catch { /* Keep the distance estimate visible if routing cannot be verified. */ }
}

async function showLondonRail(container, date) {
  const iso = date.toISOString().slice(0, 10);
  const note = make("p", "");
  container.append(note);
  const published = () => {
    if (iso !== "2027-01-13") return;
    const source = Object.assign(make("a", "Published timetable for 13 January"),
      {href:"https://chevronsandeclairs.com/london-to-amsterdam/", target:"_blank", rel:"noopener"});
    const row = make("p", "Eurostar scheduled times (local): 08:16 → 13:20 and 15:04 → 20:22. ");
    row.append(source);
    container.append(row);
  };
  if (!location.pathname.startsWith("/demo/")) {
    note.textContent = "Live fare and availability are unavailable here.";
    published();
    return;
  }
  note.textContent = "Checking rail fares and availability…";
  try {
    const response = await fetch("/api/rail/london-amsterdam?date=" + iso, {signal:AbortSignal.timeout(18000)});
    if (!response.ok) throw new Error();
    const data = await response.json();
    if (data.state === "checked" && data.options.length) {
      note.textContent = "Live Eurostar quotes · one passenger · checked " + new Date(data.checkedAt).toLocaleString();
      const rows = make("ul", "");
      for (const option of data.options) {
        const times = option.departure.slice(11,16) + (option.arrival ? " → " + option.arrival.slice(11,16) : "");
        rows.append(make("li", option.service + " · " + times + " local · " +
          option.currency + " " + option.total + " · " + option.seats + " seats reported"));
      }
      container.append(rows);
      return;
    }
    note.textContent = data.state === "unconfigured"
      ? "Live fares and seats unavailable. A rail provider is not connected."
      : data.state === "checked"
        ? "The provider returned no Eurostar offers for this date."
        : "The rail provider did not return usable fares or seat availability.";
  } catch {
    note.textContent = "Live rail fares and seat availability could not be checked.";
  }
  published();
}

async function showWorldDays() {
  const run = ++itineraryRun;
  const panel = get("#world-days");
  panel.hidden = !trip.custom;
  if (!trip.custom) return;
  const current = trip;
  const save = get("#save-trip");
  save.disabled = true;
  current.editDays ??= {...current.saved?.days};
  const active = tripProfile(current.intent);
  const settings = {...active, cap: itineraryBudget(active, current.currency)};
  const list = get("#world-day-list");
  const explanation = get("#genome-explanation");
  const nightOptions = get("#night-out-options");
  const nightList = get("#night-out-list");
  nightOptions.hidden = true;
  nightList.replaceChildren();
  explanation.replaceChildren();
  list.replaceChildren();
  get("#world-loading").textContent = "Finding attractions and grouping nearby stops…";
  const wantsNightlife = genomeThemes(settings, "love").includes("nightlife");
  const lookupStops = city => {
    if (discovered.has(city)) return discovered.get(city);
    return discoverStops(city).then(stops => {
      discovered.set(city, stops);
      return stops;
    });
  };
  const cityCoordinates = new Map((current.region?.[2] ?? []).map(([city, latitude, longitude]) =>
    [city, {latitude, longitude}]));
  const [attractions, nightlife] = await Promise.all([
    Promise.allSettled(current.bases.map(async ([city]) => lookupStops(city))),
    wantsNightlife ? Promise.allSettled(current.bases.map(([city]) => discoverNightlife(city, cityCoordinates.get(city)))) : [],
  ]);
  let arrivalDay = 0;
  const arrivals = attractions.map((result, index) => {
    const [city, , , , count] = current.bases[index];
    const start = tripDate(settings.startDate, arrivalDay)?.toISOString().slice(0, 10);
    const end = tripDate(settings.startDate, arrivalDay + count - 1)?.toISOString().slice(0, 10);
    arrivalDay += count;
    const events = wantsNightlife && start ? (sourcedNightEvents[city] ?? []).filter(stop =>
      stop[5].currency === current.currency && stop[5].eventDate >= start && stop[5].eventDate <= end) : [];
    const mapped = nightlife[index]?.value ?? [];
    return events.length || nightlife[index]?.status === "fulfilled"
      ? {status:"fulfilled", value:[...events, ...mergeNightlife(result.value ?? [], mapped)]} : result;
  });
  if (run !== itineraryRun) return;
  get("#world-note").textContent = "Activity prices are shown where published. A cap excludes stops with unknown fees. Check venue hours and ticket availability for your dates. Distances are straight-line estimates.";
  if (current.region) {
    get("#world-note").append(" City suggestions use ",
      Object.assign(make("a", "GeoNames"), {href:"https://www.geonames.org/", target:"_blank", rel:"noopener"}),
      ". A budget cap favors shorter transfers. Pace and short-walk preferences can reduce the number of bases.");
  }
  const reasons = make("ul", "");
  if (current.intent) {
    const labels = {art:"art and museums",history:"history and architecture",nature:"parks and waterfronts",food:"markets and food",nightlife:"clubs and nightlife"};
    const parsed = Object.entries(current.intent.themes).map(([theme, level]) => ({block:"Skip ", avoid:"Prefer less ", love:"Prioritize "}[level]) + labels[theme]);
    const overrides = Object.entries(current.intent.overrides).map(([key, value]) => key === "chatBudget" ? "Daily activities: " + value.amount + " " + (value.currency || current.currency || "local currency") : value);
    explanation.append(make("p", (current.intent.model ? "Interpreted by Ollama: " : "Trip request: ") + [current.intent.query, ...parsed, ...overrides, ...(current.intent.skipCities ?? []).map(city => "Skip " + city)].join(" · ")));
  }
  explanation.append(make("p", "City ranking uses known matching places, city size and transfer distance. City fit is estimated where attraction coverage is limited."));
  explanation.append(make("h3", "Why these cities and stops"), reasons);
  if (current.region) {
    const excluded = current.region[2].filter(([city]) => skippedCity(city, settings));
    if (excluded.length) reasons.append(make("li", "Cities skipped by your deal-breakers: " + excluded.map(([city]) => city).join(", ")));
  }
  let extraDays = 0;
  if (active.chatBudget?.currency && active.chatBudget.currency !== current.currency) {
    explanation.append(make("p", "The requested budget is in a different currency. Enter the activity cap in " + (current.currency || "the destination's currency") + " in Traveler Genome to apply it."));
  }
  const routeBeforeScheduling = current.intent?.guided || current.intent?.fullerDays || active.local === "transit-only";
  const anchors = current.bases.map(([city]) => {
    const pin = current.hotelPins?.[city] ?? (current.region?.[0] === "Kerala" ? keralaStayPins[city] : null);
    return pin ? [...pin] : null;
  });
  const routedCandidates = arrivals.map(result => {
    if (result.status !== "fulfilled") return [];
    const eligible = result.value.filter(stop => allowedWorldStop(stop, settings));
    const clubs = eligible.filter(stop => stop[5]?.nightlife).slice(0, 3);
    return [...clubs, ...eligible.filter(stop => !stop[5]?.nightlife)].slice(0, 8);
  });
  if (routeBeforeScheduling) get("#world-loading").textContent = "Checking routes between stops…";
  const matrices = routeBeforeScheduling ? await Promise.all(routedCandidates.map((stops, index) => dayRouteMatrix(anchors[index] ? [anchors[index], ...stops] : stops, active.local))) : [];
  if (run !== itineraryRun) return;
  if (routeBeforeScheduling) {
    get("#world-note").textContent = "Each day reserves 60 minutes for breaks and budgets 50 minutes per visit. Nearby stops are paired using routed times. First- and last-mile connections may need checking.";
    if (active.local === "transit-only") get("#world-note").append(" Public transit only: no driving legs are planned. Local links use verified walking routes where available.");
  }
  let dayNumber = 0;
  const scheduledClubs = new Set();
  for (const [index, result] of arrivals.entries()) {
    const [city, , , , count] = current.bases[index];
    const candidates = routeBeforeScheduling ? routedCandidates[index] : result.status === "fulfilled" ? result.value : [];
    const route = index > 0 ? current.bases[index - 1][0] + " → " + city : null;
    const publicLeg = publicKeralaTransfers[route];
    const strictTransit = active.local === "transit-only";
    const rail = strictTransit && publicLeg?.provider ? publicLeg : railTimetables[route];
    const unverifiedTransit = strictTransit && route && !publicLeg && !rail;
    const transferMinutes = {"Kochi → Munnar":260,"Munnar → Alappuzha":335,"Alappuzha → Varkala":114}[route] ?? 0;
    const routes = matrices[index];
    const anchor = routeBeforeScheduling ? anchors[index] : null;
    if (anchor) {
      const pinEditor = make("details", "");
      pinEditor.append(make("summary", city + " starting point · " + anchor[0]));
      const form = make("form", "");
      form.className = "input-row";
      const point = make("input", "");
      point.setAttribute("aria-label", city + " hotel latitude and longitude");
      point.value = anchor.slice(1,3).join(", ");
      const apply = make("button", "Update hotel pin");
      const feedback = make("p", "");
      feedback.setAttribute("role", "status");
      form.append(point, apply);
      if (anchor[3]) pinEditor.append(Object.assign(make("a", "View sample hotel"), {href:anchor[3],target:"_blank",rel:"noopener"}));
      pinEditor.append(form, feedback);
      form.addEventListener("submit", event => {
        event.preventDefault();
        const pieces = point.value.trim().split(/\s*,\s*/);
        const [lat, lon] = pieces.map(Number);
        if (pieces.length !== 2 || pieces.some(value => !value) ||
            !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
          feedback.textContent = "Enter latitude and longitude separated by a comma.";
          return;
        }
        current.hotelPins = {...current.hotelPins, [city]:["Your hotel pin",lat,lon]};
        void showWorldDays();
      });
      explanation.append(pinEditor);
    }
    const start = tripDate(settings.startDate, dayNumber);
    if (wantsNightlife && start) {
      const end = tripDate(settings.startDate, dayNumber + count - 1);
      const eventSearch = new URL("https://www.google.com/search");
      eventSearch.searchParams.set("q", `${city} DJ club events tickets ${start.toISOString().slice(0, 10)} to ${end.toISOString().slice(0, 10)}`);
      const moreEvents = make("p", "");
      moreEvents.append(Object.assign(make("a", `More event listings in ${city}`),
        {href:eventSearch.href, target:"_blank", rel:"noopener"}));
      explanation.append(moreEvents);
    }
    const citySettings = {...settings, transfer: index > 0,
      startDate: start?.toISOString().slice(0, 10), reserveTransferDay: Boolean(unverifiedTransit || (start && rail?.reserveDay)), routes, transferMinutes, anchor,
      outdoorArrival: Boolean(rail?.timetable), fullerDays: Boolean(current.intent?.fullerDays || current.intent?.guided)};
    const days = scheduleWorldDays(candidates, count, citySettings);
    const matching = candidates.filter(stop => allowedWorldStop(stop, settings) && stopMatches(stop, settings, "love"));
    const blocked = candidates.filter(stop => stopMatches(stop, settings, "block"));
    const withinBudget = candidates.filter(stop => !stopMatches(stop, settings, "block") && !allowedWorldStop(stop, settings));
    const omitted = matching.filter(stop => !days.flat().includes(stop));
    const reason = matching.length
      ? city + " has matches for your interests, including " + matching.slice(0, 3).map(stop => stop[0]).join(", ") + "."
      : city + " has no confirmed interest matches in the available stop data.";
    reasons.append(make("li", reason));
    if (blocked.length) reasons.append(make("li", city + " · skipped by deal-breakers: " + blocked.map(stop => stop[0]).join(", ")));
    if (strictTransit && anchor && keralaLocalBus[city]) {
      const [status, href] = keralaLocalBus[city];
      const line = make("li", city + " bus check: " + status + " ");
      line.append(Object.assign(make("a", "View route source"), {href,target:"_blank",rel:"noopener"}));
      reasons.append(line);
    }
    if (withinBudget.length) reasons.append(make("li", city + " · left out because admission exceeds your cap or has no verified fee: " + withinBudget.map(stop => stop[0]).join(", ")));
    if (omitted.length) {
      let added = 1;
      while (added <= candidates.length &&
        matching.some(stop => !scheduleWorldDays(candidates, count + added, citySettings).flat().includes(stop))) added++;
      if (added <= candidates.length) {
        extraDays += added;
        reasons.append(make("li", city + " · add " + added + (added === 1 ? " day" : " days") + " for " + omitted.map(stop => stop[0]).join(", ")));
      }
    }
    const used = new Set(days.flatMap((stops, offset) =>
      (current.editDays[dayNumber + offset + 1]?.stops ?? stops).map(stopKey)));
    const cityStops = result.value ?? [];
    for (const [day, plannedStops] of days.entries()) {
      const number = dayNumber + 1;
      const savedDay = current.editDays[number];
      const stops = savedDay?.stops ?? plannedStops;
      const pins = new Set(savedDay?.pins ?? []);
      let dayRoutes = routes;
      if (savedDay?.edited && stops.length) {
        dayRoutes = await dayRouteMatrix(anchor ? [anchor, ...stops] : stops, active.local);
        if (run !== itineraryRun) return;
      }
      current.editDays[number] = {stops, pins:[...pins], edited:Boolean(savedDay?.edited)};
      const item = make("li", "");
      item.id = "trip-day-" + (dayNumber + 1);
      const date = tripDate(citySettings.startDate, day);
      const label = date?.toLocaleDateString("en-GB", {weekday:"short", day:"numeric", month:"short", timeZone:"UTC"});
      const heading = make("h4", "");
      heading.append(Object.assign(make("span", "Day " + ++dayNumber), {className:"day-number"}), city);
      item.append(heading);
      if (label) item.append(Object.assign(make("time", label), {dateTime:date.toISOString().slice(0, 10)}));
      const {total, unknown} = activityCost(stops);
      const currency = current.currency ?? active.chatBudget?.currency;
      const amount = value => currency ? new Intl.NumberFormat(undefined, {style:"currency", currency}).format(value) : value.toFixed(2);
      const budget = make("p", (currency ? amount(total) : amount(total) + " local") + " activities" +
        (settings.cap === null ? "" : " / " + amount(settings.cap)) +
        (unknown ? " · " + unknown + " unpriced" : ""));
      budget.className = "day-budget";
      item.append(budget);
      const editor = Object.assign(make("details", ""), {className:"trip-details stop-editor", open:current.editingDay === number});
      editor.append(make("summary", "Edit stops"));
      const notes = Object.assign(make("details", ""), {className:"trip-details"});
      notes.append(make("summary", "Transport, hours and fees"));
      if (day === 0 && route) {
        const transfer = make("p", route + (date ? " · search with " + date.toISOString().slice(0, 10) : " · choose a travel date"));
        if (rail) transfer.append(" · ", Object.assign(make("a", rail.provider === "road route" ? "Check the road route" : "Check " + rail.provider + " departures"),
          {href:rail.url, target:"_blank", rel:"noopener"}));
        else transfer.append(strictTransit ? " · Public transport unverified. Confirm this leg before traveling." : " · Intercity travel time unverified. Check operator schedules for this route.");
        item.append(Object.assign(make("p", route), {className:"trip-transfer"}));
        notes.append(transfer);
        if (route === "London → Amsterdam" && date) {
          const quotes = make("div", "");
          notes.append(quotes);
          void showLondonRail(quotes, date);
        }
        if (rail?.detail) {
          const detail = make("p", rail.detail + " ");
          detail.append(Object.assign(make("a", "Travel time source"), {href:rail.timetable, target:"_blank", rel:"noopener"}));
          notes.append(detail);
        }
      }
      if (routeBeforeScheduling || savedDay?.edited) {
        notes.append(make("p", "Breaks: 60 min reserved for lunch and a rest."));
        if (anchor && stops.length) {
          const firstLeg = dayRoutes?.lookup(anchor, stops[0]);
          if (firstLeg) notes.append(make("p", anchor[0] + " → " + stops[0][0] + " · ~" +
            (firstLeg.minutes ? firstLeg.minutes + " min routed " + firstLeg.mode : "0 min (on site)") + (day === 0 && route ? " after hotel arrival" : "")));
        }
        if (anchor && !stops.length && !savedDay?.edited && !(day === 0 && route)) {
          item.append(make("p", "No first stop fits a verified route from this hotel pin. Check local bus options above or move the hotel pin."));
        }
        if (dayRoutes && !dayRoutes.verified && candidates.length > 1) notes.append(make("small", "Route data unavailable. Travel times may be estimates."));
      }
      const stopList = Object.assign(make("ol", ""), {className:"day-stops"});
      for (const [position, stop] of stops.entries()) {
        const [name, , , fee, source, meal] = stop;
        const detail = make("li", "");
        const link = make("a", name);
        link.href = source ?? `https://www.openstreetmap.org/?mlat=${stop[1]}&mlon=${stop[2]}#map=17/${stop[1]}/${stop[2]}`;
        link.target = "_blank";
        link.rel = "noopener";
        const price = fee === 0 ? "Public outdoor stop" : fee === null ? (/café|cafe|restaurant/i.test(name) ? "Menu prices unverified" : "Admission price unverified") : `${current.currency ?? ""} ${fee} published adult admission`;
        let gap = "";
        if (position) {
          const previous = stops[position - 1];
          const routed = routedWalks.find(([a, b]) => [a,b].includes(previous[0]) && [a,b].includes(name));
          const distance = stopDistance(previous, stop);
          const timed = dayRoutes?.lookup(previous, stop);
          gap = timed ? "→ ~" + timed.minutes + " min " + timed.mode : routed ? "→ ~" + routed[2] + " min walk"
            : "→ ~" + Math.max(1, Math.ceil(distance * 15)) + "+ min walk (estimate)";
        }
        const match = stopMatches(stop, settings, "love") ? " · Matches your interests" : stopMatches(stop, settings, "avoid") ? " · Lower priority for you" : "";
        const leg = Object.assign(make("small", gap), {className:"stop-leg"});
        if (gap) detail.append(leg);
        detail.append(link);
        const key = stopKey(stop);
        if (pins.has(key)) detail.append(Object.assign(make("span", "Pinned"), {className:"stop-pinned"}));
        const options = swapOptions(stops, stop, cityStops, used, settings, date);
        editor.append(makeStopEditor(stop, options, pins.has(key), (action, replacement) => {
          if (current !== trip || save.disabled) return;
          const edited = action !== "pin";
          if (action === "pin") {
            if (pins.has(key)) pins.delete(key);
            else pins.add(key);
          }
          const nextStops = !edited ? stops : action === "remove"
            ? stops.filter((_, index) => index !== position)
            : stops.map((entry, index) => index === position ? replacement : entry);
          if (replacement?.[5]?.eventDate && position !== stops.length - 1) {
            nextStops.push(...nextStops.splice(position, 1));
          }
          current.editDays[number] = {stops:nextStops, pins:[...pins], edited:edited || Boolean(savedDay?.edited)};
          current.editingDay = number;
          persistTrip(current);
          void showWorldDays();
        }));
        const stopNotes = make("p", "");
        const priceLabel = meal?.eventDate
          ? (fee === 0 ? "Free admission" : `${current.currency} ${fee} listed ticket`)
          : meal?.nightlife ? "Ticket prices vary by event" : price;
        stopNotes.append(make("strong", name), make("small", priceLabel + match));
        if (meal?.nightlife) {
          scheduledClubs.add(stop);
          detail.append(Object.assign(make("small", "Night out · " + (meal.evening ?? "Check events & tickets")), {className:"meal-line"}));
          if (meal.priceSource) stopNotes.append(Object.assign(make("a", "Admission source"), {href:meal.priceSource, target:"_blank", rel:"noopener"}));
          stopNotes.append(make("small", "Confirm the event, entry rules and a route back for your date."));
        }
        if (meal?.when) {
          detail.append(Object.assign(make("small", meal.when + " · Try " +
            (active.foodStyle === "plant-based" ? meal.vegan : meal.dish)), {className:"meal-line"}));
          stopNotes.append(make("small", "Confirm opening hours and menu."));
        }
        if (position && current.intent?.guided && !dayRoutes && gap.includes("(estimate)")) {
          void updateRoutedTime(stops[position - 1], stop, leg);
        }
        if (date) {
          const hours = openingOn(stop, date);
          if (hours) stopNotes.append(Object.assign(make("a", hours), {
            href:venueHours[stop[0]].source, target:"_blank", rel:"noopener",
          }));
          else stopNotes.append(make("small", "Opening hours unverified for this date"));
        }
        notes.append(stopNotes);
        stopList.append(detail);
      }
      if (stops.length) item.append(stopList);
      if (stops.length) item.append(editor);
      if (notes.childElementCount > 1) item.append(notes);
      if (!stops.length && !(day === 0 && citySettings.reserveTransferDay)) item.append(make("p", result.status === "rejected" ? result.reason.message : "Open time"));
      list.append(item);
    }
  }
  save.disabled = false;
  if (current.editingDay) {
    const summary = get("#trip-day-" + current.editingDay + " .stop-editor summary");
    summary?.focus({preventScroll:true});
  }
  if (wantsNightlife) {
    for (const [index, result] of arrivals.entries()) {
      const alternatives = (result.value ?? []).filter(stop =>
        stop[5]?.nightlife && !scheduledClubs.has(stop) && !stopMatches(stop, settings, "block"));
      const [city] = current.bases[index];
      for (const stop of alternatives.slice(0, 2)) {
        const [name, , , fee, source] = stop;
        const item = make("li", "");
        item.append(Object.assign(make("a", name), {href:source, target:"_blank", rel:"noopener"}));
        const event = stop[5]?.eventDate ? " · " + stop[5].eventDate + " · " + stop[5].evening : "";
        item.append(make("small", city + event + " · " + nightlifeOptionNote(fee, settings.cap, current.currency)));
        nightList.append(item);
      }
    }
    nightOptions.hidden = !nightList.childElementCount;
  }
  get("#world-loading").textContent = wantsNightlife && !scheduledClubs.size && nightOptions.hidden
    ? nightlife.some(result => result.status === "rejected")
      ? "Nightlife listings are unavailable for part of this route."
      : "No nightlife venues found along this route."
    : "";
  explanation.append(make("p", extraDays
    ? "Suggested duration with these same cities: " + (current.days + extraDays) + " days. This fits the additional known stops that match your priorities."
    : wantsNightlife && !scheduledClubs.size
      ? "No nightlife stop is confirmed in the day-by-day plan."
      : "At " + current.days + " days, the plan fits all identified priority stops that meet these constraints."));
}

function nightlifeOptionNote(fee, cap, currency) {
  const budget = currency === "INR" ? "₹" + cap : [currency, cap].filter(value => value != null).join(" ");
  if (cap !== null && fee === null) return "Price unverified · Outside your " + budget + " daily plan";
  if (cap !== null && fee > cap) return `${currency ?? ""} ${fee} listed · Over your ${budget} daily budget`.trim();
  return "Check the event and your ride back";
}

function persistTrip(current) {
  try {
    storeTrip(current);
    get("#trip-save-status").textContent = "Saved on this device";
    get("#resume-trip").hidden = false;
  } catch {
    get("#trip-save-status").textContent = "Could not save in this browser. Your edits are visible for this visit.";
  }
}

function resumeTrip(record) {
  ++promptRun;
  const url = new URL(location.href);
  url.searchParams.set("saved", record.id);
  history.replaceState(history.state, "", url);
  render(null, {...record.plan, intent:record.intent, saved:record, hotelPins:record.hotelPins});
  showStep("itinerary");
}

function readTripIntent(raw) {
  const text = raw.trim().replace(/\bkerela\b/gi, "Kerala").replace(/\barchitechture\b/gi, "architecture");
  const duration = /\b(\d+)\s*-?\s*days?\b/i.exec(text);
  const destination = text.split(/[;.!?]|,\s+(?=with\b|for\b|no\b|avoid\b|skip\b|focus\b|prefer\b)/i)[0]
    .replace(/^(?:i would like to visit|i want to go to|i would love to go to|i am going to|i’m going to)\s+/i, "")
    .replace(/^(?:please\s+)?(?:plan(?: me)?|build(?: me)?|i (?:want|need))\s+/i, "")
    .replace(/^(?:a\s+)?\d+\s*-?\s*days?\s+/i, "")
    .replace(/^(?:a\s+)?(?:(?:trip|tour|holiday|vacation|itinerary)\s+(?:to|in|around|through|of)\s+|visit\s+)/i, "")
    .replace(/\s+(?:with|focusing on|focused on|no|avoid|skip)\s+.*$/i, "")
    .replace(/\s+(?:for\s+)?\d+\s*-?\s*days?\s*$/i, "")
    .replace(/\s+(?:starting|from|on)\s+\d{4}-\d{2}-\d{2}.*$/i, "").trim();
  const themes = {};
  for (const [theme, pattern] of Object.entries(travelThemes)) {
    for (const clause of text.split(/[,;.!?]|\bbut\b/i)) {
      if (!pattern.test(clause) && !(theme === "nature" && /backwaters?|outdoors?|nature/i.test(clause))) continue;
      const excluded = /\b(?:no|skip|avoid|without)\b/i.test(clause);
      const preferred = /\b(?:with|prefer|love|focus(?:ed|ing)?\s+on|prioritize|include|favorites?|favourites?)\b/i.test(clause);
      if (excluded || (preferred && themes[theme] !== "block")) themes[theme] = excluded ? "block" : "love";
    }
  }
  const overrides = {};
  if (/\b(?:relaxed pace|slow pace|take it easy)\b/i.test(text)) overrides.pace = "relaxed";
  if (/\b(?:public transit|public transport)\b/i.test(text)) overrides.local = "transit";
  if (/\b(?:short walks?|minimal walking|less walking)\b/i.test(text)) overrides.local = "short";
  if (/\b(?:by train|prefer trains?|train only)\b/i.test(text)) overrides.intercity = "train";
  if (/\b(?:public transit only|public transport only|no taxis|no cars)\b/i.test(text)) overrides.local = "transit-only";
  if (/\b(?:plant.based|vegan|vegetarian|no meat|no seafood)\b/i.test(text)) overrides.foodStyle = "plant-based";
  const start = /\b\d{4}-\d{2}-\d{2}\b/.exec(text)?.[0];
  if (tripDate(start, 0)?.toISOString().slice(0, 10) === start && start) overrides.startDate = start;
  return {query: destination + (duration ? " for " + duration[1] + " days" : ""), themes, overrides};
}

function itineraryBudget(settings, currency) {
  if (settings.chatBudget && (!settings.chatBudget.currency || settings.chatBudget.currency === currency)) {
    return settings.chatBudget.amount;
  }
  return settings.worldBudget?.[currency || "public"] ?? null;
}

function tripProfile(intent) {
  if (!intent) return profile;
  const saved = Object.fromEntries(["love", "avoid", "block"].flatMap(level =>
    genomeThemes(profile, level).map(theme => [theme, level])));
  return {...profile, ...intent.overrides, skipCities: [profile.skipCities, ...(intent.skipCities ?? [])].filter(Boolean).join(", "), themes: {...saved, ...intent.themes}};
}

async function researchRegion(region, intent) {
  const settings = tripProfile(intent);
  const cities = region[2].filter(([city]) => !skippedCity(city, settings));
  if (!genomeThemes(settings, "love").length && !genomeThemes(settings, "block").length) return new Map();
  const shortlist = cities.filter(([city]) => !Object.hasOwn(europeCities, city)).slice(0, 4);
  const results = await Promise.allSettled(shortlist.map(async ([city, latitude, longitude]) =>
    [city, await discoverStops(city, {latitude, longitude})]));
  const research = new Map(results.filter(result => result.status === "fulfilled").map(result => result.value));
  for (const [city, stops] of research) discovered.set(city, stops);
  if (!genomeThemes(settings, "love").includes("nightlife")) return research;
  const nightlife = await Promise.allSettled(cities.slice(0, 4).map(async ([city, latitude, longitude]) =>
    [city, await discoverNightlife(city, {latitude, longitude})]));
  for (const result of nightlife) {
    if (result.status !== "fulfilled") continue;
    const [city, venues] = result.value;
    research.set(city, mergeNightlife(research.get(city) ?? europeCities[city] ?? [], venues));
  }
  return research;
}

let promptRun = 0;
function regionalTrip(prompt, region, intent, research) {
  const settings = {...tripProfile(intent), research};
  const [name, currency, cities] = region;
  const days = Number(/\s+for\s+(\d+)\s+days?$/i.exec(prompt)?.[1] || 9);
  const cap = itineraryBudget(settings, currency);
  const candidates = name === "Kerala"
    ? [...cities.filter(city => city[0] === "Kochi"), ...cities.filter(city => city[0] !== "Kochi")]
    : cities;
  const coastalRoute = name === "Kerala" && days === 4 && settings.pace !== "relaxed" &&
    ["Kochi", "Alappuzha"].every(city => !skippedCity(city, settings));
  let route;
  if (name === "Kerala" && intent?.guided) {
    const hills = intent.focus === "hills";
    const coastal = intent.focus === "coast";
    const proposed = days <= 4
      ? ["Kochi", hills && settings.pace !== "relaxed" ? "Munnar" : "Alappuzha"]
      : days <= 7 || settings.pace === "relaxed"
        ? coastal ? ["Kochi", "Alappuzha", "Varkala"] : ["Kochi", "Munnar", "Alappuzha"]
        : ["Kochi", "Munnar", "Alappuzha", "Varkala"];
    route = proposed.filter(city => !skippedCity(city, settings));
  } else {
    route = coastalRoute ? ["Kochi", "Alappuzha"] : pickRegionCities(candidates, days, settings, cap);
  }
  const plan = planCustom(`${route.join(" → ")} for ${days} days`);
  return plan && {...plan, prompt, title: `${name} tour · ${route.join(", ")}`, currency: currency || plan.currency, region, intent, research};
}

async function runPrompt(prompt, step, guidedIntent) {
  const run = ++promptRun;
  if (step === "genome" || guidedIntent?.guided) launchPlanes();
  let intent = guidedIntent ?? readTripIntent(prompt);
  if (!guidedIntent && location.pathname.startsWith("/demo/")) {
    get("#prompt-status").textContent = "Reading your trip request with Ollama…";
    try {
      const response = await fetch("/api/prompt-intent", {method:"POST",
        headers:{"Content-Type":"application/json"}, body:JSON.stringify({prompt}), signal:AbortSignal.timeout(115000)});
      if (!response.ok) throw new Error("Ollama is unavailable.");
      const parsed = await response.json();
      intent = {...parsed, model: "Ollama", themes: {...intent.themes, ...parsed.themes}, overrides: {...intent.overrides, ...parsed.overrides}};
    } catch {
      if (run === promptRun) get("#prompt-status").textContent = "Ollama could not read this request. Check that Ollama is running and try again.";
      return;
    }
    if (run !== promptRun) return;
  }
  prompt = intent.query;
  const demoStart = new URLSearchParams(location.search).get("start");
  if (!intent.overrides.startDate && demoStart && tripDate(demoStart, 0)?.toISOString().slice(0, 10) === demoStart) intent.overrides.startDate = demoStart;
  const hasOverrides = Object.keys(intent.themes).length || Object.keys(intent.overrides).length || intent.skipCities?.length;
  const key = hasOverrides ? null : /^\s*(?:full )?kerala(?: tour)?$/i.test(prompt) ? "kerala" :
    /^(?:japan(?: tour)?|tokyo, kyoto and osaka)$/i.test(prompt) ? "japan" : null;
  let custom = planCustom(prompt);
  if (!key && !/(?:→|->)/.test(prompt)) {
    const base = prompt.replace(/\s+for\s+\d+\s+days?$/i, "").replace(/\s+(?:trip|tour)$/i, "").trim()
      .replace(/^(?:the\s+)?(?:uk|u\.k\.?|united kingdom)$/i, "United Kingdom");
    get("#prompt-status").textContent = "Looking up cities…";
    try {
      // The guided Kerala route and its venue catalog are bundled with the demo.
      const matches = intent.guided && /^(?:full\s+)?kerala$/i.test(base)
        ? [["Kerala", "INR", []]]
        : Object.hasOwn(europeCities, custom?.bases[0][0]) ? [] : await findRegion(base);
      if (run !== promptRun) return;
      if (matches.length > 1) {
        get("#prompt-status").textContent = "Several regions have that name. Add the country after a comma.";
        return;
      }
      if (!matches.length && custom && !genomeThemes(tripProfile(intent), "love").includes("nightlife")) {
        const [city] = custom.bases[0];
        if (!discovered.has(city)) discovered.set(city, await discoverStops(city));
        if (run !== promptRun) return;
      }
      if (matches.length) {
        get("#prompt-status").textContent = "Researching nearby places for your preferences…";
        const research = intent.guided ? new Map() : await researchRegion(matches[0], intent);
        if (run !== promptRun) return;
        custom = regionalTrip(prompt, matches[0], intent, research);
        if (!custom) {
          get("#prompt-status").textContent = "No route matched. Check your city skip list and use a duration from 1 to 30 days.";
          return;
        }
      }
    } catch (error) {
      if (run === promptRun) {
        const status = get("#prompt-status");
        status.textContent = error instanceof TypeError ? "The place lookup could not connect. " : error.message + " ";
        const retry = make("button", "Retry trip", {type: "button"});
        retry.addEventListener("click", () => runPrompt(prompt, step, intent));
        status.append(retry);
      }
      return;
    }
  }
  if (!key && !custom) {
    get("#prompt-status").textContent = "Enter a city or up to 8 distinct cities separated by →. Trips can be up to 30 days.";
    return;
  }
  if (custom && !custom.intent) custom.intent = intent;
  const url = new URL(location.href);
  if (url.searchParams.has("saved")) {
    url.searchParams.delete("saved");
    history.replaceState(history.state, "", url);
  }
  render(key, custom);
  get("#prompt-status").textContent = "Enter a country, region, city, or route.";
  showStep(step);
}
get("#prompt form").addEventListener("submit", (event) => {
  event.preventDefault();
  runPrompt(get("#trip-prompt").value.trim(), "genome");
});
get("#europe-example").addEventListener("click", () => runPrompt("Europe tour", "itinerary"));
get("#spain-example").addEventListener("click", () => runPrompt("Spain tour", "itinerary"));

for (const button of document.querySelectorAll("[data-example]")) {
  button.addEventListener("click", () => {
    promptRun++;
    render(button.dataset.example);
    showStep("genome");
  });
}
for (const tab of tabs) tab.addEventListener("click", () => showStep(tab.dataset.step));
get("#genome-form").addEventListener("submit", (event) => {
  event.preventDefault();
  profile = {
    startDate: get("#trip-start").value,
    themes: Object.fromEntries(Array.from(document.querySelectorAll("[data-theme]"), input => [input.dataset.theme, input.value])),
    skipCities: get("#genome-skip").value,
    budget: trip.custom ? profile.budget : { ...profile.budget, [trip.currency]: Number(get("#hotel-budget").value) || null },
    worldBudget: trip.custom ? {...profile.worldBudget,
      [trip.currency || "public"]: get("#activity-budget").value === "" ? null : Number(get("#activity-budget").value)}
      : profile.worldBudget,
    activityBudget: trip === trips.kerala
      ? (get("#activity-budget").value === "" ? null : Number(get("#activity-budget").value))
      : profile.activityBudget,
    local: get("#local-mode").value,
    intercity: get("#intercity-mode").value,
    pace: get("#pace").value,
  };
  try { localStorage.setItem(profileKey, JSON.stringify(profile)); } catch {}
  if (trip.region) {
    const updated = regionalTrip(trip.prompt, trip.region, trip.intent, trip.research);
    if (!updated) {
      get("#prompt-status").textContent = "All candidate cities are excluded. Remove a city from your skip list or try another destination.";
      showStep("prompt");
      return;
    }
    render(null, updated);
    showStep("itinerary");
    return;
  }
  approved = false;
  get("#approve").textContent = "Approve itinerary and view hotels";
  updateRecommendations();
  quote();
  showStep("itinerary");
});
get("#approve").addEventListener("click", () => {
  approved = true;
  get("#approve").textContent = "View approved itinerary hotels";
  showStep("hotels");
});
get("#base-choice").addEventListener("change", quote);
get("#review-room").addEventListener("click", () => { get("#review").hidden = false; });
const requested = new URLSearchParams(location.search).get("trip");
const compare = new URLSearchParams(location.search).get("compare") === "1";
const consoleBudget = get("#console-budget");
const consoleDay = get("#console-day");
let routePreset = "short";

function refreshRouteConsole() {
  const short = routePreset === "short";
  const budget = Number(consoleBudget.value);
  const days = buildKeralaPlan({ activityBudget: budget, local: routePreset, pace: short ? "relaxed" : "packed" });
  const day = days[Number(consoleDay.value)];
  const price = (amount) => "₹" + amount.toLocaleString("en-IN", { maximumFractionDigits: 2 });
  get("#console-limit").textContent = price(budget);
  get("#console-easy").setAttribute("aria-pressed", String(short));
  get("#console-full").setAttribute("aria-pressed", String(!short));
  get("#console-stats").replaceChildren(...[
    ["Trip stops", days.reduce((total, entry) => total + entry.stops.length, 0)],
    ["Trip activity fees", price(days.reduce((total, entry) => total + entry.spend, 0))],
    ["Selected day fees", price(day.spend)],
  ].map(([label, value]) => {
    const stat = make("div", "");
    stat.append(make("dt", label), make("dd", value));
    return stat;
  }));
  get("#console-stops").replaceChildren(...day.stops.map(([name, fee], index) => {
    const item = make("li", "");
    const last = day.stops[index - 1]?.[0];
    const leg = routedWalks.find(([a, b]) => (a === name && b === last) || (b === name && a === last));
    item.append(make("strong", name), make("small", price(fee) + (last ? (leg ? ` · ~${leg[2]} min walk` : " · Walk time unverified") : "")));
    return item;
  }));
}

consoleDay.replaceChildren(...keralaDays.map(([city], index) => {
  const option = make("option", `Day ${index + 1} · ${city}`);
  option.value = index;
  return option;
}));
consoleDay.value = "4";
consoleBudget.addEventListener("input", refreshRouteConsole);
consoleDay.addEventListener("change", refreshRouteConsole);
for (const [button, preset, budget] of [["#console-easy", "short", 25], ["#console-full", "walk", 500]]) {
  get(button).addEventListener("click", () => {
    routePreset = preset;
    consoleBudget.value = budget;
    refreshRouteConsole();
  });
}
refreshRouteConsole();
render(requested === "japan" ? "japan" : "kerala");
showStep(requested === "japan" || requested === "kerala" || compare ? "itinerary" : "prompt");
get("#comparison").open = compare && trip === trips.kerala;
const chat = get("#kerala-chat");
const chatTurns = get("#chat-turns");
const chatOptions = get("#chat-options");
const chatRobot = get(".robot-guide");
let robotReaction = 0;

function reactRobot(state) {
  const reaction = ++robotReaction;
  chatRobot.removeAttribute("data-reaction");
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (reaction === robotReaction) chatRobot.dataset.reaction = state;
  }));
}

function chatMessage(message, reply = false) {
  if (reply) reactRobot("answer");
  const bubble = make("p", message);
  bubble.className = reply ? "chat-reply" : "chat-question";
  if (!reply) {
    const avatar = make("span", "");
    avatar.className = "robot-avatar";
    avatar.setAttribute("aria-hidden", "true");
    bubble.prepend(avatar);
  }
  chatTurns.append(bubble);
}

function chatAsk(question, choices, receive) {
  chatMessage(question);
  chatOptions.replaceChildren(...choices.map(([value, label]) => {
    const button = make("button", label);
    button.type = "button";
    button.addEventListener("click", () => {
      chatOptions.replaceChildren();
      chatMessage(label, true);
      receive(value);
    });
    return button;
  }));
  chatOptions.firstElementChild.focus();
}

function chatType(question, receive, suggested = "") {
  chatMessage(question);
  const form = make("form", "");
  form.className = "input-row";
  const input = make("input", "");
  input.required = true;
  input.maxLength = 240;
  input.placeholder = "Type your reply";
  input.value = suggested;
  input.setAttribute("aria-label", question);
  const button = make("button", "Send");
  button.className = "primary";
  form.append(input, button);
  form.addEventListener("submit", event => {
    event.preventDefault();
    const reply = input.value.trim();
    if (!reply) return;
    chatMessage(reply, true);
    receive(reply);
  });
  chatOptions.replaceChildren(form);
  input.focus();
}

function readChatDates(reply) {
  reply = reply.replace(/\b(\d{1,2})(?:st|nd|rd|th)\b/gi, "$1");
  const isoDates = [...reply.matchAll(/\b\d{4}-\d{2}-\d{2}\b/g)].map(match => match[0]);
  if (isoDates.some(value => tripDate(value, 0)?.toISOString().slice(0, 10) !== value)) return null;
  const range = /\b(\d{1,2})\s*(?:to|through|[-–])\s*(\d{1,2})\s+([a-z]+)\s+(\d{4})\b/i.exec(reply);
  const named = /\b(?:\d{1,2}\s+[a-z]+|[a-z]+\s+\d{1,2},?)\s+\d{4}\b/i.exec(reply)?.[0];
  let [startDate, endDate] = isoDates;
  if (!startDate && (range || named)) {
    const start = Date.parse((range ? range[1] + " " + range[3] + " " + range[4] : named) + " UTC");
    if (Number.isFinite(start)) startDate = new Date(start).toISOString().slice(0, 10);
    if (startDate && range) {
      const end = Date.parse(range[2] + " " + range[3] + " " + range[4] + " UTC");
      if (Number.isFinite(end)) endDate = new Date(end).toISOString().slice(0, 10);
    }
  }
  if (!startDate && !range && !named) {
    const date = /\b(\d{1,2})\s+(january|february|march|april|may|june|july|august|september|october|november|december)\b/i.exec(reply);
    if (date) {
      const today = new Date().toISOString().slice(0, 10);
      const year = Number(today.slice(0, 4));
      const upcoming = Date.parse(date[0] + " " + year + " UTC");
      if (!Number.isFinite(upcoming)) return null;
      const nextDate = new Date(upcoming).toISOString().slice(0, 10);
      const candidate = Date.parse(date[0] + " " + (nextDate < today ? year + 1 : year) + " UTC");
      if (!Number.isFinite(candidate) || new Date(candidate).getUTCDate() !== Number(date[1])) return null;
      startDate = new Date(candidate).toISOString().slice(0, 10);
    }
  }
  const words = ["zero","one","two","three","four","five","six","seven","eight","nine","ten","eleven","twelve"];
  const duration = /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\s*-?\s*(days?|weeks?)\b/i.exec(reply);
  const count = duration && (Number(duration[1]) || words.indexOf(duration[1].toLowerCase()));
  const days = endDate && startDate ? (tripDate(endDate, 0) - tripDate(startDate, 0)) / 86400000 + 1
    : duration ? count * (/^week/i.test(duration[2]) ? 7 : 1) : null;
  return days >= 1 && days <= 30 ? {days, startDate} : null;
}

function launchPlanes() {
  const scene = get(".flight-scene");
  scene.classList.remove("departing");
  requestAnimationFrame(() => requestAnimationFrame(() => scene.classList.add("departing")));
}

function startTripChat(example = false) {
  launchPlanes();
  chat.hidden = false;
  reactRobot("wave");
  chatTurns.replaceChildren();
  chatAskDestination(example === true);
}

function chatAskDestination(example) {
  chatType("Where would you like to go? A city, region, or country works.", destination => {
    const query = readTripIntent(destination).query.replace(/\s+for\s+\d+\s+days$/i, "").replace(/\s+(tour|trip)$/i, "");
    askDates(query, example);
  }, example ? "I would like to visit Kerala" : "");
}

function askDates(destination, example) {
  chatType("When are you going and for how long? You can give a date range or say how many days if dates are flexible.", reply => {
    const dates = readChatDates(reply);
    if (!dates) {
      chatMessage("I need a duration of 1 to 30 days. Try ‘five days from 12 May 2027’ or ‘12 to 17 May 2027’.");
      askDates(destination, example);
      return;
    }
    askBudget(destination, dates, example);
  }, example ? "10 to 19 February 2027" : "");
}

function askBudget(destination, dates, example) {
  chatType("What is your daily activities budget per person? For example, ‘around €40 a day’ or ‘no limit’.", reply => {
    const amount = /\d+(?:[,.]\d+)?/.exec(reply)?.[0];
    if (!amount && !/\b(no limit|flexible|skip|none|any budget|unlimited)\b/i.test(reply)) {
      chatMessage("Give a daily amount or say ‘no limit’.");
      askBudget(destination, dates, example);
      return;
    }
    const currency = /\b(EUR|GBP|INR|USD|JPY|AUD|CAD)\b/i.exec(reply)?.[0].toUpperCase() ??
      (reply.includes("€") ? "EUR" : reply.includes("£") ? "GBP" : reply.includes("₹") ? "INR" : reply.includes("$") ? "USD" : null);
    const budget = amount ? {amount:Number(amount.replace(",", ".")), currency} : {amount:null,currency:null};
    chatType("What would you love to do or rather skip? Tell me your pace and walking preference too.", interests => {
      const terms = interests.replace(/\band\s+(?=no\b|avoid\b|skip\b|without\b)/gi, ", ");
      const details = readTripIntent("Trip with " + terms.split(/[,;.!?]|\bbut\b/i).map(clause => "with " + clause.trim()).join(", "));
      const query = destination + " for " + dates.days + " days";
      const overrides = {...details.overrides, chatBudget:budget};
      if (dates.startDate) overrides.startDate = dates.startDate;
      chatMessage("I’ll compare places that fit and group nearby stops into each day.");
      chatOptions.replaceChildren();
      get("#trip-prompt").value = query;
      const kerala = /^(?:full\s+)?kerala$/i.test(destination);
      const focus = /tea|hill/i.test(interests) && !/beach|backwater/i.test(interests) ? "hills"
        : /beach|backwater/i.test(interests) && !/tea|hill/i.test(interests) ? "coast" : "mix";
      runPrompt(query, "itinerary", {query, themes:details.themes, overrides, fullerDays:true, guided:kerala, focus});
    }, example ? "I love beaches, backwaters, tea hills and local food. Public transit only, no taxis." : "");
  }, example ? "No limit for this trial" : "");
}
get("#trip-chat-open").addEventListener("click", startTripChat);

function startKeralaChat() {
  launchPlanes();
  chat.hidden = false;
  reactRobot("wave");
  chatTurns.replaceChildren();
  chatAsk("How many days do you have in Kerala?", [[4,"4 days"],[7,"7 days"],[10,"10 days"]], days => {
    chatAsk("What would you most like to see?", [["mix","A bit of everything"],["coast","Beaches and backwaters"],["hills","Tea country and hills"]], focus => {
      chatAsk("How do you like to travel?", [["balanced","Balanced pace"],["relaxed","Easy pace and short walks"]], pace => {
        const query = "Kerala tour for " + days + " days";
        const overrides = pace === "relaxed" ? {pace,local:"short"} : {pace};
        chatMessage("I’ll choose bases for your time and preferences, then build a day-by-day itinerary.");
        get("#trip-prompt").value = query;
        runPrompt(query, "itinerary", {query, themes:{nature:"love"}, overrides, guided:true, focus});
      });
    });
  });
}
get("#kerala-chat-open").addEventListener("click", startKeralaChat);

const sharedTour = new URLSearchParams(location.search).get("tour");
const demoProfiles = {
  culture: {themes: {art: "love", history: "love", nature: "avoid"}, pace: "relaxed", local: "either"},
  outdoors: {themes: {nature: "love", food: "love", art: "block", history: "avoid"}, skipCities: "Paris", pace: "relaxed", local: "either"},
};
function runEuropeExample(name) {
  const params = new URLSearchParams(location.search);
  profile = {...demoProfiles[name], startDate: params.get("start") || undefined};
  const url = new URL(location.href);
  url.searchParams.delete("tour");
  url.searchParams.set("genome", name);
  history.replaceState(null, "", url);
  runPrompt("Europe tour for 8 days", "itinerary");
}
for (const button of document.querySelectorAll("[data-europe-profile]")) {
  button.addEventListener("click", () => runEuropeExample(button.dataset.europeProfile));
}
const sharedMode = new URLSearchParams(location.search);
const sharedProfile = sharedMode.get("genome");
const resume = get("#resume-trip");
resume.hidden = !latestSavedTrip();
resume.addEventListener("click", () => {
  const record = latestSavedTrip();
  if (record) resumeTrip(record);
});
get("#save-trip").addEventListener("click", () => persistTrip(trip));
function welcomeWithPip() {
  const welcome = get("#pip-welcome");
  const robot = chat.querySelector(".pink-robot").cloneNode(true);
  robot.dataset.reaction = "wave";
  welcome.querySelector(".pip-welcome-robot").replaceChildren(robot);
  const skip = welcome.querySelector("button");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let timer;
  function reveal() {
    clearTimeout(timer);
    if (welcome.dataset.departing) return;
    welcome.dataset.departing = "true";
    if (reduceMotion.matches) welcome.close();
    else setTimeout(() => welcome.close(), 430);
  }
  skip.onclick = reveal;
  welcome.oncancel = event => {
    event.preventDefault();
    reveal();
  };
  delete welcome.dataset.departing;
  welcome.showModal();
  timer = setTimeout(reveal, 3600);
}
function openChatAfterWelcome(useKeralaExample) {
  showStep("prompt");
  startTripChat(useKeralaExample);
  get("#pip-welcome").addEventListener("close", () => {
    chat.scrollIntoView({block: "nearest"});
  }, {once: true});
  welcomeWithPip();
}
get("#pip-replay").addEventListener("click", welcomeWithPip);
const savedPlan = savedTrip(sharedMode.get("saved"));
if (savedPlan) {
  resumeTrip(savedPlan);
} else if (sharedMode.get("demo") === "kerala-chat") {
  openChatAfterWelcome(true);
} else if (sharedProfile === "london-amsterdam") {
  profile = {themes:{nature:"love",food:"love",art:"avoid"}, skipCities:"Paris", pace:"relaxed", local:"short", intercity:"train",startDate:"2027-01-08"};
  runPrompt("London → Amsterdam for 10 days", "itinerary", {query:"London → Amsterdam for 10 days",themes:{},overrides:{},fullerDays:true});
} else if (Object.hasOwn(demoProfiles, sharedProfile)) runEuropeExample(sharedProfile);
else if (sharedTour && sharedTour.length <= 1000) {
  const intent = readTripIntent(sharedTour);
  const budget = sharedMode.get("budget");
  const currency = sharedMode.get("currency");
  if (/^\d+(?:\.\d{1,2})?$/.test(budget ?? "") && /^[A-Z]{3}$/.test(currency ?? "")) {
    intent.overrides.chatBudget = {amount:Number(budget), currency};
  }
  if (/^(?:full\s+)?kerala(?:\s+tour)?\s+for\s+\d+\s+days?$/i.test(intent.query)) intent.guided = true;
  runPrompt(sharedTour, "itinerary", intent);
}
else openChatAfterWelcome(false);
