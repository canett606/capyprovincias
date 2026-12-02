import { useId } from "react";
import { EUROPE_CENTROIDS, EUROPE_PATHS } from "../../shared/europePaths";
import { COUNTRIES, REGION_COLOR, getCountry } from "../../shared/europe";

const QUIZ_FILL = "#e7f7f1";
const DOTS = new Set(["san-marino", "vaticano", "andorra", "liechtenstein", "monaco", "malta", "luxemburgo"]);
/** Recorte del mar vacío para que los países ocupen más mapa. */
const FRAME = { x: 8, y: 62, w: 424, h: 176 };

function ringPoints(d: string): { x: number; y: number }[] {
  const points: { x: number; y: number }[] = [];
  const pattern = /[ML]\s*(-?\d+\.?\d*)\s+(-?\d+\.?\d*)/g;
  let match = pattern.exec(d);
  while (match) {
    points.push({ x: Number(match[1]), y: Number(match[2]) });
    match = pattern.exec(d);
  }
  return points;
}

function areaCentroid(points: { x: number; y: number }[]): { x: number; y: number } {
  let twice = 0;
  let cx = 0;
  let cy = 0;
  for (let index = 0; index < points.length - 1; index += 1) {
    const current = points[index];
    const next = points[index + 1];
    const cross = current.x * next.y - next.x * current.y;
    twice += cross;
    cx += (current.x + next.x) * cross;
    cy += (current.y + next.y) * cross;
  }
  if (Math.abs(twice) < 1e-4) {
    const count = points.length || 1;
    return {
      x: points.reduce((sum, point) => sum + point.x, 0) / count,
      y: points.reduce((sum, point) => sum + point.y, 0) / count,
    };
  }
  return { x: cx / (3 * twice), y: cy / (3 * twice) };
}

function markFit(id: string): { r: number; font: number } {
  if (DOTS.has(id)) return { r: 4.6, font: 5 };
  const points = ringPoints(EUROPE_PATHS[id] ?? "");
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  const room = Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  const r = Math.max(2.2, Math.min(3.4, room * 0.36));
  return { r, font: r * 1.2 };
}

export function countryAnchor(id: string): { x: number; y: number } {
  const stored = EUROPE_CENTROIDS[id];
  if (!stored || DOTS.has(id)) return stored;
  const points = ringPoints(EUROPE_PATHS[id] ?? "");
  if (points.length < 4) return stored;
  const first = points[0];
  const last = points[points.length - 1];
  if (first.x !== last.x || first.y !== last.y) points.push(first);
  return areaCentroid(points);
}

export function EuropeMap({
  activeId,
  tone,
  label,
  size = "focus",
  onPick,
}: {
  activeId?: string;
  tone: "quiz" | "atlas";
  label: string;
  size?: "focus" | "inline" | "board";
  onPick?: (id: string) => void;
}) {
  const uid = useId().replace(/:/g, "");
  const ids = Object.keys(EUROPE_PATHS);
  const ordered = [...ids.filter((id) => id !== activeId), ...(activeId ? [activeId] : [])];
  const numbered = COUNTRIES.filter((country) => country.mark);
  return (
    <div className={size === "focus" ? "europe-stage focus" : size === "board" ? "europe-stage board" : "europe-stage"}>
      <svg className="europe" viewBox={`${FRAME.x} ${FRAME.y} ${FRAME.w} ${FRAME.h}`} role={onPick ? "group" : "img"} aria-label={label}>
        <defs>
          <linearGradient id={`${uid}-sea`} x1="0" y1="0" x2="0.15" y2="1">
            <stop offset="0%" stopColor="#d9f6fc" />
            <stop offset="46%" stopColor="#8ed3e6" />
            <stop offset="100%" stopColor="#3c97b8" />
          </linearGradient>
          <filter id={`${uid}-glow`} x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="0" stdDeviation="1.6" floodColor="#ef7d1a" floodOpacity="0.9" />
          </filter>
        </defs>
        <rect x={FRAME.x} y={FRAME.y} width={FRAME.w} height={FRAME.h} rx="18" fill={`url(#${uid}-sea)`} />
        {ordered.map((id) => {
          const country = getCountry(id);
          const active = id === activeId;
          const fill = active ? "#ef7d1a" : tone === "atlas" ? REGION_COLOR[country.region] : QUIZ_FILL;
          const dot = DOTS.has(id);
          const at = dot ? countryAnchor(id) : null;
          return (
            <g
              key={id}
              className={onPick ? "country-hit" : undefined}
              role={onPick ? "button" : undefined}
              tabIndex={onPick ? 0 : undefined}
              aria-label={onPick ? country.name : undefined}
              onClick={onPick ? () => onPick(id) : undefined}
              onKeyDown={
                onPick
                  ? (event) => {
                      if (event.key !== "Enter" && event.key !== " ") return;
                      event.preventDefault();
                      onPick(id);
                    }
                  : undefined
              }
            >
              <path
                d={EUROPE_PATHS[id]}
                fill={fill}
                stroke={active ? "#1b2a28" : "#fffaf3"}
                strokeWidth={active ? 2.4 : 1.15}
                strokeLinejoin="round"
                filter={active ? `url(#${uid}-glow)` : undefined}
              />
              {onPick && at ? <circle cx={at.x} cy={at.y} r={8} fill="transparent" pointerEvents="all" /> : null}
            </g>
          );
        })}
        <g aria-hidden="true" pointerEvents="none">
          {numbered.map((country) => {
            const at = countryAnchor(country.id);
            const fit = markFit(country.id);
            const active = country.id === activeId;
            const fill = active ? "#ef7d1a" : "#fffaf3";
            return (
              <g key={country.id}>
                <circle cx={at.x} cy={at.y} r={fit.r} fill={fill} stroke="#1b2a28" strokeWidth="0.8" />
                <text
                  x={at.x}
                  y={at.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={fit.font}
                  fontWeight="800"
                  fill="#1b2a28"
                >
                  {country.mark}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}
