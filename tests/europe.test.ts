import { describe, expect, it } from "vitest";
import { EUROPE_CENTROIDS, EUROPE_PATHS } from "../shared/europePaths";
import {
  COUNTRIES,
  countriesIn,
  countryClueSpoils,
  countryHangmanClue,
  countryQuestions,
  gradeCountry,
  planEurope,
} from "../shared/europe";
import { countryAnchor } from "../src/components/EuropeMap";

const LEFT_OUT = ["azerbaiyan", "siria", "iran", "irak", "arabia saudi", "libano", "jordania", "israel", "chipre", "tunez", "argelia", "marruecos"];

describe("países de Europa", () => {
  it("cubre el mapa de clase y deja fuera el norte de África y Oriente Próximo", () => {
    expect(COUNTRIES).toHaveLength(49);
    expect(new Set(COUNTRIES.map((country) => country.id)).size).toBe(49);
    const names = COUNTRIES.map((country) => country.name.toLowerCase()).join(" ");
    for (const banned of LEFT_OUT) expect(names).not.toContain(banned);
    for (const country of COUNTRIES) {
      expect(EUROPE_PATHS[country.id]?.length ?? 0, country.id).toBeGreaterThan(12);
    }
  });

  it("coloca cada número en el centro de su país", () => {
    for (const country of COUNTRIES.filter((item) => item.mark)) {
      const at = countryAnchor(country.id);
      expect(Number.isFinite(at.x) && Number.isFinite(at.y), country.id).toBe(true);
    }
    expect(countryAnchor("andorra")).toEqual(EUROPE_CENTROIDS.andorra);
    expect(countryAnchor("malta")).toEqual(EUROPE_CENTROIDS.malta);
    expect(countryAnchor("luxemburgo")).toEqual(EUROPE_CENTROIDS.luxemburgo);
  });

  it("una ronda pregunta cada país de la zona una sola vez", () => {
    const text = planEurope({ region: "todas", mode: "text", seed: 3 });
    const map = planEurope({ region: "todas", mode: "map", seed: 4 });
    expect(text).toHaveLength(49);
    expect(new Set(text.map((question) => question.countryId)).size).toBe(49);
    expect(new Set(map.map((question) => question.countryId)).size).toBe(49);
    const norte = countriesIn("Norte");
    expect(planEurope({ region: "Norte", mode: "text", seed: 5 })).toHaveLength(norte.length);
  });

  it("cada pista se puede contestar sin que el enunciado diga la solución", () => {
    for (const country of COUNTRIES) {
      const questions = countryQuestions(country);
      expect(questions.length, country.name).toBeGreaterThan(0);
      for (const question of questions) {
        expect(countryClueSpoils(question.prompt, country), question.prompt).toBe(false);
      }
      expect(countryClueSpoils(countryHangmanClue(country), country)).toBe(false);
    }
  });

  it("acepta tildes, el otro nombre y no confunde un país con otro", () => {
    const paises = COUNTRIES.find((country) => country.id === "paises-bajos");
    const chequia = COUNTRIES.find((country) => country.id === "chequia");
    const vaticano = COUNTRIES.find((country) => country.id === "vaticano");
    const francia = COUNTRIES.find((country) => country.id === "francia");
    expect(paises && gradeCountry("Holanda", paises)).toMatchObject({ kind: "ok", alias: "Holanda" });
    expect(chequia && gradeCountry("republica checa", chequia)).toMatchObject({ kind: "ok", alias: "República Checa" });
    expect(vaticano && gradeCountry("el vaticano", vaticano)).toMatchObject({ kind: "ok", alias: "El Vaticano" });
    expect(francia && gradeCountry("Franca", francia)).toEqual({ kind: "close" });
    expect(francia && gradeCountry("España", francia)).toEqual({ kind: "other", otherId: "espana" });
  });
});
