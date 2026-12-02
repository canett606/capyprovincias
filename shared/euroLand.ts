import { fold, levenshtein, mulberry32 } from "./normalize";
import type { Grade } from "./questions";

export type EuroTopic = "rios" | "montes";

export type EuroRiver = {
  id: string;
  name: string;
  aliases: string[];
  clue: string;
  where: string;
  major: boolean;
  d: string;
};

export type EuroRange = {
  id: string;
  name: string;
  aliases: string[];
  clue: string;
  where: string;
  /** Rojo en la ficha de clase, o verde. */
  tone: "rojo" | "verde";
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  rotate: number;
};

function course(points: ReadonlyArray<readonly [number, number]>): string {
  return points.map(([x, y], index) => `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");
}

/** Ríos del mapa de Europa. El trazado es propio, encima del contorno de los países. */
export const EURO_RIVERS: readonly EuroRiver[] = [
  {
    id: "shannon",
    name: "Shannon",
    aliases: [],
    clue: "Cruza Irlanda de este a oeste y llega al Atlántico.",
    where: "Irlanda.",
    major: false,
    d: course([
      [96, 146],
      [90, 150],
      [84, 154],
      [78, 156],
    ]),
  },
  {
    id: "tamesis",
    name: "Támesis",
    aliases: ["Thames"],
    clue: "Pasa por Londres y llega al mar del Norte.",
    where: "Sur de Gran Bretaña.",
    major: false,
    d: course([
      [108, 154],
      [116, 152],
      [124, 153],
    ]),
  },
  {
    id: "sena",
    name: "Sena",
    aliases: ["Seine"],
    clue: "Pasa por París y llega al canal de la Mancha.",
    where: "Norte de Francia.",
    major: true,
    d: course([
      [156, 170],
      [148, 166],
      [140, 162],
      [132, 158],
    ]),
  },
  {
    id: "loira",
    name: "Loira",
    aliases: ["Loire"],
    clue: "Recorre Francia de este a oeste y sale al Atlántico.",
    where: "Centro de Francia.",
    major: true,
    d: course([
      [156, 178],
      [142, 176],
      [128, 176],
      [114, 174],
      [106, 172],
    ]),
  },
  {
    id: "garona",
    name: "Garona",
    aliases: ["Garonne"],
    clue: "Baja hacia el Atlántico por el suroeste de Francia.",
    where: "Del lado francés de la frontera con España hasta el oeste.",
    major: false,
    d: course([
      [132, 194],
      [122, 188],
      [112, 184],
      [104, 180],
    ]),
  },
  {
    id: "duero",
    name: "Duero",
    aliases: ["Douro"],
    clue: "Cruza la meseta norte de España y sigue por Portugal.",
    where: "Norte de la península.",
    major: true,
    d: course([
      [138, 201],
      [122, 200],
      [106, 202],
      [92, 204],
      [84, 206],
    ]),
  },
  {
    id: "tajo",
    name: "Tajo",
    aliases: ["Tejo"],
    clue: "Cruza el centro de España y llega al Atlántico en Lisboa.",
    where: "Centro de la península.",
    major: true,
    d: course([
      [140, 209],
      [122, 210],
      [104, 212],
      [90, 214],
    ]),
  },
  {
    id: "guadiana",
    name: "Guadiana",
    aliases: [],
    clue: "Hace de frontera entre España y Portugal y llega al Atlántico.",
    where: "Sur de la península.",
    major: false,
    d: course([
      [136, 216],
      [118, 218],
      [100, 220],
      [88, 221],
    ]),
  },
  {
    id: "guadalquivir",
    name: "Guadalquivir",
    aliases: [],
    clue: "Pasa por Córdoba y Sevilla y sale al Atlántico.",
    where: "Andalucía.",
    major: true,
    d: course([
      [140, 222],
      [122, 224],
      [106, 225],
      [94, 223],
    ]),
  },
  {
    id: "rin",
    name: "Rin",
    aliases: ["Rhine"],
    clue: "Nace en la alta montaña, cruza Alemania y llega al mar del Norte.",
    where: "De Suiza a los Países Bajos.",
    major: true,
    d: course([
      [160, 178],
      [158, 168],
      [154, 158],
      [148, 150],
    ]),
  },
  {
    id: "elba",
    name: "Elba",
    aliases: ["Elbe"],
    clue: "Sale de Chequia, cruza Alemania y llega al mar del Norte.",
    where: "Chequia y norte de Alemania.",
    major: false,
    d: course([
      [194, 166],
      [186, 158],
      [178, 150],
      [172, 144],
    ]),
  },
  {
    id: "oder",
    name: "Oder",
    aliases: ["Odra"],
    clue: "Separa Polonia y Alemania y llega al Báltico.",
    where: "Frontera de Polonia con Alemania.",
    major: false,
    d: course([
      [198, 168],
      [202, 158],
      [208, 148],
    ]),
  },
  {
    id: "vistula",
    name: "Vístula",
    aliases: ["Vistula"],
    clue: "Cruza Polonia de sur a norte y llega al Báltico.",
    where: "Polonia.",
    major: true,
    d: course([
      [210, 170],
      [216, 160],
      [220, 150],
      [224, 144],
    ]),
  },
  {
    id: "dnieper",
    name: "Dniéper",
    aliases: ["Dnieper", "Dnipro"],
    clue: "Cruza Ucrania de norte a sur y llega al mar Negro.",
    where: "Ucrania.",
    major: true,
    d: course([
      [252, 148],
      [254, 162],
      [252, 176],
      [248, 190],
    ]),
  },
  {
    id: "dniester",
    name: "Dniéster",
    aliases: ["Dniester", "Nistru"],
    clue: "Pasa entre Ucrania y Moldavia y llega al mar Negro.",
    where: "Oeste de Ucrania.",
    major: false,
    d: course([
      [228, 164],
      [230, 174],
      [232, 186],
    ]),
  },
  {
    id: "danubio",
    name: "Danubio",
    aliases: ["Danube"],
    clue: "Atraviesa el centro de Europa, de Alemania hasta el mar Negro.",
    where: "Alemania, Austria, Hungría, Serbia y Rumanía.",
    major: true,
    d: course([
      [166, 172],
      [180, 174],
      [196, 176],
      [212, 180],
      [226, 184],
      [240, 188],
      [250, 192],
    ]),
  },
  {
    id: "po",
    name: "Po",
    aliases: [],
    clue: "Recorre el norte de Italia y llega al Adriático.",
    where: "Llanura del norte de Italia.",
    major: true,
    d: course([
      [158, 180],
      [170, 179],
      [182, 182],
      [190, 184],
    ]),
  },
  {
    id: "rodano",
    name: "Ródano",
    aliases: ["Rhone", "Ródano"],
    clue: "Baja por el este de Francia y llega al Mediterráneo.",
    where: "Este de Francia.",
    major: true,
    d: course([
      [160, 176],
      [156, 186],
      [154, 194],
      [156, 200],
    ]),
  },
  {
    id: "ebro",
    name: "Ebro",
    aliases: [],
    clue: "Cruza el norte de España y llega al Mediterráneo.",
    where: "Norte de España.",
    major: true,
    d: course([
      [108, 198],
      [120, 196],
      [132, 198],
    ]),
  },
  {
    id: "tiber",
    name: "Tíber",
    aliases: ["Tiber"],
    clue: "Pasa por Roma y llega al Mediterráneo.",
    where: "Centro de Italia.",
    major: false,
    d: course([
      [174, 190],
      [172, 198],
      [170, 206],
    ]),
  },
  {
    id: "glama",
    name: "Glama",
    aliases: ["Glomma"],
    clue: "Es el más largo de Noruega y baja hacia el sur.",
    where: "Sur de Noruega.",
    major: false,
    d: course([
      [192, 88],
      [186, 100],
      [180, 112],
      [176, 122],
    ]),
  },
  {
    id: "ume",
    name: "Ume",
    aliases: ["Umeälven"],
    clue: "Cruza el norte de Suecia y llega al Báltico.",
    where: "Norte de Suecia.",
    major: false,
    d: course([
      [184, 98],
      [194, 100],
      [206, 104],
    ]),
  },
  {
    id: "torne",
    name: "Torne",
    aliases: ["Torneälven"],
    clue: "Hace de frontera entre Suecia y Finlandia.",
    where: "Norte, entre Suecia y Finlandia.",
    major: false,
    d: course([
      [214, 80],
      [218, 92],
      [222, 104],
    ]),
  },
  {
    id: "dvina-occidental",
    name: "Dvina Occidental",
    aliases: ["Daugava", "Dvina del Oeste"],
    clue: "Cruza el norte de Bielorrusia y Letonia y llega al Báltico.",
    where: "De Bielorrusia a Letonia.",
    major: false,
    d: course([
      [250, 146],
      [240, 140],
      [230, 134],
      [222, 130],
    ]),
  },
  {
    id: "dvina-septentrional",
    name: "Dvina Septentrional",
    aliases: ["Dvina del Norte", "Dvina Septentrional"],
    clue: "Baja por el norte de Rusia hacia el mar Blanco.",
    where: "Norte de Rusia.",
    major: false,
    d: course([
      [292, 118],
      [284, 104],
      [276, 90],
    ]),
  },
  {
    id: "pechora",
    name: "Pechora",
    aliases: [],
    clue: "Recorre el noreste de Rusia y llega al océano Ártico.",
    where: "Noreste de Rusia.",
    major: false,
    d: course([
      [318, 112],
      [328, 98],
      [334, 84],
    ]),
  },
  {
    id: "volga",
    name: "Volga",
    aliases: [],
    clue: "Es el más largo de Europa y cruza Rusia hasta el mar Caspio.",
    where: "Rusia, hacia el sureste.",
    major: true,
    d: course([
      [268, 138],
      [286, 150],
      [304, 164],
      [322, 178],
    ]),
  },
  {
    id: "ural",
    name: "Ural",
    aliases: ["Río Ural"],
    clue: "Baja por el este de Rusia hasta el mar Caspio.",
    where: "Este de Rusia.",
    major: false,
    d: course([
      [338, 148],
      [346, 164],
      [352, 178],
    ]),
  },
];

/** Montes marcados en el mapa de Europa. Las formas son propias. */
export const EURO_RANGES: readonly EuroRange[] = [
  {
    id: "alpes-escandinavos",
    name: "Alpes Escandinavos",
    aliases: ["Escandes"],
    clue: "Siguen la costa montañosa de Noruega, de norte a sur.",
    where: "Península escandinava.",
    tone: "rojo",
    cx: 198,
    cy: 100,
    rx: 46,
    ry: 8,
    rotate: -38,
  },
  {
    id: "urales",
    name: "Montes Urales",
    aliases: ["Urales"],
    clue: "Forman una línea de norte a sur en el este de Rusia.",
    where: "Este de Rusia.",
    tone: "rojo",
    cx: 340,
    cy: 128,
    rx: 7,
    ry: 40,
    rotate: 8,
  },
  {
    id: "carpatos",
    name: "Cárpatos",
    aliases: ["Montes Cárpatos"],
    clue: "Dibujan un arco por Eslovaquia, Ucrania y Rumanía.",
    where: "Europa central y oriental.",
    tone: "rojo",
    cx: 222,
    cy: 176,
    rx: 28,
    ry: 8,
    rotate: 18,
  },
  {
    id: "alpes",
    name: "Alpes",
    aliases: [],
    clue: "Es la cordillera más alta del oeste, entre Francia, Suiza, Italia y Austria.",
    where: "Centro del oeste de Europa.",
    tone: "rojo",
    cx: 168,
    cy: 176,
    rx: 22,
    ry: 7,
    rotate: -12,
  },
  {
    id: "pirineos",
    name: "Pirineos",
    aliases: ["Los Pirineos", "Pirineo"],
    clue: "Separan España y Francia, de oeste a este.",
    where: "Norte de la península.",
    tone: "rojo",
    cx: 122,
    cy: 194,
    rx: 20,
    ry: 5,
    rotate: -6,
  },
  {
    id: "caucaso",
    name: "Cáucaso",
    aliases: ["Montes del Cáucaso"],
    clue: "Están entre el mar Negro y el mar Caspio.",
    where: "Georgia y alrededores.",
    tone: "rojo",
    cx: 308,
    cy: 196,
    rx: 22,
    ry: 5,
    rotate: 6,
  },
  {
    id: "beticos",
    name: "Béticos",
    aliases: ["Sistemas Béticos", "Cordilleras Béticas"],
    clue: "Ocupan el sur de España, hacia el Mediterráneo.",
    where: "Sur de España.",
    tone: "verde",
    cx: 116,
    cy: 220,
    rx: 18,
    ry: 5,
    rotate: -14,
  },
  {
    id: "dinaricos",
    name: "Alpes Dináricos",
    aliases: ["Dináricos"],
    clue: "Siguen la costa este del Adriático.",
    where: "Croacia y los Balcanes.",
    tone: "verde",
    cx: 198,
    cy: 196,
    rx: 18,
    ry: 6,
    rotate: 58,
  },
];

export const EURO_FRAME = { x: 8, y: 62, w: 424, h: 176 };

function keysOf(value: string): string[] {
  const folded = fold(value);
  const tight = folded.replace(/ /g, "");
  return folded === tight ? [folded] : [folded, tight];
}

function answerKey(raw: string): string {
  return fold(raw)
    .replace(/^(?:los |las |el |la |rio |rios |montes |monte |cordillera |cordilleras )+/, "")
    .trim();
}

export function getEuroRiver(id: string): EuroRiver {
  const river = EURO_RIVERS.find((item) => item.id === id);
  if (!river) throw new Error(`Río europeo desconocido: ${id}`);
  return river;
}

export function getEuroRange(id: string): EuroRange {
  const range = EURO_RANGES.find((item) => item.id === id);
  if (!range) throw new Error(`Monte europeo desconocido: ${id}`);
  return range;
}

export function euroName(topic: EuroTopic, id: string): string {
  return topic === "rios" ? getEuroRiver(id).name : getEuroRange(id).name;
}

export function acceptedEuroRiverKeys(river: EuroRiver): string[] {
  const keys = new Set<string>();
  for (const label of [river.name, ...river.aliases]) {
    for (const key of keysOf(label)) {
      if (key) keys.add(key);
    }
  }
  return [...keys];
}

export function acceptedEuroRangeKeys(range: EuroRange): string[] {
  const keys = new Set<string>();
  for (const label of [range.name, ...range.aliases]) {
    for (const key of keysOf(label)) {
      if (key) keys.add(key);
    }
  }
  return [...keys];
}

export function euroRiverClueSpoils(river: EuroRiver): boolean {
  const haystack = fold(river.clue);
  return acceptedEuroRiverKeys(river).some((key) => key.length >= 4 && haystack.includes(key));
}

export function euroRangeClueSpoils(range: EuroRange): boolean {
  const haystack = fold(range.clue);
  return acceptedEuroRangeKeys(range).some((key) => key.length >= 4 && haystack.includes(key));
}

export function gradeEuroRiver(raw: string, river: EuroRiver): Grade {
  const folded = answerKey(raw);
  if (!folded) return { kind: "no" };
  const accepted = acceptedEuroRiverKeys(river);
  if (accepted.includes(folded)) {
    const canonical = new Set(keysOf(river.name));
    const alias = river.aliases.find((label) => keysOf(label).includes(folded)) ?? null;
    return { kind: "ok", alias: canonical.has(folded) ? null : alias };
  }
  const other = EURO_RIVERS.find((item) => item.id !== river.id && acceptedEuroRiverKeys(item).includes(folded));
  if (other) return { kind: "other", otherId: other.id };
  const distance = Math.min(...accepted.map((key) => levenshtein(key, folded)));
  if (distance === 1) return { kind: "close" };
  return { kind: "no" };
}

export function gradeEuroRange(raw: string, range: EuroRange): Grade {
  const folded = answerKey(raw);
  if (!folded) return { kind: "no" };
  const accepted = acceptedEuroRangeKeys(range);
  if (accepted.includes(folded)) {
    const canonical = new Set(keysOf(range.name));
    const alias = range.aliases.find((label) => keysOf(label).includes(folded)) ?? null;
    return { kind: "ok", alias: canonical.has(folded) ? null : alias };
  }
  const other = EURO_RANGES.find((item) => item.id !== range.id && acceptedEuroRangeKeys(item).includes(folded));
  if (other) return { kind: "other", otherId: other.id };
  const distance = Math.min(...accepted.map((key) => levenshtein(key, folded)));
  if (distance === 1) return { kind: "close" };
  return { kind: "no" };
}

function shuffle<T>(items: readonly T[], seed: number): T[] {
  const copy = [...items];
  const random = mulberry32(seed);
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  return copy;
}

export function planEuroRivers(input: { ids?: readonly string[]; seed: number; count?: number }): EuroRiver[] {
  const pool = input.ids ? input.ids.flatMap((id) => EURO_RIVERS.filter((river) => river.id === id)) : [...EURO_RIVERS];
  const count = input.count ?? pool.length;
  return shuffle(pool, input.seed).slice(0, Math.min(count, pool.length));
}

export function planEuroRanges(input: { ids?: readonly string[]; seed: number; count?: number }): EuroRange[] {
  const pool = input.ids ? input.ids.flatMap((id) => EURO_RANGES.filter((range) => range.id === id)) : [...EURO_RANGES];
  const count = input.count ?? pool.length;
  return shuffle(pool, input.seed).slice(0, Math.min(count, pool.length));
}

export function euroPoints(d: string): { x: number; y: number }[] {
  const points: { x: number; y: number }[] = [];
  const pattern = /[ML]\s*(-?\d+\.?\d*)\s+(-?\d+\.?\d*)/g;
  let match = pattern.exec(d);
  while (match) {
    points.push({ x: Number(match[1]), y: Number(match[2]) });
    match = pattern.exec(d);
  }
  return points;
}
