/* eslint-disable no-console */
// Builds src/data/subwayLines.json from a raw MTA GTFS static feed
// (https://rrgtfsfeeds.s3.amazonaws.com/gtfs_subway.zip). This is a one-time
// data-prep script, not part of the app build.
//
// Usage: node scripts/build-subway-data.js /path/to/unzipped/gtfs/dir
const fs = require('fs');
const path = require('path');

const GTFS_DIR = process.argv[2] || '/tmp/mta-gtfs';
const OUT_FILE = path.join(__dirname, '..', 'src', 'data', 'subwayLines.json');

// Ship the primary trunk routes; skip rush-hour-only express duplicates (6X, 7X, FX)
// since their parent routes (6, 7, F) already cover the same stations, and skip the
// Staten Island Railway / shuttles since they're single isolated segments.
const INCLUDED_ROUTES = ['1', '2', '3', '4', '5', '6', '7', 'A', 'C', 'E', 'B', 'D', 'F', 'M', 'G', 'J', 'Z', 'L', 'N', 'Q', 'R', 'W'];

function splitLine(line) {
  const out = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (inQuotes) {
      if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') { inQuotes = false; } else { cur += c; }
    } else if (c === '"') { inQuotes = true; } else if (c === ',') { out.push(cur); cur = ''; } else if (c === '\r') { /* skip */ } else { cur += c; }
  }
  out.push(cur);
  return out;
}

function readTable(name) {
  const text = fs.readFileSync(path.join(GTFS_DIR, name), 'utf8');
  const lines = text.split('\n');
  const header = splitLine(lines[0]);
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i] || !lines[i].trim()) continue;
    const fields = splitLine(lines[i]);
    const row = {};
    header.forEach((h, idx) => { row[h] = fields[idx]; });
    rows.push(row);
  }
  return rows;
}

console.log('Reading routes.txt / stops.txt / trips.txt ...');
const routes = readTable('routes.txt');
const stops = readTable('stops.txt');
const trips = readTable('trips.txt');

const routeById = new Map(routes.map((r) => [r.route_id, r]));
const stopById = new Map(stops.map((s) => [s.stop_id, s]));

// route_id -> best candidate trip_ids to consider (Weekday service only)
const candidateTripsByRoute = new Map();
trips.forEach((t) => {
  if (!INCLUDED_ROUTES.includes(t.route_id)) return;
  if (t.service_id !== 'Weekday') return;
  if (!candidateTripsByRoute.has(t.route_id)) candidateTripsByRoute.set(t.route_id, []);
  candidateTripsByRoute.get(t.route_id).push(t);
});

const neededTripIds = new Set();
candidateTripsByRoute.forEach((tripList) => tripList.forEach((t) => neededTripIds.add(t.trip_id)));

console.log(`Scanning stop_times.txt for ${neededTripIds.size} candidate trips ...`);
const stopTimesText = fs.readFileSync(path.join(GTFS_DIR, 'stop_times.txt'), 'utf8');
const stLines = stopTimesText.split('\n');
const stHeader = splitLine(stLines[0]);
const stIdx = {
  trip: stHeader.indexOf('trip_id'),
  stop: stHeader.indexOf('stop_id'),
  seq: stHeader.indexOf('stop_sequence'),
};

const tripStops = new Map(); // trip_id -> [{stop_id, seq}]
for (let i = 1; i < stLines.length; i++) {
  const line = stLines[i];
  if (!line || !line.trim()) continue;
  const fields = splitLine(line);
  const tripId = fields[stIdx.trip];
  if (!neededTripIds.has(tripId)) continue;
  if (!tripStops.has(tripId)) tripStops.set(tripId, []);
  tripStops.get(tripId).push({ stop_id: fields[stIdx.stop], seq: Number(fields[stIdx.seq]) });
}

// Pick, per route, the candidate trip with the most stops (the fullest end-to-end run).
const chosenTripByRoute = new Map();
candidateTripsByRoute.forEach((tripList, routeId) => {
  let best = null;
  let bestCount = -1;
  tripList.forEach((t) => {
    const stopsForTrip = tripStops.get(t.trip_id);
    const count = stopsForTrip ? stopsForTrip.length : 0;
    if (count > bestCount) { bestCount = count; best = t; }
  });
  if (best) chosenTripByRoute.set(routeId, best);
});

const neededShapeIds = new Set();
chosenTripByRoute.forEach((t) => neededShapeIds.add(t.shape_id));

