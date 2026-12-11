const form = document.querySelector("#search");
const input = document.querySelector("#destination");
const submit = form.querySelector("button");
const statusLine = document.querySelector("#status");
const matches = document.querySelector("#matches");
const trip = document.querySelector("#trip");
const tourPanel = document.querySelector("#tour");
const days = document.querySelector("#days");
const dayPanel = document.querySelector("#day");
const dateForm = document.querySelector("#date-form");
const startDate = document.querySelector("#start-date");
const endDate = document.querySelector("#end-date");
const updateDates = dateForm.querySelector("button");
const scheduleNotes = document.querySelector("#schedule-notes");
const stayPanel = document.querySelector("#stays");
const findStays = document.querySelector("#find-stays");
const stayStatus = document.querySelector("#stay-status");
const stayResults = document.querySelector("#stay-results");
const bookingReview = document.querySelector("#booking-review");
const bookingForm = document.querySelector("#booking-form");
const bookingCheck = document.querySelector("#booking-check");
const bookingStatus = document.querySelector("#booking-status");
const offersList = document.querySelector("#booking-offers");
const transportPanel = document.querySelector("#transport");
const transportStatus = document.querySelector("#transport-status");
const transportOptions = document.querySelector("#transport-options");
let bookingProperty;
let bookingEnabled = false;
let bookingSequence = 0;
let transportRequest = 0;
const transportCache = new Map();
let activeTrip;
let latestPlan;

function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

const personalityForm = document.querySelector("#personality-form");
const paceControl = document.querySelector("#personality-pace");
const personalityStatus = document.querySelector("#personality-status");
const savePersonality = personalityForm.querySelector('[value="save"]');
const applyPersonality = personalityForm.querySelector('[value="trip"]');
const clearOverride = document.querySelector("#clear-override");
const preferenceLabels = {
  wheelchair: "Wheelchair access at venues",
  short_walks: "Walking legs up to 10 minutes",
  gluten_free: "Gluten-free",
  guest_house: "Guest house",
  camp_site: "Campsite",
};
const preferenceFields = {
  interests: "options", dislikes: "dislikeOptions",
  dietary: "dietOptions", accessibility: "accessibilityOptions",
  lodging: "lodgingOptions",
};

function labelChoice(value) {
  return preferenceLabels[value] || value[0].toUpperCase() + value.slice(1);
}

async function readPersonality() {
  try {
    const response = await fetch("/api/personality");
    const profile = await response.json();
    if (!response.ok) throw new Error(profile.error);
    paceControl.value = profile.pace;
    for (const [field, key] of Object.entries(preferenceFields)) {
      const group = document.querySelector("#personality-" + field);
      for (const label of group.querySelectorAll("label")) label.remove();
      for (const choice of profile[key]) {
        const checkbox = element("input", "");
        checkbox.type = "checkbox";
        checkbox.name = field;
        checkbox.value = choice;
        checkbox.checked = profile[field].includes(choice) ||
          (field === "interests" && choice === "beach" && profile.interests.includes("beaches"));
        const label = element("label", "");
        label.append(checkbox, document.createTextNode(labelChoice(choice)));
        group.append(label);
      }
    }
    savePersonality.disabled = false;
    applyPersonality.disabled = !activeTrip || activeTrip.reviewed;
  } catch (error) {
    personalityStatus.textContent = error.message;
  }
}

personalityForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const fields = new FormData(personalityForm);
  const proposed = { pace: paceControl.value };
  for (const field of Object.keys(preferenceFields)) proposed[field] = fields.getAll(field);
  if (event.submitter?.value === "trip") {
    if (activeTrip && !activeTrip.reviewed) await replanWith(proposed);
    return;
  }
  savePersonality.disabled = true;
  try {
    const response = await fetch("/api/personality", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(proposed),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error);
    personalityStatus.textContent = "Saved. These preferences apply the next time you plan or update a trip.";
  } catch (error) {
    personalityStatus.textContent = error.message;
  } finally {
    savePersonality.disabled = false;
  }
});
readPersonality();

