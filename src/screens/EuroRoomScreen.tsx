import { useRef, useState } from "react";
import { AnswerForm } from "../components/AnswerForm";
import { Capybara } from "../components/Capybara";
import { EuroLandMap } from "../components/EuroLandMap";
import { activePerson } from "../progress";
import { euroName, type EuroTopic } from "../../shared/euroLand";
import { EuroRoom, makeRoomCode, type RoomSnap } from "../../shared/euroRoom";

type GuestMsg = { kind: "join"; id: string; name: string } | { kind: "ready"; id: string } | { kind: "submit"; id: string; text: string } | { kind: "advance"; id: string };
type HostMsg = { kind: "snap"; snap: RoomSnap } | { kind: "error"; message: string };

const ID_KEY = "capyprovincias-room-id";

function myId(): string {
  const saved = localStorage.getItem(ID_KEY);
  if (saved) return saved;
  const next = crypto.randomUUID();
  localStorage.setItem(ID_KEY, next);
  return next;
}

export function EuroRoomScreen({ onExit }: { onExit: () => void }) {
  const [topic, setTopic] = useState<EuroTopic>("rios");
  const [codeDraft, setCodeDraft] = useState("");
  const [snap, setSnap] = useState<RoomSnap | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const roomRef = useRef<EuroRoom | null>(null);
  const sends = useRef<Set<(msg: HostMsg) => void>>(new Set());
  const guestSend = useRef<((msg: GuestMsg) => void) | null>(null);
  const me = myId();
  const name = activePerson()?.name || "Jugador";

  function push() {
    const next = roomRef.current?.snap();
    if (!next) return;
    setSnap(next);
    for (const send of sends.current) send({ kind: "snap", snap: next });
  }

  function apply(msg: GuestMsg) {
    const room = roomRef.current;
    if (!room) return;
    if (msg.kind === "join") room.join(msg.id, msg.name);
    else if (msg.kind === "ready") room.ready(msg.id);
    else if (msg.kind === "submit") room.submit(msg.id, msg.text);
    else room.advance(msg.id);
  }

  async function create() {
    setBusy(true);
    setError("");
    try {
      const code = makeRoomCode();
      const room = new EuroRoom(code, topic, Date.now() % 1_000_000_000);
      room.join(me, name);
      roomRef.current = room;
      const { openEuroHost } = await import("../room/peer");
      await openEuroHost(code, (send, listen) => {
        const wrapped = (msg: HostMsg) => send(msg);
        sends.current.add(wrapped);
        listen((data) => {
          const msg = data as GuestMsg;
          try {
            apply(msg);
            push();
          } catch (caught) {
            wrapped({ kind: "error", message: caught instanceof Error ? caught.message : "No se pudo entrar." });
          }
        });
        push();
      });
      setSnap(room.snap());
    } catch (caught) {
      roomRef.current = null;
      setSnap(null);
      setError(caught instanceof Error ? caught.message : "No se pudo abrir la sala.");
    } finally {
      setBusy(false);
    }
  }

  async function join() {
    setBusy(true);
    setError("");
    try {
      const code = codeDraft.toUpperCase().replace(/[^A-Z0-9]/g, "");
      const { openEuroGuest } = await import("../room/peer");
      const link = await openEuroGuest(code);
      guestSend.current = (msg) => link.send(msg);
      link.listen((data) => {
        const msg = data as HostMsg;
        if (msg.kind === "snap") setSnap(msg.snap);
        else setError(msg.message);
      });
      link.send({ kind: "join", id: me, name });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No se pudo entrar.");
    } finally {
      setBusy(false);
    }
  }

  if (!snap) {
    return (
      <section className="card">
        <Capybara mood="think" label="Jugar en red" />
        <h1>Jugar en red</h1>
        <p>Un móvil crea la sala y dice el código. El otro entra aquí y lo escribe. Quien crea la sala tiene que dejar esta pantalla abierta.</p>
        <label>
          Qué jugáis
          <select value={topic} onChange={(event) => setTopic(event.target.value as EuroTopic)}>
            <option value="rios">Ríos</option>
            <option value="montes">Montes</option>
          </select>
        </label>
        <button className="primary" type="button" onClick={() => void create()} disabled={busy}>
          Crear sala
        </button>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void join();
          }}
        >
          <label>
            Código
            <input
              value={codeDraft}
              maxLength={6}
              autoCapitalize="characters"
              enterKeyHint="go"
              onChange={(event) => setCodeDraft(event.target.value.toUpperCase())}
            />
          </label>
          <button className="primary" type="submit" disabled={busy || codeDraft.trim().length < 6}>
            Entrar
          </button>
        </form>
        {error ? <p className="wrong">{error}</p> : null}
        <button className="ghost" type="button" onClick={onExit}>
          Volver
        </button>
      </section>
    );
  }

  const mine = snap.players.find((player) => player.id === me);
  const currentId = snap.ids[snap.index];
  const open = snap.players.length === 2 && snap.players.every((player) => snap.marks[player.id]);

  return (
    <section className="card">
      <div className="play-top dark">
        <button className="ghost" type="button" onClick={onExit}>
          Salir
        </button>
        <p>Código {snap.code}</p>
      </div>
      {snap.phase === "lobby" ? (
        <>
          <Capybara mood="happy" label="Sala abierta" />
          <h1>{snap.code}</h1>
          <p>Di este código. Deja esta pantalla abierta. El otro entra en Ríos y montes, Jugar en red, y lo escribe. Los dos pulsáis Listo.</p>
          <ul>
            {snap.players.map((player) => (
              <li key={player.id}>
                {player.name}
                {player.ready ? " · listo" : ""}
              </li>
            ))}
          </ul>
          <button className="primary" type="button" disabled={mine?.ready} onClick={() => act({ kind: "ready", id: me })}>
            Listo
          </button>
        </>
      ) : null}
      {snap.phase === "play" && currentId ? (
        <>
          <p className="eyebrow">{snap.topic === "rios" ? "Río" : "Monte"}</p>
          <h2>
            {snap.index + 1} de {snap.ids.length}
          </h2>
          <EuroLandMap topic={snap.topic} activeId={currentId} size="inline" label="Mapa de la pregunta" />
          {open ? (
            <div className="feedback" role="status">
              <p>
                Era <strong>{euroName(snap.topic, currentId)}</strong>.
              </p>
              <p>
                {snap.players.map((player) => `${player.name} ${snap.marks[player.id] === "ok" ? "sí" : "no"}`).join(" · ")}
              </p>
              <button className="primary" type="button" onClick={() => act({ kind: "advance", id: me })}>
                {snap.index + 1 >= snap.ids.length ? "Ver resultado" : "Siguiente"}
              </button>
            </div>
          ) : snap.marks[me] ? (
            <p>Respuesta enviada. Espera al otro.</p>
          ) : (
            <AnswerForm label={snap.topic === "rios" ? "Río" : "Monte"} onSubmit={(text) => act({ kind: "submit", id: me, text })} />
          )}
        </>
      ) : null}
      {snap.phase === "done" ? (
        <>
          <Capybara mood="cheer" label="Resultado" />
          <h1>Resultado</h1>
          <ul>
            {snap.players.map((player) => (
              <li key={player.id}>
                {player.name}: {player.score} de {snap.ids.length}
              </li>
            ))}
          </ul>
          <button className="ghost" type="button" onClick={onExit}>
            Volver
          </button>
        </>
      ) : null}
      {error ? <p className="wrong">{error}</p> : null}
    </section>
  );

  function act(msg: GuestMsg) {
    if (roomRef.current) {
      try {
        apply(msg);
        push();
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "No se pudo.");
      }
      return;
    }
    guestSend.current?.(msg);
  }
}