console.log(`Scanning shapes.txt for ${neededShapeIds.size} shapes ...`);
const shapesText = fs.readFileSync(path.join(GTFS_DIR, 'shapes.txt'), 'utf8');
const shLines = shapesText.split('\n');
const shHeader = splitLine(shLines[0]);
const shIdx = {
  id: shHeader.indexOf('shape_id'),
  lat: shHeader.indexOf('shape_pt_lat'),
  lon: shHeader.indexOf('shape_pt_lon'),
  seq: shHeader.indexOf('shape_pt_sequence'),
};
const shapePoints = new Map(); // shape_id -> [{lat, lon, seq}]
for (let i = 1; i < shLines.length; i++) {
  const line = shLines[i];
  if (!line || !line.trim()) continue;
  const fields = splitLine(line);
  const shapeId = fields[shIdx.id];
  if (!neededShapeIds.has(shapeId)) continue;
  if (!shapePoints.has(shapeId)) shapePoints.set(shapeId, []);
  shapePoints.get(shapeId).push({
    lat: Number(fields[shIdx.lat]),
    lon: Number(fields[shIdx.lon]),
    seq: Number(fields[shIdx.seq]),
  });
}

console.log('Assembling raw output ...');
const raw = {};
chosenTripByRoute.forEach((trip, routeId) => {
  const routeMeta = routeById.get(routeId);
  const stopSeq = tripStops.get(trip.trip_id).slice().sort((a, b) => a.seq - b.seq);
  const stations = stopSeq.map(({ stop_id: stopId }) => {
    const s = stopById.get(stopId);
    return {
      id: stopId,
      name: s.stop_name,
      lat: Number(s.stop_lat),
      lon: Number(s.stop_lon),
    };
  });

  const shape = (shapePoints.get(trip.shape_id) || [])
    .slice()
    .sort((a, b) => a.seq - b.seq)
    .map((p) => ({ lat: p.lat, lon: p.lon }));

  raw[routeId] = {
    id: routeId,
    longName: routeMeta.route_long_name,
    color: `#${routeMeta.route_color}`,
    textColor: `#${routeMeta.route_text_color}`,
    stations,
    shape,
  };
});

// Project lat/lon -> flat SVG coordinates, once, across the union of every included
// route's shape points, so all lines share one consistent coordinate system (needed
// to draw the full network as grey context behind the highlighted selected line).
console.log('Projecting to SVG coordinates ...');
let latSum = 0;
let latCount = 0;
Object.values(raw).forEach((r) => r.shape.forEach((p) => { latSum += p.lat; latCount++; }));
const latMidRad = (latSum / latCount) * (Math.PI / 180);
const lonScale = Math.cos(latMidRad);

let minX = Infinity;
let maxX = -Infinity;
let minY = Infinity;
let maxY = -Infinity;
Object.values(raw).forEach((r) => r.shape.forEach((p) => {
  const x = p.lon * lonScale;
  const y = p.lat;
  if (x < minX) minX = x;
  if (x > maxX) maxX = x;
  if (y < minY) minY = y;
  if (y > maxY) maxY = y;
}));

const PAD = 30;
const VIEW_W = 1000;
const scale = (VIEW_W - 2 * PAD) / (maxX - minX);
const VIEW_H = (maxY - minY) * scale + 2 * PAD;

function project(lat, lon) {
  const x = PAD + (lon * lonScale - minX) * scale;
  const y = PAD + (maxY - lat) * scale;
  return [Math.round(x * 100) / 100, Math.round(y * 100) / 100];
}

// For each station, find the closest shape point *at or after* the previous station's
// match. Searching monotonically (rather than a global nearest-point search) keeps the
// mapping in travel order even where a line loops back near itself (e.g. terminal loops).
function nearestShapeIndices(stations, shape) {
  let searchStart = 0;
  return stations.map((s) => {
    let bestIdx = searchStart;
    let bestDist = Infinity;
    for (let i = searchStart; i < shape.length; i++) {
      const dx = shape[i][0] - s.x;
      const dy = shape[i][1] - s.y;
      const dist = dx * dx + dy * dy;
      if (dist < bestDist) { bestDist = dist; bestIdx = i; }
    }
    searchStart = bestIdx;
    return bestIdx;
  });
}

const output = { viewBox: { width: Math.round(VIEW_W), height: Math.round(VIEW_H) }, routes: {} };
Object.entries(raw).forEach(([routeId, r]) => {
  const stations = r.stations.map((s) => {
    const [x, y] = project(s.lat, s.lon);
    return {
      id: s.id, name: s.name, x, y,
    };
  });
  const shape = r.shape.map((p) => project(p.lat, p.lon));
  const shapeIndices = nearestShapeIndices(stations, shape);

  output.routes[routeId] = {
    id: r.id,
    longName: r.longName,
    color: r.color,
    textColor: r.textColor,
    stations: stations.map((s, i) => ({ ...s, shapeIndex: shapeIndices[i] })),
    shape,
  };
});

fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
fs.writeFileSync(OUT_FILE, JSON.stringify(output));
console.log(`Wrote ${OUT_FILE}`);
Object.values(output.routes).forEach((r) => console.log(`  ${r.id}: ${r.stations.length} stations, ${r.shape.length} shape pts`));
