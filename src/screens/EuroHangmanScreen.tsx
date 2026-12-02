import { useEffect, useState } from "react";
import { playCue } from "../audio";
import { Capybara } from "../components/Capybara";
import { euroFeature, EuroLandMap } from "../components/EuroLandMap";
import { Gallows, gallowsPart } from "../components/Gallows";
import { loadSave, rememberEuroRange, rememberEuroRiver } from "../progress";
import { HANGMAN_MISSES, applyGuess, emptyBoard, revealChar, type HangmanBoard } from "../../shared/hangman";
import { hangKey } from "../../shared/normalize";
import { EURO_RANGES, EURO_RIVERS, type EuroTopic, planEuroRanges, planEuroRivers } from "../../shared/euroLand";

const KEY_ROWS = ["qwertyuiop", "asdfghjklñ", "zxcvbnm"];

export function EuroHangmanScreen({ topic, onExit }: { topic: EuroTopic; onExit: () => void }) {
  const [phase, setPhase] = useState<"brief" | "play" | "done">("brief");
  const [ids, setIds] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [board, setBoard] = useState<HangmanBoard>(emptyBoard());
  const [won, setWon] = useState(0);
  const [lost, setLost] = useState(0);
  const sound = loadSave().sound;
  const total = topic === "rios" ? EURO_RIVERS.length : EURO_RANGES.length;
  const id = ids[index];
  const feature = id ? euroFeature(topic, id) : null;
  const clue = id ? (topic === "rios" ? planClue(topic, id) : planClue(topic, id)) : "";

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
      if (event.key === "Enter") {
        if (phase === "brief") {
          event.preventDefault();
          begin();
        } else if (phase === "play" && board.status !== "playing") {
          event.preventDefault();
          advance();
        }
        return;
      }
      if (phase !== "play" || board.status !== "playing") return;
      if (event.key.length !== 1) return;
      event.preventDefault();
      guess(event.key);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function begin() {
    const seed = Date.now() % 1_000_000_000;
    const next = topic === "rios" ? planEuroRivers({ seed }).map((river) => river.id) : planEuroRanges({ seed }).map((range) => range.id);
    setIds(next);
    setIndex(0);
    setBoard(emptyBoard());
    setWon(0);
    setLost(0);
    setPhase(next.length ? "play" : "brief");
  }

  function guess(raw: string) {
    if (!feature || phase !== "play" || !id) return;
    const next = applyGuess(feature.name, board, raw);
    if (next === board) return;
    setBoard(next);
    if (next.status === "won") {
      playCue("ok", sound);
      setWon((count) => count + 1);
      if (topic === "rios") rememberEuroRiver(id, true);
      else rememberEuroRange(id, true);
    } else if (next.status === "lost") {
      playCue("no", sound);
      setLost((count) => count + 1);
      if (topic === "rios") rememberEuroRiver(id, false);
      else rememberEuroRange(id, false);
    }
  }

  function advance() {
    if (index + 1 >= ids.length) {
      setPhase("done");
      return;
    }
    setIndex((value) => value + 1);
    setBoard(emptyBoard());
  }

  if (phase === "brief") {
    return (
      <section className="card">
        <Capybara mood="think" label="Ahorcado" />
        <h1>Ahorcado</h1>
        <p>
          La pista no dice el nombre. Cada fallo añade un trazo y al sexto se completa el dibujo. La <strong>ñ</strong> es una letra
          distinta. Las tildes salen solas al acertar la vocal.
        </p>
        <p className="help">Salen los {total}.</p>
        <button className="primary" type="button" onClick={begin}>
          Empezar
        </button>
        <button className="ghost" type="button" onClick={onExit}>
          Volver
        </button>
      </section>
    );
  }

  if (phase === "done") {
    return (
      <section className="card">
        <Capybara mood={lost === 0 ? "cheer" : "happy"} label="Resultado del ahorcado" />
        <h1>
          {won} salvados, {lost} completados
        </h1>
        <p>Los completados pasan a Repasar fallos.</p>
        <button className="primary" type="button" onClick={begin}>
          Otra ronda
        </button>
        <button className="ghost" type="button" onClick={onExit}>
          Volver
        </button>
      </section>
    );
  }

  if (!feature || !id) return null;
  const open = board.status !== "playing";

  return (
    <section className="card hangman">
      <div className="play-top dark">
        <button className="ghost" type="button" onClick={onExit}>
          Salir
        </button>
        <p>
          {index + 1} de {ids.length}
        </p>
      </div>
      <Gallows misses={board.misses} />
      <p className="help">{gallowsPart(board.misses)}</p>
      <p className="eyebrow">Pista</p>
      <h2>{clue}</h2>
      <p className="hang-word" aria-label={open ? feature.name : "Nombre por letras"}>
        {[...feature.name].map((char, charIndex) => {
          const shown = revealChar(char, board, open);
          return (
            <span key={`${charIndex}-${char}`} className={hangKey(char) ? "hang-cell" : "hang-cell fixed"}>
              {shown ?? ""}
            </span>
          );
        })}
      </p>
      {open ? (
        <div className="feedback" role="status">
          <p className={board.status === "won" ? "correct" : "wrong"}>
            {board.status === "won" ? `Sí. ${feature.name}.` : `Era ${feature.name}.`}
          </p>
          <p>{feature.where}</p>
          <EuroLandMap topic={topic} activeId={id} size="inline" label={`Mapa con ${feature.name} marcado`} />
          <button className="primary" type="button" onClick={advance}>
            {index + 1 >= ids.length ? "Ver resultado" : "Siguiente"}
          </button>
        </div>
      ) : (
        <div className="keys">
          {KEY_ROWS.map((row) => (
            <div key={row} className="keys-row">
              {[...row].map((letter) => {
                const used = board.guessed.includes(letter);
                const good = used && [...feature.name].some((char) => hangKey(char) === letter);
                return (
                  <button
                    key={letter}
                    type="button"
                    className={`key-letter${used ? (good ? " good" : " bad") : ""}`}
                    disabled={used}
                    onClick={() => guess(letter)}
                  >
                    {letter}
                  </button>
                );
              })}
            </div>
          ))}
          <p className="help">
            {board.misses} de {HANGMAN_MISSES} fallos
          </p>
        </div>
      )}
    </section>
  );
}

function planClue(topic: EuroTopic, id: string): string {
  if (topic === "rios") {
    const river = EURO_RIVERS.find((item) => item.id === id);
    return river?.clue ?? "";
  }
  const range = EURO_RANGES.find((item) => item.id === id);
  return range?.clue ?? "";
}
