import { useMemo, useState } from "react";
import { EuropeMap } from "../components/EuropeMap";
import { COUNTRIES, REGIONS, type Country } from "../../shared/europe";

export function EuropeAtlasScreen({ onExit }: { onExit: () => void }) {
  const [region, setRegion] = useState("todas");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState("espana");
  const needle = query.trim().toLocaleLowerCase("es");
  const visible = useMemo(
    () =>
      COUNTRIES.filter((country) => region === "todas" || country.region === region).filter((country) => {
        if (!needle) return true;
        const blob = [country.name, country.region, country.capital, ...country.aliases, ...country.cities].join(" ").toLocaleLowerCase("es");
        return blob.includes(needle);
      }),
    [needle, region],
  );
  const current = COUNTRIES.find((country) => country.id === selected) ?? visible[0];
  const numbered = COUNTRIES.filter((country) => country.mark).sort((a, b) => (a.mark ?? 0) - (b.mark ?? 0));

  return (
    <section className="card">
      <div className="play-top dark">
        <button className="ghost" type="button" onClick={onExit}>
          Volver
        </button>
        <p>{COUNTRIES.length} países</p>
      </div>
      <h1>Los países</h1>
      <p className="help">El mapa deja fuera Azerbaiyán, Chipre, Siria, Irán, Irak, Arabia Saudí, Líbano, Jordania, Israel, Túnez, Argelia y Marruecos.</p>
      {current ? <CountryNote country={current} /> : null}
      <EuropeMap activeId={current?.id} tone="atlas" label={current ? `Mapa con ${current.name} marcado` : "Mapa de Europa"} />
      <ol className="europe-legend">
        {numbered.map((country) => (
          <li key={country.id}>
            {country.mark}. {country.name}
          </li>
        ))}
      </ol>
      <label>
        Buscar
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Oslo, Holanda, Norte…" />
      </label>
      <label>
        Zona
        <select value={region} onChange={(event) => setRegion(event.target.value)}>
          <option value="todas">Todas</option>
          {REGIONS.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <ul className="atlas">
        {visible.map((country) => (
          <li key={country.id}>
            <button type="button" className={country.id === current?.id ? "row on" : "row"} onClick={() => setSelected(country.id)}>
              <span>{country.name}</span>
              <small>{country.capital}</small>
            </button>
          </li>
        ))}
      </ul>
      {visible.length === 0 ? <p>Ningún país coincide con esa búsqueda.</p> : null}
    </section>
  );
}

function CountryNote({ country }: { country: Country }) {
  return (
    <p>
      <strong>{country.name}</strong>. {country.region}. Capital: {country.capital}.
      {country.aliases.length ? ` También vale ${country.aliases.join(", ")}.` : ""}
    </p>
  );
}
