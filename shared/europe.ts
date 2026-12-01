import { fold, foldTight, levenshtein, mulberry32 } from "./normalize";
import type { Grade } from "./questions";

export type Country = {
  id: string;
  name: string;
  aliases: string[];
  region: string;
  capital: string;
  cities: string[];
  /** Pista cuando la capital se escribe igual que el país. */
  fact?: string;
  /** Número del mapa de clase, para los países pequeños. */
  mark?: number;
};

export type EuropeQuestion = {
  countryId: string;
  prompt: string;
  kind: "capital" | "ciudad" | "dato" | "mapa";
};

export const REGIONS = ["Norte", "Occidental", "Central", "Oriental", "Meridional", "Cáucaso y Anatolia"] as const;

export const REGION_COLOR: Record<string, string> = {
  Norte: "#c5dff4",
  Occidental: "#f6e3a4",
  Central: "#dce8b0",
  Oriental: "#c9e3bf",
  Meridional: "#f6cdc8",
  "Cáucaso y Anatolia": "#f8d7ae",
};

export const COUNTRIES: Country[] = [
  { id: "islandia", name: "Islandia", aliases: [], region: "Norte", capital: "Reikiavik", cities: [] },
  { id: "noruega", name: "Noruega", aliases: [], region: "Norte", capital: "Oslo", cities: ["Bergen"] },
  { id: "suecia", name: "Suecia", aliases: [], region: "Norte", capital: "Estocolmo", cities: ["Gotemburgo"] },
  { id: "finlandia", name: "Finlandia", aliases: [], region: "Norte", capital: "Helsinki", cities: [] },
  { id: "dinamarca", name: "Dinamarca", aliases: [], region: "Norte", capital: "Copenhague", cities: [] },
  { id: "estonia", name: "Estonia", aliases: [], region: "Norte", capital: "Tallin", cities: [] },
  { id: "letonia", name: "Letonia", aliases: [], region: "Norte", capital: "Riga", cities: [] },
  { id: "lituania", name: "Lituania", aliases: [], region: "Norte", capital: "Vilna", cities: [] },
  { id: "irlanda", name: "Irlanda", aliases: [], region: "Occidental", capital: "Dublín", cities: [] },
  { id: "reino-unido", name: "Reino Unido", aliases: ["Gran Bretaña"], region: "Occidental", capital: "Londres", cities: ["Edimburgo"] },
  { id: "francia", name: "Francia", aliases: [], region: "Occidental", capital: "París", cities: ["Lyon", "Marsella"] },
  { id: "belgica", name: "Bélgica", aliases: [], region: "Occidental", capital: "Bruselas", cities: ["Brujas"] },
  { id: "paises-bajos", name: "Países Bajos", aliases: ["Holanda"], region: "Occidental", capital: "Ámsterdam", cities: ["Róterdam"] },
  { id: "luxemburgo", name: "Luxemburgo", aliases: [], region: "Occidental", capital: "Luxemburgo", cities: [], fact: "¿Qué gran ducado está entre Bélgica, Alemania y Francia?", mark: 6 },
  { id: "monaco", name: "Mónaco", aliases: [], region: "Occidental", capital: "Mónaco", cities: [], fact: "¿Qué principado está en la costa mediterránea, junto a Niza?", mark: 5 },
  { id: "alemania", name: "Alemania", aliases: [], region: "Central", capital: "Berlín", cities: ["Múnich", "Hamburgo"] },
  { id: "polonia", name: "Polonia", aliases: [], region: "Central", capital: "Varsovia", cities: ["Cracovia"] },
  { id: "chequia", name: "Chequia", aliases: ["República Checa"], region: "Central", capital: "Praga", cities: [] },
  { id: "eslovaquia", name: "Eslovaquia", aliases: [], region: "Central", capital: "Bratislava", cities: [] },
  { id: "suiza", name: "Suiza", aliases: [], region: "Central", capital: "Berna", cities: ["Ginebra"] },
  { id: "austria", name: "Austria", aliases: [], region: "Central", capital: "Viena", cities: ["Salzburgo"] },
  { id: "liechtenstein", name: "Liechtenstein", aliases: [], region: "Central", capital: "Vaduz", cities: [], mark: 4 },
  { id: "hungria", name: "Hungría", aliases: [], region: "Central", capital: "Budapest", cities: [] },
  { id: "rusia", name: "Rusia", aliases: [], region: "Oriental", capital: "Moscú", cities: ["San Petersburgo"] },
  { id: "bielorrusia", name: "Bielorrusia", aliases: ["Belarús"], region: "Oriental", capital: "Minsk", cities: [] },
  { id: "ucrania", name: "Ucrania", aliases: [], region: "Oriental", capital: "Kiev", cities: ["Odesa"] },
  { id: "moldavia", name: "Moldavia", aliases: [], region: "Oriental", capital: "Chisináu", cities: [] },
  { id: "kazajistan", name: "Kazajistán", aliases: ["Kazajstán"], region: "Oriental", capital: "Astaná", cities: ["Almatý"] },
  { id: "espana", name: "España", aliases: [], region: "Meridional", capital: "Madrid", cities: ["Barcelona"] },
  { id: "portugal", name: "Portugal", aliases: [], region: "Meridional", capital: "Lisboa", cities: ["Oporto"] },
  { id: "andorra", name: "Andorra", aliases: [], region: "Meridional", capital: "Andorra la Vella", cities: [], fact: "¿Qué país pequeño está entre España y Francia, en los Pirineos?", mark: 3 },
  { id: "italia", name: "Italia", aliases: [], region: "Meridional", capital: "Roma", cities: ["Milán", "Nápoles"] },
  { id: "san-marino", name: "San Marino", aliases: [], region: "Meridional", capital: "San Marino", cities: [], fact: "¿Qué república está rodeada por Italia?", mark: 1 },
  { id: "vaticano", name: "Ciudad del Vaticano", aliases: ["El Vaticano", "Vaticano"], region: "Meridional", capital: "Ciudad del Vaticano", cities: [], fact: "¿Qué estado está dentro de Roma y es el más pequeño de Europa?", mark: 2 },
  { id: "malta", name: "Malta", aliases: [], region: "Meridional", capital: "La Valeta", cities: [], mark: 7 },
  { id: "eslovenia", name: "Eslovenia", aliases: [], region: "Meridional", capital: "Liubliana", cities: [] },
  { id: "croacia", name: "Croacia", aliases: [], region: "Meridional", capital: "Zagreb", cities: [] },
  { id: "bosnia", name: "Bosnia y Herzegovina", aliases: ["Bosnia"], region: "Meridional", capital: "Sarajevo", cities: [] },
  { id: "serbia", name: "Serbia", aliases: [], region: "Meridional", capital: "Belgrado", cities: [] },
  { id: "montenegro", name: "Montenegro", aliases: [], region: "Meridional", capital: "Podgorica", cities: [], mark: 8 },
  { id: "kosovo", name: "Kosovo", aliases: [], region: "Meridional", capital: "Pristina", cities: [], mark: 9 },
  { id: "albania", name: "Albania", aliases: [], region: "Meridional", capital: "Tirana", cities: [] },
  { id: "macedonia", name: "Macedonia del Norte", aliases: ["Macedonia"], region: "Meridional", capital: "Skopie", cities: [], mark: 10 },
  { id: "grecia", name: "Grecia", aliases: [], region: "Meridional", capital: "Atenas", cities: ["Tesalónica"] },
  { id: "bulgaria", name: "Bulgaria", aliases: [], region: "Meridional", capital: "Sofía", cities: [] },
  { id: "rumania", name: "Rumanía", aliases: [], region: "Meridional", capital: "Bucarest", cities: [] },
  { id: "turquia", name: "Turquía", aliases: [], region: "Cáucaso y Anatolia", capital: "Ankara", cities: ["Estambul"] },
  { id: "georgia", name: "Georgia", aliases: [], region: "Cáucaso y Anatolia", capital: "Tiflis", cities: [] },
  { id: "armenia", name: "Armenia", aliases: [], region: "Cáucaso y Anatolia", capital: "Ereván", cities: [] },
];

