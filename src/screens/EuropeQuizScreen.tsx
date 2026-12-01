import { useState } from "react";
import { playCue } from "../audio";
import { AnswerForm, useEnterAction } from "../components/AnswerForm";
import { Capybara } from "../components/Capybara";
import { EuropeMap } from "../components/EuropeMap";
import { loadSave, rememberEurope } from "../progress";
import { REGIONS, countriesIn, getCountry, gradeCountry, planEurope, type EuropeQuestion } from "../../shared/europe";
import type { Grade } from "../../shared/questions";

type Mode = "text" | "map" | "review";

const TITLES: Record<Mode, string> = {
  text: "Preguntas",
  map: "Mapa",
  review: "Repasar fallos",
};

export function EuropeQuizScreen({ mode, onExit }: { mode: Mode; onExit: () => void }) {
  const misses = Object.keys(loadSave().europe);
  const [region, setRegion] = useState("todas");
  const [phase, setPhase] = useState<"brief" | "play" | "done" | "empty">(mode === "review" ? (misses.length ? "play" : "empty") : "brief");
  const [questions, setQuestions] = useState<EuropeQuestion[]>(() =>
    mode === "review" && misses.length ? planEurope({ region: "todas", ids: misses, mode: "text", seed: Date.now() }) : [],
  );
  const [index, setIndex] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [verdict, setVerdict] = useState<Grade | null>(null);
  const [retried, setRetried] = useState(false);
  const sound = loadSave().sound;
  const question = questions[index];
  const country = question ? getCountry(question.countryId) : null;
  const solved = verdict !== null && verdict.kind !== "close";
  const preview = planEurope({ region, mode: mode === "map" ? "map" : "text", seed: 1 });

  function begin() {
    const ids = mode === "review" ? Object.keys(loadSave().europe) : undefined;
    const next = planEurope({
      region,
      ids,
      mode: mode === "map" ? "map" : "text",
      seed: Date.now() % 1_000_000_000,
    });
    setQuestions(next);
    setIndex(0);
    setCorrect(0);
    setVerdict(null);
    setRetried(false);
    setPhase(next.length ? "play" : "empty");
  }

  function submit(value: string) {
    if (!country || solved) return;
    const result = gradeCountry(value, country);
    if (result.kind === "close" && !retried) {
      setVerdict(result);
      setRetried(true);
      return;
    }
    const final = result.kind === "close" ? ({ kind: "no" } as const) : result;
    setVerdict(final);
    if (final.kind === "ok") {
      playCue("ok", sound);
      setCorrect((count) => count + 1);
      rememberEurope(country.id, true);
    } else {
      playCue("no", sound);
      rememberEurope(country.id, false);
    }
  }

  function next() {
    if (index + 1 >= questions.length) {
      setPhase("done");
      return;
    }
    setIndex((value) => value + 1);
    setVerdict(null);
    setRetried(false);
  }

  useEnterAction(phase === "brief" && preview.length > 0, begin);
  useEnterAction(phase === "play" && solved, next);

  if (phase === "empty") {
    return (
      <section className="card">
        <Capybara mood="happy" label="Sin fallos" />
        <h1>{TITLES[mode]}</h1>
        <p>Todavía no hay fallos guardados en este teléfono. Juega una ronda y aquí aparecerán los países que se resistan.</p>
        <button className="ghost" type="button" onClick={onExit}>
          Volver
        </button>
      </section>
    );
  }

  if (phase === "brief") {
    return (
      <section className="card">
        <Capybara mood="think" label={TITLES[mode]} />
        <h1>{TITLES[mode]}</h1>
        {mode === "map" ? (
          <p>Se marca un país en el mapa. Escribe su nombre. Da igual la tilde. Los números son los países pequeños de la ficha.</p>
        ) : (
          <p>Lee la pista y escribe el país. Da igual la tilde. También valen los otros nombres, como Holanda o República Checa.</p>
        )}
        <label>
          Zona
          <select value={region} onChange={(event) => setRegion(event.target.value)}>
            <option value="todas">Todos</option>
            {REGIONS.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <p className="help">
          Salen los {countriesIn(region).length} países de la zona, uno por pregunta.
        </p>
        <button className="primary" type="button" onClick={begin} disabled={preview.length === 0}>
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
        <Capybara mood={correct === questions.length ? "cheer" : "happy"} label="Resultado" />
        <h1>
          {correct} de {questions.length}
        </h1>
        <p>{correct === questions.length ? "Ronda limpia. El capibara aplaude con la naranja." : "Los que han fallado quedan en Repasar fallos, en este teléfono."}</p>
        <button className="primary" type="button" onClick={begin}>
          Otra ronda
        </button>
        <button className="ghost" type="button" onClick={onExit}>
          Volver
        </button>
      </section>
    );
  }

  if (!question || !country) return null;
  const other = verdict?.kind === "other" ? getCountry(verdict.otherId) : null;
  const showMap = mode === "map" || solved;

  return (
    <section className={mode === "map" ? "card map-play" : "card"}>
      <div className="play-top dark">
        <button className="ghost" type="button" onClick={onExit}>
          Salir
        </button>
        <p>
          {index + 1} de {questions.length}
        </p>
      </div>
      <p className="eyebrow">{mode === "map" ? "Mapa" : question.kind === "capital" ? "Capital" : question.kind === "ciudad" ? "Ciudad" : "Pista"}</p>
      <h2 className="prompt">{question.prompt}</h2>
      {showMap ? (
        <EuropeMap
          activeId={country.id}
          tone="quiz"
          size={mode === "map" ? "focus" : "inline"}
          label={solved ? `Mapa con ${country.name} marcado` : "Mapa de Europa con un país marcado"}
        />
      ) : null}
      {solved ? (
        <div className="feedback" role="status">
          {verdict?.kind === "ok" ? <p className="correct">Sí. {country.name}.</p> : null}
          {verdict?.kind === "ok" && verdict.alias ? <p>También se dice {verdict.alias}.</p> : null}
          {verdict?.kind === "other" && other ? (
            <p className="wrong">
              Ese es {other.name}. La respuesta es {country.name}.
            </p>
          ) : null}
          {verdict?.kind === "no" ? <p className="wrong">Era {country.name}.</p> : null}
          <p>
            {country.region}. Capital: {country.capital}.
          </p>
        </div>
      ) : verdict?.kind === "close" ? (
        <p className="almost" role="status">
          Casi. Cambia una letra.
        </p>
      ) : null}
      <AnswerForm
        label="País"
        onSubmit={submit}
        onContinue={solved ? next : undefined}
        continueLabel={index + 1 >= questions.length ? "Ver resultado" : "Siguiente"}
      />
    </section>
  );
}
