const mapContainer = document.querySelector("#walking-map");
const mapStatus = document.querySelector("#map-status");
const routeRetry = document.querySelector("#route-retry");
const storedPaths = new Map();
let walkingMap;
let overlays;
let selection = 0;
let currentStops = [];

async function showWalkingMap(stops) {
  const request = ++selection;
  currentStops = stops;
  routeRetry.hidden = true;
  if (!stops.length || !window.L) {
    mapContainer.hidden = true;
    mapStatus.textContent = stops.length ? "The map library could not load." : "No stops to map for this day.";
    return;
  }

  mapContainer.hidden = false;
  if (!walkingMap) {
    walkingMap = L.map(mapContainer, { scrollWheelZoom: false });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(walkingMap);
    overlays = L.featureGroup().addTo(walkingMap);
  }
  overlays.clearLayers();
  walkingMap.invalidateSize({ pan: false });
  const points = stops.map((stop) => [stop.latitude, stop.longitude]);
  for (const [index, stop] of stops.entries()) {
    const popup = document.createElement("div");
    const name = document.createElement("strong");
    name.textContent = stop.name;
    popup.append(name, document.createTextNode(stop.visitTime || stop.category));
    L.marker(points[index], {
      alt: "Stop " + (index + 1) + ": " + stop.name,
      title: stop.name,
      icon: L.divIcon({ className: "visit-marker", html: String(index + 1), iconSize: [28, 28] }),
    }).bindPopup(popup).addTo(overlays);
  }
  walkingMap.fitBounds(overlays.getBounds(), { padding: [28, 28], maxZoom: 16, animate: false });
  if (stops.length === 1) {
    mapStatus.textContent = "One stop on this day.";
    return;
  }

  mapStatus.textContent = "Loading the walking paths…";
  const params = new URLSearchParams();
  for (const point of points) params.append("point", point.join(","));
  const key = params.toString();
  try {
    let paths = storedPaths.get(key);
    if (!paths) {
      const response = await fetch("/api/walking-shape?" + key);
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      paths = result.paths;
      if (storedPaths.size >= 24) storedPaths.delete(storedPaths.keys().next().value);
      storedPaths.set(key, paths);
    }
    if (request !== selection) return;
    for (const path of paths) {
      L.polyline(path, { color: "#123f34", weight: 9, interactive: false }).addTo(overlays);
      L.polyline(path, { color: "#83f0bc", weight: 5, interactive: false }).addTo(overlays);
    }
    walkingMap.fitBounds(overlays.getBounds(), { padding: [28, 28], maxZoom: 16, animate: false });
    mapStatus.textContent = paths.length + (paths.length === 1 ? " routed walking leg." : " routed walking legs.");
  } catch (error) {
    if (request !== selection) return;
    mapStatus.textContent = error.message;
    routeRetry.hidden = false;
  }
}

routeRetry.addEventListener("click", () => showWalkingMap(currentStops));
