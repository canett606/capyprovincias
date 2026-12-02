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
  d: string;
};

/** Curva suave para que el río no sea una recta. */
function course(points: ReadonlyArray<readonly [number, number]>): string {
  const spots = points.map(([x, y]) => ({ x, y }));
  let d = `M${spots[0].x.toFixed(1)} ${spots[0].y.toFixed(1)}`;
  for (let index = 0; index < spots.length - 1; index += 1) {
    const prev = spots[index - 1] ?? spots[index];
    const current = spots[index];
    const next = spots[index + 1];
    const after = spots[index + 2] ?? next;
    const c1x = current.x + (next.x - prev.x) / 6;
    const c1y = current.y + (next.y - prev.y) / 6;
    const c2x = next.x - (after.x - current.x) / 6;
    const c2y = next.y - (after.y - current.y) / 6;
    d += `C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${next.x.toFixed(1)} ${next.y.toFixed(1)}`;
  }
  return d;
}

/** Ríos del mapa de Europa. El trazado es propio, encima del contorno de los países. */
export const EURO_RIVERS: readonly EuroRiver[] = [
  { id: "shannon", name: "Shannon", aliases: [], clue: "Cruza Irlanda de este a oeste y llega al Atlántico.", where: "Irlanda.", major: false, d: course([[88, 148], [86, 152], [83, 155], [79, 157]]) },
  { id: "tamesis", name: "Támesis", aliases: ["Thames"], clue: "Pasa por Londres y llega al mar del Norte.", where: "Sur de Gran Bretaña.", major: false, d: course([[104, 158], [114, 156], [124, 154], [128, 152]]) },
  { id: "sena", name: "Sena", aliases: ["Seine"], clue: "Pasa por París y llega al canal de la Mancha.", where: "Norte de Francia.", major: true, d: course([[150, 174], [144, 170], [138, 166], [132, 162], [128, 158]]) },
  { id: "loira", name: "Loira", aliases: ["Loire"], clue: "Recorre Francia de este a oeste y sale al Atlántico.", where: "Centro de Francia.", major: true, d: course([[148, 184], [136, 180], [122, 176], [110, 174], [104, 172]]) },
  { id: "garona", name: "Garona", aliases: ["Garonne"], clue: "Baja hacia el Atlántico por el suroeste de Francia.", where: "Del lado francés de la frontera con España hasta el oeste.", major: false, d: course([[128, 192], [118, 186], [108, 180]]) },
  { id: "duero", name: "Duero", aliases: ["Douro"], clue: "Cruza la meseta norte de España y sigue por Portugal.", where: "Norte de la península.", major: true, d: course([[126, 200], [112, 201], [100, 203], [90, 205], [84, 206]]) },
  { id: "tajo", name: "Tajo", aliases: ["Tejo"], clue: "Cruza el centro de España y llega al Atlántico en Lisboa.", where: "Centro de la península.", major: true, d: course([[120, 208], [108, 210], [96, 212], [88, 214], [82, 215]]) },
  { id: "guadiana", name: "Guadiana", aliases: [], clue: "Hace de frontera entre España y Portugal y llega al Atlántico.", where: "Sur de la península.", major: false, d: course([[116, 214], [106, 216], [96, 218], [86, 220]]) },
  { id: "guadalquivir", name: "Guadalquivir", aliases: [], clue: "Pasa por Córdoba y Sevilla y sale al Atlántico.", where: "Andalucía.", major: true, d: course([[118, 216], [108, 220], [98, 222], [90, 220]]) },
  { id: "rin", name: "Rin", aliases: ["Rhine"], clue: "Nace en la alta montaña, cruza Alemania y llega al mar del Norte.", where: "De Suiza a los Países Bajos.", major: true, d: course([[158, 176], [154, 168], [152, 160], [148, 152], [144, 148]]) },
  { id: "elba", name: "Elba", aliases: ["Elbe"], clue: "Sale de Chequia, cruza Alemania y llega al mar del Norte.", where: "Chequia y norte de Alemania.", major: false, d: course([[190, 166], [182, 158], [174, 150], [168, 144]]) },
  { id: "oder", name: "Oder", aliases: ["Odra"], clue: "Separa Polonia y Alemania y llega al Báltico.", where: "Frontera de Polonia con Alemania.", major: false, d: course([[194, 166], [190, 158], [188, 150], [190, 145]]) },
  { id: "vistula", name: "Vístula", aliases: ["Vistula"], clue: "Cruza Polonia de sur a norte y llega al Báltico.", where: "Polonia.", major: true, d: course([[208, 166], [210, 158], [212, 150], [208, 146]]) },
  { id: "dnieper", name: "Dniéper", aliases: ["Dnieper", "Dnipro"], clue: "Cruza Ucrania de norte a sur y llega al mar Negro.", where: "Ucrania.", major: true, d: course([[262, 148], [256, 158], [252, 170], [248, 182], [246, 190]]) },
  { id: "dniester", name: "Dniéster", aliases: ["Dniester", "Nistru"], clue: "Pasa entre Ucrania y Moldavia y llega al mar Negro.", where: "Oeste de Ucrania.", major: false, d: course([[226, 166], [230, 169], [233, 171], [236, 172]]) },
  { id: "danubio", name: "Danubio", aliases: ["Danube"], clue: "Atraviesa el centro de Europa, de Alemania hasta el mar Negro.", where: "Alemania, Austria, Hungría, Serbia y Rumanía.", major: true, d: course([[164, 172], [176, 173], [186, 175], [200, 176], [208, 180], [210, 184], [222, 186], [236, 184], [248, 188]]) },
  { id: "po", name: "Po", aliases: [], clue: "Recorre el norte de Italia y llega al Adriático.", where: "Llanura del norte de Italia.", major: true, d: course([[170, 179], [174, 180], [178, 180], [180, 181]]) },
  { id: "rodano", name: "Ródano", aliases: ["Rhone"], clue: "Baja por el este de Francia y llega al Mediterráneo.", where: "Este de Francia.", major: true, d: course([[158, 177], [154, 180], [150, 186], [148, 195]]) },
  { id: "ebro", name: "Ebro", aliases: [], clue: "Cruza el norte de España y llega al Mediterráneo.", where: "Norte de España.", major: true, d: course([[108, 197], [120, 198], [130, 200]]) },
  { id: "tiber", name: "Tíber", aliases: ["Tiber"], clue: "Pasa por Roma y llega al Mediterráneo.", where: "Centro de Italia.", major: false, d: course([[174, 192], [172, 198], [170, 204]]) },
  { id: "glama", name: "Glama", aliases: ["Glomma"], clue: "Es el más largo de Noruega y baja hacia el sur.", where: "Sur de Noruega.", major: false, d: course([[176, 100], [172, 106], [168, 114], [164, 124]]) },
  { id: "ume", name: "Ume", aliases: ["Umeälven"], clue: "Cruza el norte de Suecia y llega al Báltico.", where: "Norte de Suecia.", major: false, d: course([[188, 100], [198, 102], [206, 104]]) },
  { id: "torne", name: "Torne", aliases: ["Torneälven"], clue: "Hace de frontera entre Suecia y Finlandia.", where: "Norte, entre Suecia y Finlandia.", major: false, d: course([[214, 86], [216, 96], [214, 108]]) },
  { id: "dvina-occidental", name: "Dvina Occidental", aliases: ["Daugava", "Dvina del Oeste"], clue: "Cruza el norte de Bielorrusia y Letonia y llega al Báltico.", where: "De Bielorrusia a Letonia.", major: false, d: course([[258, 150], [244, 144], [230, 136], [222, 130]]) },
  { id: "dvina-septentrional", name: "Dvina Septentrional", aliases: ["Dvina del Norte"], clue: "Baja por el norte de Rusia hacia el mar Blanco.", where: "Norte de Rusia.", major: false, d: course([[290, 118], [282, 104], [274, 90]]) },
  { id: "pechora", name: "Pechora", aliases: [], clue: "Recorre el noreste de Rusia y llega al océano Ártico.", where: "Noreste de Rusia.", major: false, d: course([[318, 112], [328, 100], [336, 88]]) },
  { id: "volga", name: "Volga", aliases: [], clue: "Es el más largo de Europa y cruza Rusia hasta el mar Caspio.", where: "Rusia, hacia el sureste.", major: true, d: course([[266, 138], [278, 144], [292, 150], [306, 160], [316, 172], [322, 184]]) },
  { id: "ural", name: "Ural", aliases: ["Río Ural"], clue: "Baja por el este de Rusia hasta el mar Caspio.", where: "Este de Rusia.", major: false, d: course([[332, 148], [334, 156], [338, 166], [342, 176]]) },
];

