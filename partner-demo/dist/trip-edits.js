const tripSavePrefix = "travelai-trip-v1:";
const lastSavedTripKey = "travelai-last-saved-trip";

function savedTrip(id) {
  if (!/^[\da-f-]{36}$/i.test(id ?? "")) return null;
  try {
    const trip = JSON.parse(localStorage.getItem(tripSavePrefix + id));
    return trip?.plan && trip.intent && trip.days ? {...trip, id} : null;
  } catch {
    return null;
  }
}

function latestSavedTrip() {
  try {
    return savedTrip(localStorage.getItem(lastSavedTripKey));
  } catch {
    return null;
  }
}

function stopKey(stop) {
  return JSON.stringify(stop.slice(0, 3));
}

function activityCost(stops) {
  return stops.reduce((cost, stop) => ({
    total: cost.total + (stop[3] ?? 0),
    unknown: cost.unknown + Number(stop[3] == null),
  }), {total:0, unknown:0});
}

function swapOptions(stops, selected, candidates, used, settings, date) {
  const others = stops.filter(stop => stopKey(stop) !== stopKey(selected));
  return candidates.filter(stop => !used.has(stopKey(stop)) &&
    allowedWorldStop(stop, settings) && openingOn(stop, date) !== "Closed" &&
    (!stop[5]?.eventDate || stop[5].eventDate === date?.toISOString().slice(0, 10)) &&
    (settings.cap === null || activityCost([...others, stop]).total <= settings.cap));
}

function storeTrip(current) {
  const id = current.saved?.id ?? crypto.randomUUID();
  const {prompt, title, currency, bases, days, durations, region} = current;
  const plan = {custom:true, prompt, title, currency, bases, days, durations, region:region
    ? [region[0], region[1], region[2].filter(([city]) => bases.some(([base]) => base === city))] : undefined};
  const record = {id, plan, intent:current.intent, days:current.editDays, hotelPins:current.hotelPins};
  localStorage.setItem(tripSavePrefix + id, JSON.stringify(record));
  const url = new URL(location.href);
  url.searchParams.set("saved", id);
  history.replaceState(history.state, "", url);
  current.saved = record;
  try { localStorage.setItem(lastSavedTripKey, id); } catch { /* The refresh link already points to the saved trip. */ }
}

function makeStopEditor(stop, options, pinned, edit) {
  const row = Object.assign(make("div", ""), {className:"stop-edit-row"});
  const name = stop[0];
  const pin = Object.assign(make("button", pinned ? "Unpin" : "Pin"), {type:"button"});
  pin.setAttribute("aria-label", (pinned ? "Unpin " : "Pin ") + name);
  pin.setAttribute("aria-pressed", String(pinned));
  pin.addEventListener("click", () => edit("pin"));
  const remove = Object.assign(make("button", "Remove"), {type:"button", disabled:pinned});
  remove.setAttribute("aria-label", "Remove " + name);
  remove.addEventListener("click", () => edit("remove"));
  const choose = make("select", "");
  choose.setAttribute("aria-label", "Replacement for " + name);
  choose.append(Object.assign(make("option", options.length ? "Choose a replacement" : "No eligible swaps"), {value:""}));
  options.forEach((option, index) => choose.append(Object.assign(make("option", option[0]), {value:String(index)})));
  choose.disabled = pinned || !options.length;
  const swap = Object.assign(make("button", "Swap"), {type:"button", disabled:true});
  swap.setAttribute("aria-label", "Swap " + name);
  choose.addEventListener("change", () => { swap.disabled = choose.value === ""; });
  swap.addEventListener("click", () => edit("swap", options[Number(choose.value)]));
  const actions = Object.assign(make("div", ""), {className:"stop-edit-actions"});
  actions.append(pin, remove, choose, swap);
  row.append(make("strong", name), actions);
  return row;
}
