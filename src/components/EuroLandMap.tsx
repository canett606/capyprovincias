import { EUROPE_PATHS } from "../../shared/europePaths";
import {
  EURO_FRAME,
  EURO_RANGES,
  EURO_RIVERS,
  type EuroTopic,
  getEuroRange,
  getEuroRiver,
} from "../../shared/euroLand";

const LAND = "#d7efe4";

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
  const rivers = [...EURO_RIVERS.filter((river) => river.id !== activeId), ...EURO_RIVERS.filter((river) => river.id === activeId)];
  const ranges = [...EURO_RANGES.filter((range) => range.id !== activeId), ...EURO_RANGES.filter((range) => range.id === activeId)];
  return (
    <div className={size === "focus" ? "europe-stage focus" : size === "board" ? "europe-stage board" : "europe-stage"}>
      <svg className="europe" viewBox={`${EURO_FRAME.x} ${EURO_FRAME.y} ${EURO_FRAME.w} ${EURO_FRAME.h}`} role={onPick ? "group" : "img"} aria-label={label}>
        <rect x={EURO_FRAME.x} y={EURO_FRAME.y} width={EURO_FRAME.w} height={EURO_FRAME.h} rx="18" fill="#8ed3e6" />
        <g pointerEvents="none">
          {Object.entries(EUROPE_PATHS).map(([id, d]) => (
            <path key={id} d={d} fill={LAND} stroke="#fffaf3" strokeWidth="1.1" strokeLinejoin="round" />
          ))}
        </g>
        {topic === "montes"
          ? ranges.map((range) => {
              const active = range.id === activeId;
              const fill = active ? "#ef7d1a" : range.tone === "verde" ? "#2f9e5a" : "#d64545";
              return (
                <g
                  key={range.id}
                  className={onPick ? "country-hit" : undefined}
                  role={onPick ? "button" : undefined}
                  tabIndex={onPick ? 0 : undefined}
                  aria-label={onPick ? range.name : undefined}
                  transform={`rotate(${range.rotate} ${range.cx} ${range.cy})`}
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
                  <ellipse cx={range.cx} cy={range.cy} rx={range.rx} ry={range.ry} fill={fill} fillOpacity={active ? 0.95 : 0.72} stroke="#1b2a28" strokeWidth={active ? 1.4 : 0.6} />
                  {onPick ? (
                    <ellipse cx={range.cx} cy={range.cy} rx={range.rx + 4} ry={range.ry + 3} fill="transparent" pointerEvents="all" />
                  ) : null}
                </g>
              );
            })
          : rivers.map((river) => {
              const active = river.id === activeId;
              const width = active ? 3.4 : river.major ? 2.2 : 1.5;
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
                  <path d={river.d} fill="none" stroke="#fffaf3" strokeWidth={width + 1.4} strokeLinecap="round" strokeLinejoin="round" />
                  <path d={river.d} fill="none" stroke={active ? "#ef7d1a" : "#1d5f9e"} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
                  {onPick ? (
                    <path d={river.d} fill="none" stroke="transparent" strokeWidth="12" strokeLinecap="round" pointerEvents="stroke" />
                  ) : null}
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
