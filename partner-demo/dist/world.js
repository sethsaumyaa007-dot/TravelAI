"use strict";

const parisGuide = "https://www.louvre.fr/en/visit/tickets-and-prices";
const amsterdamGuide = "https://www.iamsterdam.com/en/explore/neighbourhoods/centrum/things-to-do-in-the-museum-quarter";
const berlinGuide = "https://www.visitberlin.de/en/low-budget-sightseeing-berlin";
const europeCities = {
  Munnar: [
    ["Hillview Munnar restaurant", 10.0699495, 77.0611169, null, "https://www.tripadvisor.com/Restaurant_Review-g303881-d6665458-Reviews-Hotel_Hillview_Munnar_Restaurant-Munnar_Idukki_District_Kerala.html",
      {when:"Lunch, around 13:00", dish:"Ask for the local lunch menu, or try kadai vegetables", vegan:"Ask for kadai vegetables prepared without dairy or ghee"}],
    ["Blossom International Park", 10.0688, 77.0640, null, "https://idukki.nic.in/en/tourist-place/munnar/"],
    ["Pothamedu tea hills viewpoint", 10.0558, 77.0621, 0, "https://www.keralatourism.org/destination/pothamedu-idukki/207/"],
    ["Echo Point lakeside", 10.1235, 77.1644, null, "https://www.keralatourism.org/faq/kerala-photography-spots-viewpoints-in-hills-and-beaches"],
    ["CSI Christ Church exterior", 10.08094, 77.06158, 0, "https://commons.wikimedia.org/wiki/Category%3AMunnar_CSI_Church"],
    ["Mount Carmel Church exterior", 10.085, 77.062, 0, "https://www.imptmunnar.in/things-to-do/mount-carmel-church"],
    ["Munnar town walk", 10.0889, 77.0595, 0, "https://www.keralatourism.org/destination/munnar/202/"],
    ["Tea Museum", 10.0969, 77.0536, null, "https://www.keralatourism.org/munnar/tata-tea-museum.php"],
    ["Mattupetty Dam and lake viewpoint", 10.1061, 77.1238, 0, "https://www.keralatourism.org/destination/mattupetty-munnar/359/"],
  ],
  Varkala: [
    ["Darjeeling Cafe", 8.74024, 76.69972, null, "https://www.vogue.in/culture-and-living/content/best-restaurants-in-varkala-cafes-shacks-beach-town",
      {when:"Breakfast, around 09:30", dish:"Masala dosa, or banana-leaf fish if you go for a later meal", vegan:"Ask for masala dosa prepared without ghee and check the chutneys"}],
    ["Varkala Cliff viewpoint", 8.7373, 76.7020, 0, "https://www.keralatourism.org/destination/varkala-beach/328/"],
    ["Papanasam Beach", 8.7354, 76.7038, 0, "https://www.keralatourism.org/destination/varkala-beach/328/"],
    ["Kappil Beach", 8.7805, 76.6717, 0, "https://www.keralatourism.org/varkala/kappil-lake.php"],
    ["Kappil Lake viewpoint", 8.7781, 76.6788, 0, "https://www.keralatourism.org/varkala/kappil-lake.php"],
  ],
  Alappuzha: [
    ["Cafe Catamaran", 9.5008128, 76.3161761, null, "https://www.cafecatamaran.com/",
      {when:"Late lunch, around 14:00", dish:"Seafood chowder or a fresh juice", vegan:"Ask which vegetable dishes can be made without dairy"}],
    ["Alappuzha Beach promenade", 9.4920, 76.3176, 0, "https://www.keralatourism.org/destination/alappuzha-beach/60/"],
    ["Alappuzha Lighthouse", 9.4919, 76.3211, 11.8, "https://lighthouse.nic.in/eticket/assets/pdf/List_of_Lighthouses_with_Visitor_Timing.pdf#page=5"],
    ["Vijaya Beach Park", 9.4955, 76.3174, null, "https://www.keralatourism.org/destination/vijaya-beach-park-alappuzha/61/"],
    ["Punnamada Lake waterfront", 9.5145, 76.3723, 0, "https://www.keralatourism.org/destination/alappuzha-beach/60/"],
    ["Alappuzha canal-side walk", 9.4956, 76.3295, 0, "https://www.keralatourism.org/destination/alappuzha-beach/60/"],
  ],
  Kochi: [
    ["Velocity, Marine Drive", 9.9847, 76.27541, null, "https://azzirevents.com/club/kochi/velocity-kochi",
      {nightlife:true, evening:"DJ nights and dancing"}],
    ["Kashi Art Café", 9.9664, 76.2426, null, "https://www.thebookingadvisor.com/eat/kashi-art-cafe",
      {when:"Breakfast or late morning, around 10:00", dish:"French toast with honey or chocolate cake", vegan:"Ask staff about the café’s vegan options"}],
    ["Chinese fishing nets viewpoint", 9.9685, 76.2427, 0, "https://www.keralatourism.org/faq/what-are-the-attractions-in-kochi"],
    ["St. Francis Church exterior", 9.9658, 76.2407, 0],
    ["Fort Kochi waterfront", 9.9666, 76.2394, 0],
    ["Jew Town spice shops and lanes", 9.9574, 76.2595, 0, "https://www.keralatourism.org/destination/jew-street-fort-kochi/215/"],
    ["Mattancherry Palace", 9.9576, 76.2591, 5, "https://shop.museumsofindia.org/node/320"],
    ["Santa Cruz Cathedral Basilica exterior", 9.9647, 76.2421, 0],
  ],
  Madrid: [
    ["Puerta del Sol", 40.4169, -3.7035, 0, "https://www.spain.info/en/destination/madrid/"],
    ["Plaza Mayor", 40.4154, -3.7074, 0],
    ["Royal Palace exterior", 40.4179, -3.7143, 0],
    ["Plaza de Oriente", 40.4182, -3.7123, 0],
    ["El Retiro Park", 40.415, -3.6844, 0],
    ["Paseo del Prado", 40.414, -3.6931, 0],
    ["Gran Vía", 40.4202, -3.7058, 0],
  ],
  Barcelona: [
    ["Plaça de Catalunya", 41.3870, 2.1700, 0, "https://www.spain.info/en/destination/barcelona/"],
    ["La Rambla", 41.3828, 2.1732, 0],
    ["Barcelona Cathedral exterior", 41.3839, 2.1762, 0],
    ["Plaça del Rei", 41.3833, 2.1774, 0],
    ["Arc de Triomf", 41.3911, 2.1809, 0],
    ["Parc de la Ciutadella", 41.3881, 2.1852, 0],
    ["Passeig de Gràcia", 41.3917, 2.1649, 0],
  ],
  Valencia: [
    ["Plaça de la Reina", 39.4751, -0.3758, 0, "https://www.spain.info/en/destination/valencia/"],
    ["Plaça de la Verge", 39.4766, -0.3754, 0],
    ["Central Market exterior", 39.4746, -0.3787, 0],
    ["Valencia Cathedral exterior", 39.4759, -0.3755, 0],
    ["Serranos Towers exterior", 39.4793, -0.3758, 0],
    ["Turia Garden", 39.4797, -0.3738, 0],
    ["City of Arts and Sciences exterior", 39.4542, -0.3507, 0],
  ],
  London: [
    ["fabric", 51.51958, -0.10248, null, "https://www.fabriclondon.com/", {nightlife:true}],
    ["Ministry of Sound", 51.4982, -0.0995, null, "https://ministryofsound.com/", {nightlife:true}],
    ["Southwark Cathedral exterior", 51.5061, -0.0896, 0, "https://cathedral.southwark.anglican.org/visiting/"],
    ["Borough Market", 51.5055, -0.0910, 0, "https://boroughmarket.org.uk/"],
    ["Hyde Park", 51.5073, -0.1657, 0, "https://www.royalparks.org.uk/visit/parks/hyde-park"],
    ["Regent’s Park", 51.5313, -0.1567, 0, "https://www.royalparks.org.uk/visit/parks/the-regents-park-marys-gardens"],
    ["Greenwich Park", 51.4767, 0.0004, 0, "https://www.royalparks.org.uk/visit/parks/greenwich-park"],
    ["Portobello Road Market", 51.5154, -0.2044, 0],
    ["National Gallery", 51.5089, -0.1283, null, "https://www.nationalgallery.org.uk/visiting"],
  ],
  Paris: [
    ["Tuileries Garden", 48.8635, 2.3279, 0, "https://www.louvre.fr/decouvrir/les-jardins"],
    ["Place de la Concorde", 48.8656, 2.3212, 0, "https://www.louvre.fr/decouvrir/les-jardins"],
    ["Musée d’Orsay art museum", 48.8600, 2.3266, null, "https://www.musee-orsay.fr/en/visit"],
    ["Musée de l’Orangerie art museum", 48.8638, 2.3227, null, "https://www.musee-orangerie.fr/en/visit-orangerie"],
    ["Louvre Museum", 48.8606, 2.3376, 32, parisGuide],
    ["Louvre Pyramid exterior", 48.861, 2.3358, 0, parisGuide],
    ["Pont des Arts", 48.8583, 2.3375, 0],
    ["Notre-Dame exterior", 48.853, 2.3499, 0],
    ["Place des Vosges", 48.8556, 2.3655, 0],
    ["Luxembourg Gardens", 48.8469, 2.3372, 0],
    ["Panthéon exterior", 48.8462, 2.346, 0],
  ],
  Amsterdam: [
    ["Museumplein", 52.3579, 4.8811, 0, amsterdamGuide],
    ["Rijksmuseum", 52.3600, 4.8852, 26.5, "https://www.rijksmuseum.nl/en/visit/practical-info/opening-hours-and-prices"],
    ["Vondelpark entrance", 52.3605, 4.8777, 0, amsterdamGuide],
    ["Rijksmuseum gardens", 52.3598, 4.8854, 0, "https://www.rijksmuseum.nl/en/visit"],
    ["Spiegelgracht canal", 52.3628, 4.887, 0, amsterdamGuide],
    ["Dam Square", 52.3731, 4.8922, 0],
    ["Nieuwe Kerk exterior", 52.3738, 4.8913, 0],
    ["Westerkerk exterior", 52.3746, 4.8838, 0],
    ["Prinsengracht canal", 52.375, 4.8835, 0],
    ["Amstel river at the Magere Brug", 52.3636, 4.9026, 0],
  ],
  Berlin: [
    ["Brandenburg Gate", 52.5163, 13.3777, 0, berlinGuide],
    ["Reichstag exterior", 52.5186, 13.3762, 0, berlinGuide],
    ["Memorial to the Murdered Jews of Europe", 52.5139, 13.3787, 0, berlinGuide],
    ["East Side Gallery", 52.5051, 13.4397, 0, berlinGuide],
    ["Oberbaum Bridge", 52.5018, 13.4459, 0],
    ["Lustgarten", 52.5193, 13.3997, 0, berlinGuide],
    ["Berlin Cathedral exterior", 52.5191, 13.4011, 0],
    ["Bebelplatz", 52.5165, 13.393, 0],
    ["Gendarmenmarkt", 52.5138, 13.3927, 0],
  ],
};

