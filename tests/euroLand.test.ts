import { describe, expect, it } from "vitest";
import {
  EURO_FRAME,
  EURO_RANGES,
  EURO_RIVERS,
  euroPoints,
  euroRangeClueSpoils,
  euroRiverClueSpoils,
  gradeEuroRange,
  gradeEuroRiver,
  planEuroRivers,
} from "../shared/euroLand";
import { EuroRoom } from "../shared/euroRoom";

describe("ríos y montes de Europa", () => {
  it("tiene los 28 ríos y los 8 montes, con pistas que no dicen el nombre", () => {
    expect(EURO_RIVERS).toHaveLength(28);
    expect(EURO_RANGES).toHaveLength(8);
    expect(new Set(EURO_RIVERS.map((river) => river.id)).size).toBe(28);
    expect(new Set(EURO_RANGES.map((range) => range.id)).size).toBe(8);
    for (const river of EURO_RIVERS) {
      expect(euroRiverClueSpoils(river), river.name).toBe(false);
      for (const point of euroPoints(river.d)) {
        expect(point.x).toBeGreaterThanOrEqual(EURO_FRAME.x);
        expect(point.x).toBeLessThanOrEqual(EURO_FRAME.x + EURO_FRAME.w);
        expect(point.y).toBeGreaterThanOrEqual(EURO_FRAME.y);
        expect(point.y).toBeLessThanOrEqual(EURO_FRAME.y + EURO_FRAME.h);
      }
    }
    for (const range of EURO_RANGES) expect(euroRangeClueSpoils(range), range.name).toBe(false);
  });

  it("acepta el nombre sin tilde y un alias", () => {
    const danubio = EURO_RIVERS.find((river) => river.id === "danubio");
    const tamesis = EURO_RIVERS.find((river) => river.id === "tamesis");
    const pirineos = EURO_RANGES.find((range) => range.id === "pirineos");
    if (!danubio || !tamesis || !pirineos) throw new Error("falta un elemento");
    expect(gradeEuroRiver("Danubio", danubio).kind).toBe("ok");
    expect(gradeEuroRiver("thames", tamesis)).toMatchObject({ kind: "ok", alias: "Thames" });
    expect(gradeEuroRiver("tajo", danubio).kind).toBe("other");
    expect(gradeEuroRange("los pirineos", pirineos).kind).toBe("ok");
    expect(planEuroRivers({ seed: 1, count: 8 })).toHaveLength(8);
  });

  it("juega en red con el mismo código y suma solo los aciertos", () => {
    const room = new EuroRoom("AB2345", "rios", 4);
    room.join("ana", "Ana");
    room.join("ben", "Ben");
    room.ready("ana");
    expect(room.snap().phase).toBe("lobby");
    room.ready("ben");
    const snap = room.snap();
    expect(snap.phase).toBe("play");
    expect(snap.ids).toHaveLength(8);
    room.submit("ana", snap.ids[0] === "danubio" ? "no" : "zzz");
    const current = EURO_RIVERS.find((river) => river.id === snap.ids[0]);
    if (!current) throw new Error("sin río");
    room.submit("ben", current.name);
    const scored = room.snap();
    expect(scored.marks.ana).toBe("no");
    expect(scored.marks.ben).toBe("ok");
    expect(scored.players.find((player) => player.id === "ben")?.score).toBe(1);
    room.advance("ana");
    expect(room.snap().index).toBe(1);
  });
});