/** Montes marcados en el mapa de Europa. La línea sigue la sierra, no es un óvalo suelto. */
export const EURO_RANGES: readonly EuroRange[] = [
  { id: "alpes-escandinavos", name: "Alpes Escandinavos", aliases: ["Escandes"], clue: "Siguen la costa montañosa de Noruega, de norte a sur.", where: "Península escandinava.", tone: "rojo", d: course([[228, 84], [190, 88], [184, 92], [178, 96], [172, 106], [168, 114], [164, 124]]) },
  { id: "urales", name: "Montes Urales", aliases: ["Urales"], clue: "Forman una línea de norte a sur en el este de Rusia.", where: "Este de Rusia.", tone: "rojo", d: course([[336, 96], [338, 116], [340, 132], [341, 148]]) },
  { id: "carpatos", name: "Cárpatos", aliases: ["Montes Cárpatos"], clue: "Dibujan un arco por Eslovaquia, Ucrania y Rumanía.", where: "Europa central y oriental.", tone: "rojo", d: course([[204, 168], [214, 168], [222, 172], [228, 175], [234, 180]]) },
  { id: "alpes", name: "Alpes", aliases: [], clue: "Es la cordillera más alta del oeste, entre Francia, Suiza, Italia y Austria.", where: "Centro del oeste de Europa.", tone: "rojo", d: course([[146, 182], [156, 178], [168, 176], [184, 174]]) },
  { id: "pirineos", name: "Pirineos", aliases: ["Los Pirineos", "Pirineo"], clue: "Separan España y Francia, de oeste a este.", where: "Norte de la península.", tone: "rojo", d: course([[114, 196], [122, 197], [130, 198]]) },
  { id: "caucaso", name: "Cáucaso", aliases: ["Montes del Cáucaso"], clue: "Están entre el mar Negro y el mar Caspio.", where: "Georgia y alrededores.", tone: "rojo", d: course([[300, 195], [308, 196], [318, 198]]) },
  { id: "beticos", name: "Béticos", aliases: ["Sistemas Béticos", "Cordilleras Béticas"], clue: "Ocupan el sur de España, hacia el Mediterráneo.", where: "Sur de España.", tone: "verde", d: course([[96, 220], [106, 222], [114, 218]]) },
  { id: "dinaricos", name: "Alpes Dináricos", aliases: ["Dináricos"], clue: "Siguen la costa este del Adriático.", where: "Croacia y los Balcanes.", tone: "verde", d: course([[186, 184], [194, 190], [202, 196], [208, 202]]) },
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
  const nums = [...d.matchAll(/-?\d+\.?\d*/g)].map((match) => Number(match[0]));
  const points: { x: number; y: number }[] = [];
  for (let index = 0; index + 1 < nums.length; index += 2) points.push({ x: nums[index], y: nums[index + 1] });
  return points;
}