let regionIndex;
function findRegion(name) {
  regionIndex ??= readTravelJson("./regions.json").catch(error => {
    regionIndex = null;
    throw error;
  });
  const key = name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  return regionIndex.then(index => index[key] ?? []);
}

const travelThemes = {
  nightlife: /night\s*clubs?|\bclubs?\b|clubbin(?:g)?|night\s*life|part(?:y|ies|ying)|\braves?\b|dj sets?|dance floors?/i,
  art: /museum|louvre|gallery|arts and sciences|museu|museo/i,
  history: /architectur|palace|cathedral|notre.dame|panthéon|memorial|tower|kerk|reichstag|arc de triomf/i,
  nature: /garden|park|parc|river|canal|waterfront|beach|viewpoint|lake|tea hills|backwaters/i,
  food: /market|mercat|mercado|\bfood\b|\bfoodie\b|café|cafe|restaurant|street eats|dining|cuisine|seafood|spice shops/i,
};

function matchesTheme(stop, theme) {
  if (theme === "nightlife") return Boolean(stop[5]?.nightlife);
  return travelThemes[theme]?.test(stop[0]) ?? false;
}

function genomeThemes(settings, level) {
  return Object.entries(settings.themes ?? { [settings.love]: "love", [settings.avoid]: "block" })
    .filter(([, value]) => value === level).map(([theme]) => theme);
}