const BY_ID = new Map(COUNTRIES.map((country) => [country.id, country]));

export function getCountry(id: string): Country {
  const country = BY_ID.get(id);
  if (!country) throw new Error(`País ${id} no existe`);
  return country;
}

export function countriesIn(region: string): Country[] {
  if (region === "todas") return COUNTRIES;
  return COUNTRIES.filter((country) => country.region === region);
}

function keysOf(value: string): string[] {
  const folded = fold(value);
  const tight = foldTight(value);
  return folded === tight ? [folded] : [folded, tight];
}

export function acceptedCountryKeys(country: Country): string[] {
  const keys = new Set<string>();
  for (const label of [country.name, ...country.aliases]) {
    for (const key of keysOf(label)) {
      if (key) keys.add(key);
    }
  }
  return [...keys];
}

export function countryClueSpoils(clue: string, country: Country): boolean {
  const haystack = fold(clue);
  return acceptedCountryKeys(country).some((key) => key.length >= 4 && haystack.includes(key));
}

export function countryQuestions(country: Country): EuropeQuestion[] {
  const questions: EuropeQuestion[] = [];
  if (!countryClueSpoils(country.capital, country)) {
    questions.push({
      countryId: country.id,
      kind: "capital",
      prompt: `¿Qué país tiene como capital ${country.capital}?`,
    });
  }
  for (const city of country.cities) {
    if (countryClueSpoils(city, country)) continue;
    questions.push({
      countryId: country.id,
      kind: "ciudad",
      prompt: `¿En qué país está ${city}?`,
    });
  }
  if (country.fact && !countryClueSpoils(country.fact, country)) {
    questions.push({ countryId: country.id, kind: "dato", prompt: country.fact });
  }
  return questions;
}