async function replanWith(overrides) {
  const dates = startDate.value && endDate.value
    ? { start: startDate.value, end: endDate.value } : null;
  const previous = latestPlan;
  await loadTrip(activeTrip.destination, activeTrip.selected, false, dates, overrides);
  if (latestPlan !== previous) {
    personalityStatus.textContent = overrides
      ? "Applied to this trip. Saved defaults were not changed." : "This trip now uses your saved defaults.";
  }
}

clearOverride.addEventListener("click", async () => {
  if (!activeTrip) return;
  await replanWith(null);
  if (!activeTrip.overrides) await readPersonality();
});

function walkingSeconds(stops) {
  return stops.reduce((sum, stop) => sum + (stop.walkSeconds ?? 0), 0);
}

function duration(seconds) {
  return seconds > 0 && seconds < 60 ? "<1 min" : Math.round(seconds / 60) + " min";
}

function showDay(plan, index) {
  for (const [position, button] of [...days.children].entries()) {
    button.setAttribute("aria-pressed", String(position === index));
  }
  const stops = plan.days[index];
  showWalkingMap(stops);
  showTransport(stops, plan.accessibility || []);
  const heading = element("div", "", "day-heading");
  heading.append(element("h2", "Day " + (index + 1)));
  if (stops.length > 1) heading.append(element("p", duration(walkingSeconds(stops)) + " walking"));
  dayPanel.replaceChildren(heading);
  if (plan.dayNotes?.[index]) dayPanel.append(element("p", plan.dayNotes[index]));
  if (!stops.length) {
    dayPanel.append(element("p", "Open day. No eligible stops fit this day's schedule."));
    return;
  }
  const list = element("ol", "");
  for (const stop of stops) {
    const row = element("li", "");
    const link = element("a", stop.name);
    link.href = stop.source;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    const detail = element("div", "");
    detail.append(link, element("small", stop.category));
    if (plan.accessibility?.includes("wheelchair") && stop.wheelchair === "yes") {
      detail.append(element("small", "Wheelchair access mapped at this venue"));
    }
    if (plan.dietary?.length && stop.dietary?.length) {
      detail.append(element("small", "Mapped dietary options: " +
        plan.dietary.filter((need) => stop.dietary.includes(need)).map(labelChoice).join(", ")));
    }
    detail.append(element("small", stop.visitorInfo ||
      (stop.hours ? "Mapped hours (unverified): " + stop.hours : "Opening hours unavailable")));
    if (stop.officialNote) detail.append(element("small", stop.officialNote));
    if (stop.officialSource) {
      const source = element("a", "Official venue source");
      source.href = stop.officialSource;
      source.target = "_blank";
      source.rel = "noopener noreferrer";
      const note = element("small", "");
      note.append(source);
      detail.append(note);
    }
    const timing = element("div", "", "leg");
    if (stop.visitTime) timing.append(element("time", stop.visitTime));
    timing.append(element("span", stop.walkSeconds === null ? "Start" : duration(stop.walkSeconds) + " walk"));
    row.append(timing, detail);
    list.append(row);
  }
  dayPanel.append(list);
}