function stopMatches(stop, settings, level) {
  return genomeThemes(settings, level).filter(theme => matchesTheme(stop, theme)).length;
}

function allowedWorldStop(stop, settings) {
  if (stop[5]?.nightlife && !genomeThemes(settings, "love").includes("nightlife")) return false;
  if (stop[5]?.when && !genomeThemes(settings, "love").includes("food")) return false;
  return !stopMatches(stop, settings, "block") &&
    (settings.cap === null || (stop[3] !== null && stop[3] <= settings.cap));
}

function skippedCity(city, settings) {
  return (settings.skipCities ?? "").split(",").some(name =>
    name.trim().toLowerCase() === city.toLowerCase());
}

function cityPreference(city, settings) {
  const stops = settings.research?.get(city[0]) ?? europeCities[city[0]] ?? [];
  const eligible = stops.filter(stop => allowedWorldStop(stop, settings));
  return eligible.reduce((score, stop) => score + 1.5 * stopMatches(stop, settings, "love")
    - stopMatches(stop, settings, "avoid"), 0);
}

function pickRegionCities(cities, days, settings, cap) {
  const short = settings.local === "short";
  const nightsPerBase = settings.pace === "packed" ? 2 : settings.pace === "relaxed" ? 4 : 3;
  const count = Math.max(1, Math.min(8, Math.floor(days / (nightsPerBase + Number(short) + Number(cap === 0)))));
  const candidates = cities.filter(city => !skippedCity(city[0], settings));
  if (!candidates.length) return [];
  if (genomeThemes(settings, "love").length || genomeThemes(settings, "avoid").length) candidates.sort((a, b) => cityPreference(b, {...settings, cap}) - cityPreference(a, {...settings, cap}));
  const [start, ...remaining] = candidates;
  const selected = [start];
  const distanceWeight = short ? 0.0035 : cap !== null ? 0.0025 : 0.0011;
  while (selected.length < count && remaining.length) {
    const previous = selected.at(-1);
    const score = city => 2 * cityPreference(city, {...settings, cap}) + Math.log(Math.max(1, city[3])) - distanceWeight * stopDistance(previous, city);
    remaining.sort((a, b) => score(b) - score(a));
    selected.push(remaining.shift());
  }
  return selected.map(city => city[0]);
}

