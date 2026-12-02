import { useState } from "react";
import { EuropeMap } from "../components/EuropeMap";
import { COUNTRIES, getCountry } from "../../shared/europe";

export function EuropeAtlasScreen({ onExit }: { onExit: () => void }) {
  const [selected, setSelected] = useState<string | null>(null);
  const current = selected ? getCountry(selected) : null;

  return (
    <section className="card europe-board">
      <div className="play-top dark">
        <button className="ghost" type="button" onClick={onExit}>
          Volver
        </button>
        <p>{COUNTRIES.length} países</p>
      </div>
      <EuropeMap
        activeId={current?.id}
        tone="atlas"
        size="board"
        label={current ? `Mapa con ${current.name} marcado` : "Mapa de Europa. Toca un país."}
        onPick={setSelected}
      />
      <p className="europe-picked" role="status">
        {current ? (
          <>
            <strong>{current.name}</strong>
            {current.mark ? ` · ${current.mark}` : ""}. {current.region}. Capital: {current.capital}.
            {current.aliases.length ? ` También vale ${current.aliases.join(", ")}.` : ""}
          </>
        ) : (
          "Toca un país. Están todos en el mapa."
        )}
      </p>
    </section>
  );
}