function showTrip(plan, compare = false) {
  document.querySelector("#title").textContent = plan.destination;
  document.querySelector("#details").textContent = [
    plan.days.length + " days", plan.pace + " pace", plan.interests.join(", ") || "general sightseeing",
    plan.dateLabel || "Dates unset",
  ].join(" · ");
  const total = plan.days.reduce((sum, stops) => sum + walkingSeconds(stops), 0);
  document.querySelector("#total").textContent = total ? "About " + duration(total) : "No routed legs";
  dateForm.hidden = false;
  startDate.value = plan.startDate || "";
  endDate.value = plan.endDate || "";
  scheduleNotes.replaceChildren();
  if (plan.overridden) scheduleNotes.append(element("p", "Using trip-only personality settings."));
  for (const [label, field] of [
    ["Avoids", "dislikes"], ["Dietary needs", "dietary"], ["Accessibility", "accessibility"],
  ]) {
    if (plan[field]?.length) {
      scheduleNotes.append(element("p", label + ": " + plan[field].map(labelChoice).join(", ")));
    }
  }
  if (plan.accessibility?.includes("wheelchair")) {
    scheduleNotes.append(element("p", "Venue access comes from OpenStreetMap. Walking routes are pedestrian estimates."));
  }
  if (compare && latestPlan?.destination === plan.destination) {
    const before = new Map(latestPlan.days.flat().map((stop) => [stop.source, stop.name]));
    const after = new Map(plan.days.flat().map((stop) => [stop.source, stop.name]));
    const added = [...after].filter(([source]) => !before.has(source)).map(([, name]) => name);
    const removed = [...before].filter(([source]) => !after.has(source)).map(([, name]) => name);
    scheduleNotes.append(element("p", "Compared with the previous itinerary: " +
      before.size + " → " + after.size + " stops; " +
      duration(latestPlan.days.reduce((sum, stops) => sum + walkingSeconds(stops), 0)) +
      " → " + duration(total) + " walking."));
    if (added.length) scheduleNotes.append(element("p", "Added: " + added.join(", ")));
    if (removed.length) scheduleNotes.append(element("p", "Removed: " + removed.join(", ")));
  }
  latestPlan = plan;
  if (plan.availabilityNote) scheduleNotes.append(element("p", plan.availabilityNote));
  if (plan.publicHolidays?.length) {
    scheduleNotes.append(element("p", "Public holidays checked: " + plan.publicHolidays.join(", ")));
  }
  if (plan.officialClosures?.length) {
    scheduleNotes.append(element("p", "Closures from official venue pages"));
    const closures = element("ul", "");
    for (const item of plan.officialClosures) {
      const row = element("li", "");
      const source = element("a", item.name);
      source.href = item.source;
      source.target = "_blank";
      source.rel = "noopener noreferrer";
      row.append(source, document.createTextNode(" · " + item.date + " · " + item.reason));
      closures.append(row);
    }
    scheduleNotes.append(closures);
  }
  if (plan.changes?.length) {
    scheduleNotes.append(element("p", "Changes from the reviewed itinerary"));
    const changes = element("ul", "");
    for (const item of plan.changes) {
      changes.append(element("li", item.name + ": Day " + item.fromDay + " → Day " + item.toDay + ". " + item.reason));
    }
    scheduleNotes.append(changes);
  }
  if (plan.unscheduled?.length) {
    scheduleNotes.append(element("p", "Stops left out of this schedule"));
    const unscheduled = element("ul", "");
    for (const item of plan.unscheduled) {
      const row = element("li", "");
      if (item.source) {
        const source = element("a", item.name);
        source.href = item.source;
        source.target = "_blank";
        source.rel = "noopener noreferrer";
        row.append(source);
      } else {
        row.append(document.createTextNode(item.name));
      }
      row.append(document.createTextNode(": " + item.reason));
      unscheduled.append(row);
    }
    scheduleNotes.append(unscheduled);
  }
  if (plan.additionalHeld) {
    scheduleNotes.append(element("p", plan.additionalHeld + " more checked places need review."));
  }
  scheduleNotes.hidden = !scheduleNotes.childElementCount;
  days.replaceChildren();
  for (const index of plan.days.keys()) {
    const button = element("button", plan.dayLabels?.[index] || "Day " + (index + 1));
    button.type = "button";
    button.addEventListener("click", () => showDay(plan, index));
    days.append(button);
  }
  trip.hidden = false;
  stayPanel.hidden = activeTrip.reviewed;
  stayResults.replaceChildren();
  stayStatus.textContent = "";
  bookingReview.hidden = true;
  bookingProperty = null;
  showDay(plan, 0);
}

function externalLink(href, text) {
  const link = element("a", text);
  link.href = href;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  return link;
}