async function readTravelJson(url, timeout = 18000) {
  const response = await fetch(url, {signal: AbortSignal.timeout(timeout)});
  if (!response.ok) throw new Error("Destination data is temporarily unavailable.");
  return response.json();
}

async function findCityCoordinates(name) {
  const geo = new URL("https://geocoding-api.open-meteo.com/v1/search");
  geo.search = new URLSearchParams({name, count: 5, language: "en"});
  const city = (await readTravelJson(geo)).results?.find(result => result.feature_code?.startsWith("PPL"));
  if (!city) throw new Error(`No city matched “${name}”. Try a nearby city or town.`);
  return city;
}

const nightlifeLookups = new Map();
async function wikipediaNightlife(name, center) {
  const url = new URL("https://en.wikipedia.org/w/api.php");
  url.search = new URLSearchParams({
    action:"query", generator:"search", gsrsearch:`nightclub nearcoord:10km,${center[1]},${center[2]}`,
    gsrlimit:35, prop:"coordinates|extracts", exintro:1, explaintext:1, format:"json", origin:"*",
  });
  const result = await readTravelJson(url, 6500);
  return Object.values(result.query?.pages ?? {}).flatMap(page => {
    const point = page.coordinates?.[0];
    if (!point || !Number.isFinite(point.lat) || !Number.isFinite(point.lon)) return [];
    const intro = page.extract?.slice(0, 320) ?? "";
    if (!/\bis (?:an? |the )?[^.!?]{0,65}\b(?:night\s*club|discotheque)\b/i.test(intro) ||
        /\b(?:former|permanently closed|defunct)\b/i.test(intro)) return [];
    const stop = [page.title, point.lat, point.lon, null, `https://en.wikipedia.org/?curid=${page.pageid}`,
      {nightlife:true, evening:`Nightclub near ${name} · Check local listings`}];
    return stopDistance(stop, center) <= 10 ? [stop] : [];
  });
}