export function countryMapQuestion(country: Country): EuropeQuestion {
  return { countryId: country.id, kind: "mapa", prompt: "Escribe el nombre del país marcado." };
}

export function countryHangmanClue(country: Country): string {
  const question = countryQuestions(country)[0];
  if (!question) throw new Error(`Sin pista para ${country.name}`);
  return question.prompt;
}

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  return copy;
}

function spread(items: EuropeQuestion[]): EuropeQuestion[] {
  const list = [...items];
  for (let index = 1; index < list.length; index += 1) {
    if (list[index].countryId !== list[index - 1].countryId) continue;
    const swap = list.findIndex((item, itemIndex) => itemIndex > index && item.countryId !== list[index - 1].countryId);
    if (swap > index) [list[index], list[swap]] = [list[swap], list[index]];
  }
  return list;
}

export function planEurope(input: {
  region: string;
  ids?: readonly string[];
  mode: "text" | "map";
  seed: number;
  count?: number;
}): EuropeQuestion[] {
  const pool = input.ids ? input.ids.map((id) => getCountry(id)) : countriesIn(input.region);
  const random = mulberry32(input.seed);
  const questions =
    input.mode === "map"
      ? pool.map((country) => countryMapQuestion(country))
      : pool.map((country) => {
          const options = countryQuestions(country);
          return options[Math.floor(random() * options.length)];
        });
  const count = input.count ?? questions.length;
  return spread(shuffle(questions, random).slice(0, Math.min(count, questions.length)));
}

export function gradeCountry(raw: string, country: Country): Grade {
  const folded = fold(raw);
  if (!folded) return { kind: "no" };
  const accepted = acceptedCountryKeys(country);
  if (accepted.includes(folded)) {
    const canonical = new Set(keysOf(country.name));
    const alias = country.aliases.find((label) => keysOf(label).includes(folded)) ?? null;
    return { kind: "ok", alias: canonical.has(folded) ? null : alias };
  }
  const other = COUNTRIES.find((item) => item.id !== country.id && acceptedCountryKeys(item).includes(folded));
  if (other) return { kind: "other", otherId: other.id };
  const distance = Math.min(...accepted.map((key) => levenshtein(key, folded)));
  if (distance === 1 && folded.length > 3) return { kind: "close" };
  return { kind: "no" };
}
