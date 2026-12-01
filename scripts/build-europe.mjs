import { readFileSync, writeFileSync } from "node:fs";

/** Contornos de Natural Earth 110m (dominio público). Los microestados que no vienen en esa escala se marcan con un punto. */
const CODE_TO_ID = {
  ISL: "islandia",
  NOR: "noruega",
  SWE: "suecia",
  FIN: "finlandia",
  DNK: "dinamarca",
  EST: "estonia",
  LVA: "letonia",
  LTU: "lituania",
  RUS: "rusia",
  BLR: "bielorrusia",
  UKR: "ucrania",
  MDA: "moldavia",
  POL: "polonia",
  DEU: "alemania",
  NLD: "paises-bajos",
  BEL: "belgica",
  LUX: "luxemburgo",
  FRA: "francia",
  CHE: "suiza",
  AUT: "austria",
  CZE: "chequia",
  SVK: "eslovaquia",
  HUN: "hungria",
  ROU: "rumania",
  BGR: "bulgaria",
  GRC: "grecia",
  ALB: "albania",
  MKD: "macedonia",
  KOS: "kosovo",
  SRB: "serbia",
  MNE: "montenegro",
  BIH: "bosnia",
  HRV: "croacia",
  SVN: "eslovenia",
  ITA: "italia",
  ESP: "espana",
  PRT: "portugal",
  IRL: "irlanda",
  GBR: "reino-unido",
  TUR: "turquia",
  GEO: "georgia",
  ARM: "armenia",
  KAZ: "kazajistan",
};

const DOTS = {
  "san-marino": [12.457, 43.942],
  vaticano: [12.453, 41.902],
  andorra: [1.522, 42.506],
  liechtenstein: [9.555, 47.166],
  monaco: [7.424, 43.738],
  malta: [14.449, 35.899],
};

const BOX = { minLon: -26, maxLon: 70, minLat: 34.2, maxLat: 72 };
const VIEW = { w: 440, h: 300 };
const FRAME = { x: 8, y: 8, w: 424, h: 284 };

const geo = JSON.parse(readFileSync(new URL("../data/ne_110m_admin_0_countries.geojson", import.meta.url), "utf8"));

function polygonsOf(geometry) {
  if (geometry.type === "Polygon") return [geometry.coordinates];
  if (geometry.type === "MultiPolygon") return geometry.coordinates;
  return [];
}

function openRing(ring) {
  if (ring.length < 2) return ring;
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (first[0] === last[0] && first[1] === last[1]) return ring.slice(0, -1);
  return ring.slice();
}

function clipEdge(points, inside, cross) {
  if (!points.length) return [];
  const output = [];
  for (let index = 0; index < points.length; index += 1) {
    const current = points[index];
    const previous = points[(index + points.length - 1) % points.length];
    const currentIn = inside(current);
    const previousIn = inside(previous);
    if (currentIn) {
      if (!previousIn) output.push(cross(previous, current));
      output.push(current);
    } else if (previousIn) {
      output.push(cross(previous, current));
    }
  }
  return output;
}

function clipRing(ring) {
  let points = openRing(ring);
  points = clipEdge(points, (point) => point[0] >= BOX.minLon, (a, b) => {
    const t = (BOX.minLon - a[0]) / (b[0] - a[0] || 1);
    return [BOX.minLon, a[1] + (b[1] - a[1]) * t];
  });
  points = clipEdge(points, (point) => point[0] <= BOX.maxLon, (a, b) => {
    const t = (BOX.maxLon - a[0]) / (b[0] - a[0] || 1);
    return [BOX.maxLon, a[1] + (b[1] - a[1]) * t];
  });
  points = clipEdge(points, (point) => point[1] >= BOX.minLat, (a, b) => {
    const t = (BOX.minLat - a[1]) / (b[1] - a[1] || 1);
    return [a[0] + (b[0] - a[0]) * t, BOX.minLat];
  });
  points = clipEdge(points, (point) => point[1] <= BOX.maxLat, (a, b) => {
    const t = (BOX.maxLat - a[1]) / (b[1] - a[1] || 1);
    return [a[0] + (b[0] - a[0]) * t, BOX.maxLat];
  });
  if (points.length < 3) return null;
  points.push(points[0]);
  return points;
}

function bboxOf(points) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [x, y] of points) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  return [minX, minY, maxX, maxY];
}

function scaler(bbox, rect, pad) {
  const [minX, minY, maxX, maxY] = bbox;
  const bw = Math.max(0.0001, maxX - minX);
  const bh = Math.max(0.0001, maxY - minY);
  const innerW = rect.w - pad * 2;
  const innerH = rect.h - pad * 2;
  const scale = Math.min(innerW / bw, innerH / bh);
  const ox = rect.x + pad + (innerW - bw * scale) / 2;
  const oy = rect.y + pad + (innerH - bh * scale) / 2;
  return (lon, lat) => [ox + (lon - minX) * scale, oy + (maxY - lat) * scale];
}

function distToSeg(p, a, b) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = dx * dx + dy * dy;
  if (len === 0) return Math.hypot(p[0] - a[0], p[1] - a[1]);
  let t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