async function discoverNightlife(name, coordinates) {
  const city = coordinates ?? await findCityCoordinates(name);
  const {latitude, longitude} = city;
  const key = latitude.toFixed(3) + "," + longitude.toFixed(3);
  if (!nightlifeLookups.has(key)) {
    const url = new URL("https://overpass.kumi.systems/api/interpreter");
    url.searchParams.set("data", `[out:json][timeout:12];nwr(around:10000,${latitude},${longitude})["amenity"="nightclub"]["name"];out center 35;`);
    const mapped = readTravelJson(url, 5500).then(result => {
      const venues = result.elements.flatMap(item => {
        const name = item.tags?.name?.trim();
        const lat = item.lat ?? item.center?.lat;
        const lon = item.lon ?? item.center?.lon;
        if (!name || !Number.isFinite(lat) || !Number.isFinite(lon)) return [];
        return [[name, lat, lon, null, `https://www.openstreetmap.org/${item.type}/${item.id}`,
          {nightlife:true, evening:"Nightclub · Check local listings"}]];
      });
      return venues;
    });
    const center = ["", latitude, longitude];
    nightlifeLookups.set(key, Promise.allSettled([mapped, wikipediaNightlife(name, center)]).then(([map, wiki]) => {
      const venues = mergeNightlife(map.value ?? [], wiki.value ?? []);
      if (!venues.length && map.status === "rejected") throw map.reason;
      return venues.sort((a, b) => stopDistance(a, center) - stopDistance(b, center)).slice(0, 8);
    }).catch(error => {
      nightlifeLookups.delete(key);
      throw error;
    }));
  }
  return nightlifeLookups.get(key);
}

function mergeNightlife(stops, venues) {
  const merged = [...stops];
  for (const venue of venues) {
    if (!merged.some(stop => stop[0].toLowerCase() === venue[0].toLowerCase() ||
      (stop[5]?.nightlife && stopDistance(stop, venue) < 0.035))) merged.push(venue);
  }
  return merged;
}

async function discoverStops(name, coordinates) {
  if (Object.hasOwn(europeCities, name)) return europeCities[name];
  const city = coordinates ?? await findCityCoordinates(name);
  const wiki = new URL("https://en.wikipedia.org/w/api.php");
  wiki.search = new URLSearchParams({
    action: "query", list: "geosearch", gscoord: `${city.latitude}|${city.longitude}`,
    gsradius: 10000, gslimit: 100, format: "json", origin: "*",
  });
  const entries = (await readTravelJson(wiki)).query?.geosearch ?? [];
  const exterior = /\b(?:square|plaza|bridge|promenade|boulevard)\b/i;
  const landmark = /\b(?:park|garden|museum|palace|castle|tower|cathedral|church|temple|mosque|monument|memorial|market|fort|gallery|beach|library)\b/i;
  const nightclub = /\bnight\s*club\b|\(club\)$/i;
  return entries.filter(entry => exterior.test(entry.title) || landmark.test(entry.title) || nightclub.test(entry.title))
    .filter(entry => !/^(?:list of|history of)\b|\bchristmas market\b/i.test(entry.title))
    .map(entry => [entry.title, entry.lat, entry.lon, null,
      `https://en.wikipedia.org/?curid=${entry.pageid}`, nightclub.test(entry.title) ? {nightlife:true} : undefined]);
}

function stopDistance(first, second) {
  const radians = Math.PI / 180;
  const latitude = (first[1] + second[1]) * radians / 2;
  return Math.hypot(first[1] - second[1], (first[2] - second[2]) * Math.cos(latitude)) * 111.2;
}

