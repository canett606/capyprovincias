import { activePerson } from "../progress";

const GAMES = [
  { id: "valencia", name: "CapyValencià", hint: "Gènere, dies i mesos", path: "/valencia-inicio" },
  { id: "verbs", name: "CapyVerbs", hint: "Los verbos irregulares", path: "" },
  { id: "provincias", name: "CapyProvincias", hint: "Las 50 provincias", path: "/provincias-inicio" },
  { id: "rios", name: "CapyRíos", hint: "Los 22 ríos del examen", path: "/rios-inicio" },
  { id: "cordilleras", name: "CapyCordilleras", hint: "Cordilleras, montes y depresiones", path: "/cordilleras-inicio" },
  { id: "europa", name: "CapiEuropa", hint: "Los países del mapa", path: "/europa-inicio" },
  { id: "eurorios", name: "Ríos y montes", hint: "De Europa, en el mapa", path: "/eurorios-inicio" },
];

export function FamilyNav({
  onGo,
  current,
  label = "Juegos",
}: {
  onGo: (path: string) => void;
  current?: string;
  label?: string;
}) {
  const person = activePerson();
  const verbs = `https://canett606.github.io/capyverbs/${person ? `?usuario=${encodeURIComponent(person.name)}` : ""}`;
  const items = GAMES.filter((game) => game.id !== current);
  return (
    <nav className="menu" aria-label={label}>
      {current ? <p className="on-lagoon">Otros capis</p> : null}
      {items.map((game) =>
        game.id === "verbs" ? (
          <a className="primary" key={game.id} href={verbs}>
            {game.name}
            <small>{game.hint}</small>
          </a>
        ) : (
          <button className="primary" type="button" key={game.id} onClick={() => onGo(game.path)}>
            {game.name}
            <small>{game.hint}</small>
          </button>
        ),
      )}
    </nav>
  );
}