function simplify(points, epsilon) {
  if (points.length < 4) return points;
  let closed = false;
  let pts = points;
  const first = points[0];
  const last = points[points.length - 1];
  if (first[0] === last[0] && first[1] === last[1]) {
    closed = true;
    pts = points.slice(0, -1);
  }
  if (pts.length < 3) return points;
  const keep = new Array(pts.length).fill(false);
  keep[0] = true;
  keep[pts.length - 1] = true;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [start, end] = stack.pop();
    let max = 0;
    let index = -1;
    for (let i = start + 1; i < end; i += 1) {
      const distance = distToSeg(pts[i], pts[start], pts[end]);
      if (distance > max) {
        max = distance;
        index = i;
      }
    }
    if (index !== -1 && max > epsilon) {
      keep[index] = true;
      stack.push([start, index], [index, end]);
    }
  }
  const out = pts.filter((_, index) => keep[index]);
  if (closed) out.push(out[0]);
  return out;
}

function ringArea(points) {
  let sum = 0;
  for (let i = 0; i < points.length - 1; i += 1) {
    sum += points[i][0] * points[i + 1][1] - points[i + 1][0] * points[i][1];
  }
  return Math.abs(sum) / 2;
}

function pathFrom(rings, project) {
  const commands = [];
  for (const ring of rings) {
    const projected = ring.map(([lon, lat]) => project(lon, lat));
    const simple = simplify(projected, 0.9);
    if (simple.length < 4 || ringArea(simple) < 2) continue;
    const head = simple[0];
    let command = `M${head[0].toFixed(1)} ${head[1].toFixed(1)}`;
    for (let i = 1; i < simple.length; i += 1) command += `L${simple[i][0].toFixed(1)} ${simple[i][1].toFixed(1)}`;
    commands.push(`${command}Z`);
  }
  return commands.join("");
}

function dot(project, lon, lat) {
  const [x, y] = project(lon, lat);
  const r = 5;
  return {
    d: `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r} ${r} 0 1 0 ${(r * 2).toFixed(1)} 0a${r} ${r} 0 1 0 -${(r * 2).toFixed(1)} 0Z`,
    x,
    y,
  };
}

const grouped = new Map();
for (const feature of geo.features) {
  const id = CODE_TO_ID[feature.properties.ADM0_A3];
  if (!id) continue;
  const rings = [];
  for (const polygon of polygonsOf(feature.geometry)) {
    const clipped = clipRing(polygon[0]);
    if (clipped) rings.push(clipped);
  }
  if (!rings.length) continue;
  const bucket = grouped.get(id) ?? [];
  bucket.push(...rings);
  grouped.set(id, bucket);
}

const sample = [];
for (const rings of grouped.values()) {
  for (const ring of rings) sample.push(...ring);
}
for (const [lon, lat] of Object.values(DOTS)) sample.push([lon, lat]);
const project = scaler(bboxOf(sample), FRAME, 8);

const paths = {};
const centroids = {};
for (const [id, rings] of grouped) {
  const d = pathFrom(rings, project);
  if (!d) {
    console.error("Sin contorno:", id);
    process.exit(1);
  }
  paths[id] = d;
  let sx = 0;
  let sy = 0;
  let count = 0;
  for (const ring of rings) {
    for (const [lon, lat] of ring) {
      const [x, y] = project(lon, lat);
      sx += x;
      sy += y;
      count += 1;
    }
  }
  centroids[id] = { x: Number((sx / count).toFixed(1)), y: Number((sy / count).toFixed(1)) };
}

for (const [id, [lon, lat]] of Object.entries(DOTS)) {
  const mark = dot(project, lon, lat);
  paths[id] = mark.d;
  centroids[id] = { x: Number(mark.x.toFixed(1)), y: Number(mark.y.toFixed(1)) };
}

const expected = [...Object.values(CODE_TO_ID), ...Object.keys(DOTS)];
const missing = expected.filter((id) => !paths[id]);
if (missing.length) {
  console.error("Faltan contornos:", missing.join(", "));
  process.exit(1);
}

const pathLines = Object.keys(paths)
  .sort()
  .map((id) => `  ${JSON.stringify(id)}: ${JSON.stringify(paths[id])},`)
  .join("\n");
const centroidLines = Object.keys(centroids)
  .sort()
  .map((id) => `  ${JSON.stringify(id)}: { x: ${centroids[id].x}, y: ${centroids[id].y} },`)
  .join("\n");

const source = `// Contornos recortados a Europa a partir de Natural Earth 110m (dominio público).
export const EUROPE_VIEW = ${JSON.stringify(VIEW)} as const;

export const EUROPE_PATHS: Record<string, string> = {
${pathLines}
};

export const EUROPE_CENTROIDS: Record<string, { x: number; y: number }> = {
${centroidLines}
};
`;

writeFileSync(new URL("../shared/europePaths.ts", import.meta.url), source);
console.log(`shared/europePaths.ts ${Buffer.byteLength(source)} bytes, ${Object.keys(paths).length} países`);