const venueHours = {
  "Alappuzha Lighthouse": {
    closedWeekdays: [1], closedHolidays: [],
    regular: "10:00–12:30 and 14:00–17:00",
    source: "https://lighthouse.nic.in/eticket/assets/pdf/List_of_Lighthouses_with_Visitor_Timing.pdf#page=5",
  },
  "Mattancherry Palace": {closedWeekdays:[5], closedHolidays:[], hours:{0:"10:00–17:00",1:"10:00–17:00",2:"10:00–17:00",3:"10:00–17:00",4:"10:00–17:00",6:"10:00–17:00"}, source:"https://shop.museumsofindia.org/node/320"},
  "Louvre Museum": {
    closedWeekdays: [2], closedHolidays: ["01-01", "05-01", "12-25"],
    hours: {0:"09:00–18:00",1:"09:00–18:00",3:"09:00–21:00",4:"09:00–18:00",5:"09:00–21:00",6:"09:00–18:00"},
    exceptions: {"2026-12-31":"09:00–17:00"},
    source: "https://www.louvre.fr/en/visit/hours-admission",
  },
  "Musée d’Orsay art museum": {
    closedWeekdays: [1], closedHolidays: ["05-01", "12-25"],
    hours: {0:"09:30–18:00",2:"09:30–18:00",3:"09:30–18:00",4:"09:30–21:45",5:"09:30–18:00",6:"09:30–18:00"},
    source: "https://www.musee-orsay.fr/en/visit",
  },
  "Musée de l’Orangerie art museum": {
    closedWeekdays: [2], closedHolidays: ["05-01", "12-25"],
    partialHolidays: {"07-14":"Afternoon opening only"},
    exceptions: {"2026-12-31":"09:00–17:00 (last admission 16:15)"},
    source: "https://www.musee-orangerie.fr/en/visit-orangerie",
  },
};

function tripDate(start, offset) {
  if (!start) return null;
  const date = new Date(start + "T00:00:00Z");
  if (!Number.isFinite(date.getTime())) return null;
  date.setUTCDate(date.getUTCDate() + offset);
  return date;
}

function openingOn(stop, date) {
  const rule = venueHours[stop[0]];
  if (!rule || !date) return null;
  const iso = date.toISOString().slice(0, 10);
  if (Object.hasOwn(rule.exceptions ?? {}, iso)) return rule.exceptions[iso];
  if (rule.closedWeekdays.includes(date.getUTCDay()) || rule.closedHolidays.includes(iso.slice(5))) return "Closed";
  return rule.partialHolidays?.[iso.slice(5)] ?? rule.hours?.[date.getUTCDay()] ?? rule.regular ?? "Open per published calendar";
}

const keralaStayPins = {
  Kochi: ["Fort Kochi sample hotel area", 9.9654, 76.2424],
  Munnar: ["Hotel Hillview Munnar (sample stay)", 10.0699495, 77.0611169, "https://www.keralatourism.org/hotels/hotel-hillview-munnar/2626"],
  Alappuzha: ["Alappuzha Beach sample hotel area", 9.4922, 76.3200],
  Varkala: ["North Cliff sample hotel area", 8.7382, 76.7030],
};

const keralaLocalBus = {
  Kochi: ["Kochi city bus serves Mattancherry and Anavathil. Confirm your boarding stop and date-specific departures.", "https://www.transit.land/explore/operators/o-t9y2-kochicitybus/routes/r-t9y2-mattancherrynilampathijamukal"],
  Munnar: ["Top Station buses serve Mattupetty and Echo Point. A published report puts the last bus from Top Station back to Munnar at about 14:00. The pickup time at intermediate stops and service on your dates are unverified, so this outing is optional until the depot confirms the return.", "https://thirdeyetraveller.com/top-station-munnar-guide-is-it-worth-it/"],
  Alappuzha: ["No dated local bus schedule was verified for the beach-to-backwaters connection.", "https://www.onlineksrtcswift.com/"],
  Varkala: ["KSRTC lists services at Varkala Beach. The station-to-cliff connection and dated departures still need checking.", "https://www.ksrtcedp.com/route/resultmap.php?placeid=167"],
};

const publicKeralaTransfers = {
  "Kochi → Munnar": {
    provider:"KSRTC bus", url:"https://www.rome2rio.com/Bus/Ernakulam-Station-India/Munnar",
    detail:"Direct KSRTC bus averages about 3 h 39 min from Ernakulam to Munnar Depot. Published example: 10:20–14:40. Departure for the selected date is unverified.",
    timetable:"https://www.rome2rio.com/Bus/Ernakulam-Station-India/Munnar",
  },
  "Munnar → Alappuzha": {minutes:335},
  "Alappuzha → Varkala": {minutes:114},
};