function showTour(tour) {
  document.querySelector("#tour-title").textContent = tour.title;
  document.querySelector("#tour-summary").textContent =
    `${tour.days} days · ${tour.bases.length} bases · Transfer days included`;
  const bases = tour.bases.map((base) => {
    const day = base.firstDay === base.lastDay
      ? `Day ${base.firstDay}` : `Days ${base.firstDay}–${base.lastDay}`;
    const link = element("a", base.name);
    const prompt = `Plan a trip to ${base.name} for ${base.lastDay - base.firstDay + 1} days`;
    link.href = "?" + new URLSearchParams({ destination: prompt });
    const item = element("li");
    item.append(element("small", day), link);
    if (base.focus) item.append(element("p", base.focus));
    return item;
  });
  document.querySelector("#tour-bases").replaceChildren(...bases);
  const labels = { train: "Train", bus: "Bus", car: "Car" };
  const rows = tour.legs.map((leg) => {
    const row = element("tr");
    const heading = element("th", `${leg.from} → ${leg.to}`);
    heading.scope = "row";
    if (leg.source) heading.append(externalLink(leg.source, "Journey source"));
    row.append(heading);
    for (const mode of Object.values(leg.modes)) {
      const time = mode.minutes === null ? "—" : [
        Math.floor(mode.minutes / 60) ? `${Math.floor(mode.minutes / 60)} hr` : "",
        `${mode.minutes % 60} min`,
      ].filter(Boolean).join(" ");
      const cell = element("td");
      cell.append(element("strong", time), element("small", mode.note));
      row.append(cell);
    }
    const suggestion = element("td", labels[leg.recommendation] || "—", "tour-suggestion");
    if (leg.recommendation && Object.values(leg.modes).filter((mode) => mode.minutes !== null).length === 1) {
      suggestion.append(element("small", "Only timed option"));
    }
    row.append(suggestion);
    return row;
  });
  document.querySelector("#tour-legs").replaceChildren(...rows);
  const sources = document.querySelector("#tour-sources");
  sources.replaceChildren();
  if (tour.guide) sources.append(externalLink(tour.guide, "Kerala Tourism route guide"));
  if (tour.railAccess) sources.append(externalLink(tour.railAccess, "Munnar rail access"));
  tourPanel.hidden = false;
}

findStays.addEventListener("click", async () => {
  if (!activeTrip || activeTrip.reviewed) return;
  const requestedTrip = activeTrip;
  findStays.disabled = true;
  stayResults.replaceChildren();
  stayStatus.textContent = "Finding accommodations near your itinerary…";
  const params = new URLSearchParams({ destination: requestedTrip.destination });
  params.set("prompt", "1");
  if (requestedTrip.selected !== undefined) params.set("select", requestedTrip.selected);
  const anchors = latestPlan.days.filter((day) => day.length).map(([start]) => ({
    lat: start.latitude, lon: start.longitude,
  }));
  try {
    const response = await fetch("/api/stays?" + params, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ anchors, overrides: requestedTrip.overrides }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    if (activeTrip !== requestedTrip) return;
    if (!data.stays?.length) {
      stayStatus.textContent = "No mapped accommodations matched the selected types and access settings.";
      return;
    }
    stayStatus.textContent = data.distanceBasis + " · Straight-line distances" +
      (data.dietary.length ? " · Ask properties about " + data.dietary.map(labelChoice).join(", ") + " options." : "");
    for (const stay of data.stays) {
      const row = element("li", "");
      const detail = element("div", "");
      const metadata = [stay.type ? labelChoice(stay.type) : "Accommodation", stay.distanceKm + " km"];
      if (stay.wheelchair === "yes") metadata.push("Wheelchair access mapped");
      if (stay.address) metadata.push(stay.address);
      detail.append(element("strong", stay.name), element("small", metadata.join(" · ")));
      const links = element("div", "");
      links.append(externalLink(stay.source, "Map listing"));
      if (stay.website) links.append(externalLink(stay.website, "Listed website"));
      detail.append(links);
      const review = element("button", "Review rooms and payment");
      review.type = "button";
      review.addEventListener("click", () => showBookingReview(stay, data.supplierConnected));
      detail.append(review);
      row.append(detail);
      stayResults.append(row);
    }
  } catch (error) {
    if (activeTrip === requestedTrip) stayStatus.textContent = error.message;
  } finally {
    findStays.disabled = false;
  }
});

function formattedMoney(value) {
  return value ? new Intl.NumberFormat(undefined, {
    style: "currency", currency: value.currency,
  }).format(value.amount) : "Unavailable";
}

