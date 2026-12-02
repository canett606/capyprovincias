import { useId } from "react";
import { REGION_COLOR, getCountry } from "../../shared/europe";
import { EUROPE_PATHS } from "../../shared/europePaths";
import {
  EURO_FRAME,
  EURO_RANGES,
  EURO_RIVERS,
  type EuroTopic,
  getEuroRange,
  getEuroRiver,
} from "../../shared/euroLand";

export function EuroLandMap({
  topic,
  activeId,
  label,
  size = "focus",
  onPick,
}: {
  topic: EuroTopic;
  activeId?: string;
  label: string;
  size?: "focus" | "inline" | "board";
  onPick?: (id: string) => void;
}) {
  const uid = useId().replace(/:/g, "");
  const rivers = [...EURO_RIVERS.filter((river) => river.id !== activeId), ...EURO_RIVERS.filter((river) => river.id === activeId)];
  const ranges = [...EURO_RANGES.filter((range) => range.id !== activeId), ...EURO_RANGES.filter((range) => range.id === activeId)];
  return (
    <div className={size === "focus" ? "europe-stage focus" : size === "board" ? "europe-stage board" : "europe-stage"}>
      <svg className="europe" viewBox={`${EURO_FRAME.x} ${EURO_FRAME.y} ${EURO_FRAME.w} ${EURO_FRAME.h}`} role={onPick ? "group" : "img"} aria-label={label}>
        <defs>
          <linearGradient id={`${uid}-sea`} x1="0" y1="0" x2="0.2" y2="1">
            <stop offset="0%" stopColor="#d7f4fb" />
            <stop offset="55%" stopColor="#8ed0e4" />
            <stop offset="100%" stopColor="#3f95b4" />
          </linearGradient>
        </defs>
        <rect x={EURO_FRAME.x} y={EURO_FRAME.y} width={EURO_FRAME.w} height={EURO_FRAME.h} rx="18" fill={`url(#${uid}-sea)`} />
        <g pointerEvents="none">
          {Object.entries(EUROPE_PATHS).map(([id, d]) => (
            <path key={id} d={d} fill={REGION_COLOR[getCountry(id).region]} stroke="#fffaf3" strokeWidth="1.15" strokeLinejoin="round" />
          ))}
        </g>
        {topic === "montes"
          ? ranges.map((range) => {
              const active = range.id === activeId;
              const stroke = active ? "#ef7d1a" : range.tone === "verde" ? "#1f8a4c" : "#d23b3b";
              return (
                <g
                  key={range.id}
                  className={onPick ? "country-hit" : undefined}
                  role={onPick ? "button" : undefined}
                  tabIndex={onPick ? 0 : undefined}
                  aria-label={onPick ? range.name : undefined}
                  onClick={onPick ? () => onPick(range.id) : undefined}
                  onKeyDown={
                    onPick
                      ? (event) => {
                          if (event.key !== "Enter" && event.key !== " ") return;
                          event.preventDefault();
                          onPick(range.id);
                        }
                      : undefined
                  }
                >
                  <path d={range.d} fill="none" stroke="#fffaf3" strokeWidth={active ? 8 : 6.2} strokeLinecap="round" strokeLinejoin="round" />
                  <path d={range.d} fill="none" stroke={stroke} strokeWidth={active ? 4.2 : 3.2} strokeLinecap="round" strokeLinejoin="round" />
                  {onPick ? <path d={range.d} fill="none" stroke="transparent" strokeWidth="14" strokeLinecap="round" pointerEvents="stroke" /> : null}
                </g>
              );
            })
          : rivers.map((river) => {
              const active = river.id === activeId;
              const width = active ? 3.2 : river.major ? 2.15 : 1.45;
              return (
                <g
                  key={river.id}
                  className={onPick ? "country-hit" : undefined}
                  role={onPick ? "button" : undefined}
                  tabIndex={onPick ? 0 : undefined}
                  aria-label={onPick ? river.name : undefined}
                  onClick={onPick ? () => onPick(river.id) : undefined}
                  onKeyDown={
                    onPick
                      ? (event) => {
                          if (event.key !== "Enter" && event.key !== " ") return;
                          event.preventDefault();
                          onPick(river.id);
                        }
                      : undefined
                  }
                >
                  <path d={river.d} fill="none" stroke="#f4fbff" strokeWidth={width + 1.5} strokeLinecap="round" strokeLinejoin="round" />
                  <path d={river.d} fill="none" stroke={active ? "#ef7d1a" : "#165a92"} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
                  {onPick ? <path d={river.d} fill="none" stroke="transparent" strokeWidth="12" strokeLinecap="round" pointerEvents="stroke" /> : null}
                </g>
              );
            })}
      </svg>
    </div>
  );
}

export function euroFeature(topic: EuroTopic, id: string): { name: string; where: string } {
  if (topic === "rios") {
    const river = getEuroRiver(id);
    return { name: river.name, where: river.where };
  }
  const range = getEuroRange(id);
  return { name: range.name, where: range.where };
}