const railTimetables = {
  "Kochi → Munnar": {provider:"road route", url:"https://keralatravelgroup.com/how-to-reach-munnar",
    detail:"Road transfer: typically 4–4½ hours from Kochi city. Allow more from Fort Kochi.", timetable:"https://keralatravelgroup.com/how-to-reach-munnar"},
  "Munnar → Alappuzha": {provider:"KSRTC bus", url:"https://www.rome2rio.com/Bus/Munnar/Alappuzha",
    detail:"Published examples: 11:40–17:15 or 20:00–23:50 on direct KSRTC buses. Departure for the selected date is unverified.", timetable:"https://www.rome2rio.com/Bus/Munnar/Alappuzha"},
  "Alappuzha → Varkala": {provider:"Indian Railways", url:"https://enquiry.indianrail.gov.in/mntes/",
    detail:"Published train examples: Jan Shatabdi 12075, 18:35–20:13; Maveli Express 16603, 02:58–04:52. Confirm the service for your date.", timetable:"https://www.ixigo.com/by-train-rail/alappuzha-to-varkala-by-train"},
  "Valencia → Madrid": {provider:"Renfe", url:"https://www.renfe.com/es/en", detail:"Direct train about 2 hours before station transfers. Confirm departure for your date.", timetable:"https://www.rome2rio.com/Train/Valencia-Joaquin-Sorolla/Madrid-Chamart%C3%ADn"},
  "Barcelona → Valencia": {provider:"Renfe", url:"https://www.renfe.com/es/en"},
  "Valencia → Barcelona": {provider:"Renfe", url:"https://www.renfe.com/es/en"},
  "Madrid → Barcelona": {
    provider:"Renfe", url:"https://www.renfe.com/es/en",
    detail:"High-speed train from 2 h 30 min, before station transfers.",
    timetable:"https://www.spain.info/en/route/explore-spain-on-high-speed-trains/",
  },
  "Madrid → Valencia": {
    provider:"Renfe", url:"https://www.renfe.com/es/en",
    detail:"High-speed train from 1 h 50 min, before station transfers.",
    timetable:"https://www.spain.info/en/route/explore-spain-on-high-speed-trains/",
  },
  "Kochi → Alappuzha": {
    provider: "Indian Railways NTES", url: "https://enquiry.indianrail.gov.in/mntes/",
    detail: "Ernakulam Junction (ERS) → Alappuzha (ALLP). Published example: Alleppey Express 22639, 08:45–10:40 (1 h 55 min). Allow extra time to reach the station. Confirm running status for your date.",
    timetable: "https://railtribe.in/trains/ernakulam-junction-to-alappuzha",
    reserveDay: false,
  },
  "Paris → Berlin": {provider:"SNCF Connect", url:"https://www.sncf-connect.com/en-ch/train/timetables/paris/berlin", reserveDay:true},
  "London → Amsterdam": {provider:"Eurostar", url:"https://www.eurostar.com/uk-en/train/london-to-amsterdam", reserveDay:true},
};

const routedDayCache = new Map();
async function dayRouteMatrix(stops, local) {
  const modes = ["short","walk","transit-only"].includes(local) ? ["pedestrian"] : ["pedestrian","auto"];
  const points = stops.map(stop => ({lat:stop[1], lon:stop[2]}));
  const matrices = await Promise.all(modes.map(async mode => {
    if (points.length < 2) return null;
    const url = new URL("https://valhalla1.openstreetmap.de/sources_to_targets");
    url.searchParams.set("json", JSON.stringify({costing:mode,sources:points,targets:points}));
    if (!routedDayCache.has(url.href)) {
      routedDayCache.set(url.href, readTravelJson(url.href).catch(() => {
        routedDayCache.delete(url.href);
        return null;
      }));
    }
    return (await routedDayCache.get(url.href))?.sources_to_targets ?? null;
  }));
  const lookup = (from, to) => {
    if (from[1] === to[1] && from[2] === to[2]) return {minutes:0, mode:"walk"};
    const row = stops.indexOf(from);
    const col = stops.indexOf(to);
    for (const [index, matrix] of matrices.entries()) {
      const seconds = matrix?.[row]?.[col]?.time;
      const minutes = Math.ceil(seconds / 60);
      const max = modes[index] === "auto" ? 55 : local === "short" ? 20 : 35;
      if (Number.isFinite(seconds) && seconds > 0 && minutes <= max) {
        return {minutes: Math.max(1, minutes), mode: modes[index] === "auto" ? "drive" : "walk"};
      }
    }
    return null;
  };
  return {lookup, verified: matrices.some(Boolean)};
}