function bookingTerms(total, payment, cancellation) {
  document.querySelector("#booking-total").textContent = total;
  document.querySelector("#booking-payment").textContent = payment;
  document.querySelector("#booking-cancellation").textContent = cancellation;
}

function showBookingReview(stay, connected) {
  bookingSequence++;
  bookingProperty = stay;
  document.querySelector("#booking-property").textContent = stay.name;
  document.querySelector("#booking-checkin").value = latestPlan.startDate || "";
  document.querySelector("#booking-checkout").value = latestPlan.endDate || "";
  bookingReview.hidden = false;
  offersList.replaceChildren();
  bookingTerms("Awaiting a supplier quote", "Awaiting supplier terms", "Awaiting supplier terms");
  bookingEnabled = connected && stay.supplierMapped;
  bookingCheck.disabled = !bookingEnabled;
  bookingStatus.textContent = !connected
    ? "Booking.com partner access is not configured. Live room availability, prices, and payment terms are unavailable."
    : !stay.supplierMapped ? "This map listing has not been matched to a verified supplier property ID." : "";
  bookingReview.scrollIntoView({ block: "nearest" });
}

async function bookingRequest(offer) {
  if (!bookingEnabled || !bookingProperty) return;
  const requestId = ++bookingSequence;
  const selected = bookingProperty;
  const body = {
    source: selected.source,
    checkin: document.querySelector("#booking-checkin").value,
    checkout: document.querySelector("#booking-checkout").value,
    adults: document.querySelector("#booking-adults").valueAsNumber,
    country: document.querySelector("#booking-country").value.trim(),
  };
  if (offer) body.offer = offer;
  bookingCheck.disabled = true;
  offersList.replaceChildren();
  bookingTerms("Awaiting a supplier quote", "Awaiting supplier terms", "Awaiting supplier terms");
  bookingStatus.textContent = offer ? "Refreshing the selected offer for review…" : "Checking live rooms…";
  try {
    const response = await fetch("/api/booking-review", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    const data = await response.json();
    if (bookingProperty !== selected || requestId !== bookingSequence) return;
    if (!response.ok) throw new Error(data.error);
    if (data.review) {
      const review = data.review;
      bookingStatus.textContent = review.occupancyMismatch
        ? "The selected room does not fit the requested guests."
        : "Live supplier review for the selected room and dates.";
      bookingTerms(
        formattedMoney(review.total),
        review.payment.map((item) => item.timing.replaceAll("_", " ") + " · " + item.date + " · " + formattedMoney(item.price)).join("; ") || "Unavailable",
        review.cancellation.map((item) => item.from + " · " + formattedMoney(item.price) + " cancellation charge").join("; ") || "Unavailable",
      );
    } else {
      bookingStatus.textContent = data.offers.length ? "Room offers for the selected dates and guests." : "No room offers returned.";
      for (const [index, item] of data.offers.entries()) {
        const row = element("li", "");
        const button = element("button", "Review offer " + (index + 1) + " · " + formattedMoney(item.total));
        button.type = "button";
        button.addEventListener("click", () => {
          if (bookingForm.reportValidity()) bookingRequest(item.id);
        });
        row.append(button);
        offersList.append(row);
      }
    }
  } catch (error) {
    if (bookingProperty === selected && requestId === bookingSequence) bookingStatus.textContent = error.message;
  } finally {
    if (bookingProperty === selected && requestId === bookingSequence) bookingCheck.disabled = false;
  }
}

bookingForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (bookingProperty) bookingRequest();
});
bookingForm.addEventListener("change", () => {
  bookingSequence++;
  bookingCheck.disabled = !bookingEnabled;
  offersList.replaceChildren();
  bookingTerms("Awaiting a supplier quote", "Awaiting supplier terms", "Awaiting supplier terms");
  if (bookingEnabled) bookingStatus.textContent = "Check rooms for the updated stay details.";
});

