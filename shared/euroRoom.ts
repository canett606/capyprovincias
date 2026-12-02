import {
  type EuroTopic,
  gradeEuroRange,
  gradeEuroRiver,
  getEuroRange,
  getEuroRiver,
  planEuroRanges,
  planEuroRivers,
} from "./euroLand";

export const ROOM_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export type RoomPlayer = { id: string; name: string; ready: boolean; score: number };
export type RoomMark = "ok" | "no";

export type RoomSnap = {
  code: string;
  topic: EuroTopic;
  phase: "lobby" | "play" | "done";
  players: RoomPlayer[];
  ids: string[];
  index: number;
  marks: Record<string, RoomMark | null>;
};

export function makeRoomCode(random: () => number = Math.random): string {
  let code = "";
  for (let index = 0; index < 6; index += 1) code += ROOM_ALPHABET[Math.floor(random() * ROOM_ALPHABET.length)];
  return code;
}

export class EuroRoom {
  private players: RoomPlayer[] = [];
  private ids: string[] = [];
  private index = 0;
  private marks: Record<string, RoomMark | null> = {};
  private phase: RoomSnap["phase"] = "lobby";

  constructor(
    private readonly code: string,
    private readonly topic: EuroTopic,
    private readonly seed: number,
  ) {
    if (!/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/.test(code)) throw new Error("Código no válido");
  }

  join(id: string, name: string): void {
    const clean = name.replace(/\s+/g, " ").trim().slice(0, 16) || "Jugador";
    const existing = this.players.find((player) => player.id === id);
    if (existing) {
      existing.name = clean;
      return;
    }
    if (this.phase !== "lobby") throw new Error("La partida ya ha empezado.");
    if (this.players.length >= 2) throw new Error("Esa sala ya tiene dos jugadores.");
    this.players.push({ id, name: clean, ready: false, score: 0 });
  }

  ready(id: string): void {
    const player = this.must(id);
    if (this.phase !== "lobby") return;
    player.ready = true;
    if (this.players.length === 2 && this.players.every((item) => item.ready)) this.start();
  }

  submit(id: string, raw: string): void {
    if (this.phase !== "play") throw new Error("Ahora no se puede responder.");
    this.must(id);
    if (this.marks[id]) return;
    const current = this.ids[this.index];
    const grade =
      this.topic === "rios" ? gradeEuroRiver(raw, getEuroRiver(current)) : gradeEuroRange(raw, getEuroRange(current));
    const ok = grade.kind === "ok";
    this.marks[id] = ok ? "ok" : "no";
    if (ok) {
      const player = this.must(id);
      player.score += 1;
    }
  }

  advance(id: string): void {
    this.must(id);
    if (this.phase !== "play" || !this.bothAnswered()) return;
    if (this.index + 1 >= this.ids.length) {
      this.phase = "done";
      return;
    }
    this.index += 1;
    this.resetMarks();
  }

  snap(): RoomSnap {
    return {
      code: this.code,
      topic: this.topic,
      phase: this.phase,
      players: this.players.map((player) => ({ ...player })),
      ids: [...this.ids],
      index: this.index,
      marks: { ...this.marks },
    };
  }

  private start(): void {
    const pool =
      this.topic === "rios" ? planEuroRivers({ seed: this.seed, count: 8 }) : planEuroRanges({ seed: this.seed });
    this.ids = pool.map((item) => item.id);
    this.index = 0;
    this.phase = this.ids.length ? "play" : "done";
    this.resetMarks();
  }

  private resetMarks(): void {
    this.marks = {};
    for (const player of this.players) this.marks[player.id] = null;
  }

  private bothAnswered(): boolean {
    return this.players.length === 2 && this.players.every((player) => this.marks[player.id]);
  }

  private must(id: string): RoomPlayer {
    const player = this.players.find((item) => item.id === id);
    if (!player) throw new Error("No estás en esta sala.");
    return player;
  }
}