function scheduleWorldDays(stops, count, settings) {
  const remaining = stops.filter(stop => allowedWorldStop(stop, settings));
  const score = stop => 2 * stopMatches(stop, settings, "love") - stopMatches(stop, settings, "avoid") + Number(Boolean(stop[5]?.eventDate));
  remaining.sort((a, b) => score(b) - score(a));
  const paceLimit = settings.fullerDays ? (settings.pace === "relaxed" ? 2 : 3) : ({relaxed: 1, balanced: 2, packed: 3}[settings.pace] ?? 2);
  const radius = {short: 0.35, walk: 1.4, either: 2.5, transit: 6}[settings.local] ?? 2.5;
  return Array.from({length: count}, (_, day) => {
    const selected = [];
    let fees = 0;
    let routedMinutes = 0;
    const transferDay = settings.transfer && day === 0;
    const reachable = settings.anchor && settings.routes
      ? remaining.filter(stop => settings.routes.lookup(settings.anchor, stop)).length
      : remaining.length;
    const dailyTarget = settings.fullerDays ? Math.min(paceLimit, Math.max(1, Math.ceil(reachable / (count - day)))) : paceLimit;
    const date = tripDate(settings.startDate, day);
    const dateKey = date?.toISOString().slice(0, 10);
    const event = remaining.find(stop => stop[5]?.eventDate && stop[5].eventDate === dateKey &&
      !transferDay && (!settings.anchor || !settings.routes || settings.routes.lookup(settings.anchor, stop)));
    if (event) fees += event[3] ?? 0;
    const limit = transferDay ? Number(!settings.reserveTransferDay) : dailyTarget;
    const available = 7 * 60 - 60 - (transferDay ? settings.transferMinutes ?? 0 : 0);
    while (remaining.length && selected.length < limit) {
      if (selected.at(-1)?.[5]?.nightlife) break;
      const previous = selected.at(-1) ?? settings.anchor;
      const next = remaining.findIndex(stop =>
        !stop[5]?.eventDate && (!event || (!stop[5]?.nightlife &&
          (settings.routes ? Boolean(settings.routes.lookup(stop, event)) : stopDistance(stop, event) <= radius))) &&
        openingOn(stop, date) !== "Closed" &&
        (!stop[5]?.when || !selected.some(visit => visit[5]?.when)) &&
        (!(settings.transfer && day === 0 && settings.outdoorArrival) || stop[3] === 0) &&
        (!settings.routes || (selected.length + 1) * 50 + routedMinutes +
          (previous ? settings.routes.lookup(previous, stop)?.minutes ?? Infinity : 0) <= available) &&
        (!previous || settings.routes || stopDistance(previous, stop) <= radius) &&
        (settings.cap === null || fees + stop[3] <= settings.cap));
      if (next < 0) break;
      const [stop] = remaining.splice(next, 1);
      if (settings.routes && previous) routedMinutes += settings.routes.lookup(previous, stop).minutes;
      selected.push(stop);
      fees += stop[3] ?? 0;
    }
    if (event) selected.push(...remaining.splice(remaining.indexOf(event), 1));
    return selected;
  });
}
// Each listing is a dated price snapshot from the linked organizer or ticket seller.
const sourcedNightEvents = {
  Kochi: [
    ["Stephen Devassy Live · Cochin Carnival", 9.96520, 76.24049, 0,
      "https://cochincarnival.org/programs?event=stephen-devassy",
      {nightlife:true, eventDate:"2026-12-31", evening:"9:00 pm · Parade Ground · Free public concert", currency:"INR",
        priceSource:"https://kochi2go.in/blog/cochin-carnival-2026-fort-kochi-guide"}],
    ["Mango Beats NYE", 9.94389, 76.31639, 599,
      "https://in.bookmyshow.com/events/mango-new-year-s-party/ett3oa20p4",
      {nightlife:true, eventDate:"2026-12-31", evening:"8:30 pm · Forum Skydeck", currency:"INR"}],
  ],
};
