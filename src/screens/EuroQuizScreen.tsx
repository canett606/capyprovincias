import { useState } from "react";
import { playCue } from "../audio";
import { AnswerForm, useEnterAction } from "../components/AnswerForm";
import { Capybara } from "../components/Capybara";
import { euroFeature, EuroLandMap } from "../components/EuroLandMap";
import { loadSave, rememberEuroRange, rememberEuroRiver } from "../progress";
import {
  EURO_RANGES,
  EURO_RIVERS,
  type EuroTopic,
  getEuroRange,
  getEuroRiver,
  gradeEuroRange,
  gradeEuroRiver,
  planEuroRanges,
  planEuroRivers,
} from "../../shared/euroLand";
import type { Grade } from "../../shared/questions";

type Mode = "text" | "map" | "review";

const TITLE: Record<EuroTopic, Record<Mode, string>> = {
  rios: { text: "Preguntas", map: "Mapa", review: "Repasar fallos" },
  montes: { text: "Preguntas", map: "Mapa", review: "Repasar fallos" },
};

export function EuroQuizScreen({ topic, mode, onExit }: { topic: EuroTopic; mode: Mode; onExit: () => void }) {
  const noun = topic === "rios" ? "río" : "monte";
  const misses = Object.keys(topic === "rios" ? loadSave().euroRivers : loadSave().euroRanges);
  const [phase, setPhase] = useState<"brief" | "play" | "done" | "empty">(mode === "review" ? (misses.length ? "play" : "empty") : "brief");
  const [ids, setIds] = useState<string[]>(() => (mode === "review" && misses.length ? plan(topic, misses) : []));
  const [index, setIndex] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [verdict, setVerdict] = useState<Grade | null>(null);
  const [retried, setRetried] = useState(false);
  const sound = loadSave().sound;
  const id = ids[index];
  const solved = verdict !== null && verdict.kind !== "close";
  const total = topic === "rios" ? EURO_RIVERS.length : EURO_RANGES.length;

  function begin() {
    const nextIds = mode === "review" ? Object.keys(topic === "rios" ? loadSave().euroRivers : loadSave().euroRanges) : undefined;
    const next = plan(topic, nextIds);
    setIds(next);
    setIndex(0);
    setCorrect(0);
    setVerdict(null);
    setRetried(false);
    setPhase(next.length ? "play" : "empty");
  }

  function submit(value: string) {
    if (!id || solved) return;
    const result = topic === "rios" ? gradeEuroRiver(value, getEuroRiver(id)) : gradeEuroRange(value, getEuroRange(id));
    if (result.kind === "close" && !retried) {
      setVerdict(result);
      setRetried(true);
      return;
    }
    const final = result.kind === "close" ? ({ kind: "no" } as const) : result;
    setVerdict(final);
    const ok = final.kind === "ok";
    if (ok) {
      playCue("ok", sound);
      setCorrect((count) => count + 1);
    } else playCue("no", sound);
    if (topic === "rios") rememberEuroRiver(id, ok);
    else rememberEuroRange(id, ok);
  }

  function next() {
    if (index + 1 >= ids.length) {
      setPhase("done");
      return;
    }
    setIndex((value) => value + 1);
    setVerdict(null);
    setRetried(false);
  }

  useEnterAction(phase === "brief", begin);
  useEnterAction(phase === "play" && solved, next);

  if (phase === "empty") {
    return (
      <section className="card">
        <Capybara mood="happy" label="Sin fallos" />
        <h1>{TITLE[topic][mode]}</h1>
        <p>Todavía no hay fallos guardados en este teléfono. Juega una ronda y aquí aparecerán los que se resistan.</p>
        <button className="ghost" type="button" onClick={onExit}>
          Volver
        </button>
      </section>
    );
  }

  if (phase === "brief") {
    return (
      <section className="card">
        <Capybara mood="think" label={TITLE[topic][mode]} />
        <h1>{TITLE[topic][mode]}</h1>
        <p>
          {mode === "map"
            ? `Se marca un ${noun} en naranja. Escribe su nombre. Da igual la tilde.`
            : `Lee la pista y escribe el ${noun}. Da igual la tilde. También valen los otros nombres.`}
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
        <Capybara mood={correct === ids.length ? "cheer" : "happy"} label="Resultado" />
        <h1>
          {correct} de {ids.length}
        </h1>
        <p>{correct === ids.length ? "Ronda limpia. El capibara aplaude con la naranja." : "Los que han fallado quedan en Repasar fallos, en este teléfono."}</p>
        <button className="primary" type="button" onClick={begin}>
          Otra ronda
        </button>
        <button className="ghost" type="button" onClick={onExit}>
          Volver
        </button>
      </section>
    );
  }

  if (!id) return null;
  const feature = euroFeature(topic, id);
  const clue = topic === "rios" ? getEuroRiver(id).clue : getEuroRange(id).clue;
  const otherId = verdict?.kind === "other" ? verdict.otherId : null;
  const other = otherId ? euroFeature(topic, otherId) : null;
  const showMap = mode === "map" || solved;

  return (
    <section className={mode === "map" ? "card map-play" : "card"}>
      <div className="play-top dark">
        <button className="ghost" type="button" onClick={onExit}>
          Salir
        </button>
        <p>
          {index + 1} de {ids.length}
        </p>
      </div>
      <p className="eyebrow">{mode === "map" ? "Mapa" : "Pista"}</p>
      <h2 className="prompt">{mode === "map" ? `¿Qué ${noun} está en naranja?` : clue}</h2>
      {showMap ? (
        <EuroLandMap
          topic={topic}
          activeId={id}
          size={mode === "map" ? "focus" : "inline"}
          label={solved ? `Mapa con ${feature.name} marcado` : `Mapa de Europa con un ${noun} marcado`}
        />
      ) : null}
      {solved ? (
        <div className="feedback" role="status">
          {verdict?.kind === "ok" ? <p className="correct">Sí. {feature.name}.</p> : null}
          {verdict?.kind === "ok" && verdict.alias ? <p>También se dice {verdict.alias}.</p> : null}
          {verdict?.kind === "other" && other ? (
            <p className="wrong">
              Ese es {other.name}. La respuesta es {feature.name}.
            </p>
          ) : null}
          {verdict?.kind === "no" ? <p className="wrong">Era {feature.name}.</p> : null}
          <p>{feature.where}</p>
        </div>
      ) : verdict?.kind === "close" ? (
        <p className="almost" role="status">
          Casi. Cambia una letra.
        </p>
      ) : null}
      <AnswerForm
        label={topic === "rios" ? "Río" : "Monte"}
        onSubmit={submit}
        onContinue={solved ? next : undefined}
        continueLabel={index + 1 >= ids.length ? "Ver resultado" : "Siguiente"}
      />
    </section>
  );
}

function plan(topic: EuroTopic, ids?: string[]): string[] {
  const seed = Date.now() % 1_000_000_000;
  if (topic === "rios") return planEuroRivers({ ids, seed }).map((river) => river.id);
  return planEuroRanges({ ids, seed }).map((range) => range.id);
}
