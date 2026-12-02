import { useState } from "react";
import { EuroLandMap, euroFeature } from "../components/EuroLandMap";
import { EURO_RANGES, EURO_RIVERS, type EuroTopic } from "../../shared/euroLand";

export function EuroAtlasScreen({ topic, onExit }: { topic: EuroTopic; onExit: () => void }) {
  const [selected, setSelected] = useState<string | null>(null);
  const current = selected ? euroFeature(topic, selected) : null;
  const total = topic === "rios" ? EURO_RIVERS.length : EURO_RANGES.length;
  const noun = topic === "rios" ? "ríos" : "montes";
  return (
    <section className="card europe-board">
      <div className="play-top dark">
        <button className="ghost" type="button" onClick={onExit}>
          Volver
        </button>
        <p>
          {total} {noun}
        </p>
      </div>
      <EuroLandMap
        topic={topic}
        activeId={selected ?? undefined}
        size="board"
        label={current ? `Mapa con ${current.name} marcado` : `Mapa de Europa. Toca un ${topic === "rios" ? "río" : "monte"}.`}
        onPick={setSelected}
      />
      <p className="europe-picked" role="status">
        {current ? (
          <>
            <strong>{current.name}</strong>. {current.where}
          </>
        ) : (
          `Toca un ${topic === "rios" ? "río" : "monte"}. Están todos en el mapa.`
        )}
      </p>
    </section>
  );
}