async function showTransport(stops, accessibility) {
  const request = ++transportRequest;
  transportPanel.hidden = stops.length < 2;
  transportOptions.replaceChildren();
  if (transportPanel.hidden) return;
  transportStatus.textContent = "Comparing pedestrian and driving estimates…";
  const params = new URLSearchParams();
  for (const stop of stops) params.append("point", [stop.latitude, stop.longitude].join(","));
  const key = params.toString();
  try {
    let times = transportCache.get(key);
    if (!times) {
      const response = await fetch("/api/driving-times?" + key);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      times = data.times;
      if (transportCache.size >= 24) transportCache.delete(transportCache.keys().next().value);
      transportCache.set(key, times);
    }
    if (request !== transportRequest) return;
    transportStatus.textContent = "Driving excludes pickup, parking and traffic delays. Transit and step-free routes are not verified.";
    for (const [index, seconds] of times.entries()) {
      const walk = stops[index + 1].walkSeconds;
      const suggestion = accessibility.includes("wheelchair")
        ? "Check for an accessible transfer"
        : walk > seconds + 600 ? "Consider a car transfer" : "Walk";
      transportOptions.append(element("li", stops[index].name + " → " + stops[index + 1].name +
        " · Walk " + duration(walk) + " · Drive " + duration(seconds) + " · " + suggestion));
    }
  } catch {
    if (request === transportRequest) transportStatus.textContent = "Driving estimates are unavailable for this day.";
  }
}

async function loadTrip(destination, selected, reviewed = false, dates = null, overrides = null) {
  if (submit.disabled) return;
  submit.disabled = true;
  updateDates.disabled = true;
  applyPersonality.disabled = true;
  clearOverride.disabled = true;
  matches.hidden = true;
  tourPanel.hidden = true;
  if (!dates && !overrides) trip.hidden = true;
  statusLine.classList.remove("error");
  statusLine.textContent = "Planning your trip and checking routes…";
  const params = new URLSearchParams({ destination });
  if (!reviewed) params.set("prompt", "1");
  if (selected !== undefined) params.set("select", selected);
  if (dates) {
    params.set("start", dates.start);
    params.set("end", dates.end);
  }
  try {
    const options = overrides ? {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(overrides),
    } : {};
    const response = await fetch((reviewed ? "/api/reviewed-trip?" : "/api/trip?") + params, options);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    if (data.tour) {
      activeTrip = null;
      trip.hidden = true;
      statusLine.textContent = "";
      showTour(data.tour);
      history.replaceState(null, "", "?" + params);
    } else if (data.clarification) {
      statusLine.textContent = data.clarification;
      trip.hidden = true;
    } else if (data.matches) {
      statusLine.textContent = "Choose the destination you meant.";
      matches.replaceChildren();
      for (const match of data.matches) {
        const button = element("button", match.label);
        button.type = "button";
        button.addEventListener("click", () => loadTrip(destination, match.id, false, dates, overrides));
        matches.append(button);
      }
      matches.hidden = false;
    } else {
      statusLine.textContent = "";
      const compare = Boolean(overrides || activeTrip?.overrides);
      activeTrip = { destination, selected, reviewed, overrides };
      showTrip(data, compare);
      clearOverride.hidden = !overrides;
      if (reviewed) params.set("reviewed", "1");
      history.replaceState(null, "", "?" + params);
    }
  } catch (error) {
    statusLine.classList.add("error");
    statusLine.textContent = error.message;
  } finally {
    submit.disabled = false;
    updateDates.disabled = false;
    applyPersonality.disabled = !activeTrip || activeTrip.reviewed || savePersonality.disabled;
    clearOverride.disabled = false;
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  loadTrip(input.value.trim());
});
dateForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (activeTrip) loadTrip(activeTrip.destination, activeTrip.selected, activeTrip.reviewed, {
    start: startDate.value, end: endDate.value,
  }, activeTrip.overrides);
});
const params = new URLSearchParams(location.search);
const dates = params.has("start") && params.has("end")
  ? { start: params.get("start"), end: params.get("end") } : null;
if (params.get("reviewed") === "1") {
  input.value = params.get("destination") || "";
  loadTrip(input.value, undefined, true, dates);
} else if (params.has("destination")) {
  input.value = params.get("destination");
  loadTrip(input.value.trim(), params.get("select") ?? undefined, false, dates);
}
