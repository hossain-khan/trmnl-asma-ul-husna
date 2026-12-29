import ummah from "../../resources/names-data/ummah-99-names.json";
import corrections from "../../resources/names-data/reviewed-corrections.json";
import { revision } from "../../assets/generated/manifest.json";
import type { FrameShape, NameOrder, NameSchedule, PluginInstallation, UserPreferences } from "./trmnl/types.js";
import { DEFAULT_PREFERENCES } from "./trmnl/types.js";

export const NAMES = ummah.data.names.map((entry) => ({
  ...entry,
  ...(corrections as Record<string, Partial<Omit<typeof entry, "number">>>)[entry.number],
}));

export const PATTERNS = [
  { id: "zellij", label: "Andalusian Rub el Hizb" },
  { id: "girih", label: "Persian girih" },
  { id: "rosette", label: "Quranic shamsa" },
  { id: "strapwork", label: "Interlaced strapwork" },
] as const;
export type Pattern = (typeof PATTERNS)[number]["id"];

export const MIHRAB_STYLES = [
  { id: "arabesque", label: "Arabesque stepped" },
  { id: "minimalist", label: "Minimalist chamfered" },
  { id: "celestial", label: "Celestial curved" },
  { id: "zellige", label: "Moroccan zellige" },
] as const;
export type MihrabStyle = (typeof MIHRAB_STYLES)[number]["id"];

export const LETTERING_STYLES = [
  { id: "thuluth", label: "Thuluth calligraphy" },
  { id: "naskh", label: "Naskh (Amiri)" },
] as const;
export type LetteringStyle = (typeof LETTERING_STYLES)[number]["id"];

const MS_PER_DAY = 86_400_000;

export function localDay(now: number, zone: string, utcOffset: number): number {
  if (zone) {
    try {
      const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: zone, year: "numeric", month: "numeric", day: "numeric",
      }).formatToParts(now);
      const get = (type: Intl.DateTimeFormatPartTypes) =>
        Number(parts.find((part) => part.type === type)?.value);
      return Date.UTC(get("year"), get("month") - 1, get("day")) / MS_PER_DAY;
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
    }
  }
  const seconds = Number.isFinite(utcOffset) && Math.abs(utcOffset) <= 86_400 ? utcOffset : 0;
  return Math.floor((now + seconds * 1000) / MS_PER_DAY);
}

export function isFrameShape(value: unknown): value is FrameShape {
  return value === "medallion" || value === "rectangular" || value === "mihrab";
}

export function isMihrabStyle(value: unknown): value is MihrabStyle {
  return MIHRAB_STYLES.some(({ id }) => id === value);
}

export function isLetteringStyle(value: unknown): value is LetteringStyle {
  return LETTERING_STYLES.some(({ id }) => id === value);
}

export function preferencesFor(installation: PluginInstallation): UserPreferences {
  const saved = installation.preferences;
  return {
    pattern: PATTERNS.some(({ id }) => id === saved?.pattern) ? saved.pattern : "rotate",
    frameShape: isFrameShape(saved?.frameShape) ? saved.frameShape : DEFAULT_PREFERENCES.frameShape,
    mihrabStyle: isMihrabStyle(saved?.mihrabStyle) ? saved.mihrabStyle : "rotate",
    letteringStyle: isLetteringStyle(saved?.letteringStyle) ? saved.letteringStyle : DEFAULT_PREFERENCES.letteringStyle,
    showTransliteration: saved?.showTransliteration ?? DEFAULT_PREFERENCES.showTransliteration,
    showEnglish: saved?.showEnglish ?? DEFAULT_PREFERENCES.showEnglish,
    showExplanation: saved?.showExplanation ?? DEFAULT_PREFERENCES.showExplanation,
  };
}

export function scheduleFor(installation: PluginInstallation): NameSchedule {
  return installation.schedule ?? {
    startDay: localDay(Date.parse(installation.installedAt), installation.timeZoneIana, installation.utcOffset),
    seed: installation.userUuid ?? "preview",
    baseOrder: "shuffle",
    changes: [],
  };
}

function shuffled(names: number[], seed: string): number[] {
  // FNV-1a seeds Mulberry32. The shuffle is reproducible and has no security role.
  let state = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    state = Math.imul(state ^ seed.charCodeAt(i), 16777619);
  }
  for (let i = names.length - 1; i > 0; i--) {
    state = (state + 0x6D2B79F5) | 0;
    let value = Math.imul(state ^ (state >>> 15), state | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    const index = Math.floor(((value ^ (value >>> 14)) >>> 0) / 2 ** 32 * (i + 1));
    [names[i], names[index]] = [names[index]!, names[i]!];
  }
  return names;
}

function orderNames(order: NameOrder, numbers: number[], seed: string): number[] {
  return order === "canonical" ? numbers.sort((a, b) => a - b) : shuffled(numbers, seed);
}

function buildCycle(schedule: NameSchedule, cycle: number, offset: number, previousLast?: number) {
  const firstDay = cycle * NAMES.length;
  let order = schedule.changes.findLast((change) => change.day <= firstDay)?.order ?? schedule.baseOrder;
  let numbers = orderNames(order, NAMES.map(({ number }) => number), `${schedule.seed}:${cycle}:0`);
  if (order === "shuffle" && numbers[0] === previousLast) {
    [numbers[0], numbers[1]] = [numbers[1]!, numbers[0]!];
  }
  for (const change of schedule.changes) {
    if (change.day <= firstDay || change.day > firstDay + offset || change.order === order) continue;
    order = change.order;
    const split = change.day - firstDay;
    numbers = numbers.slice(0, split).concat(
      orderNames(order, numbers.slice(split), `${schedule.seed}:${cycle}:${split}`),
    );
  }
  return numbers;
}

export function scheduleOrder(installation: PluginInstallation, order: NameOrder, now: number): NameSchedule {
  const schedule = scheduleFor(installation);
  const day = Math.max(0, localDay(now, installation.timeZoneIana, installation.utcOffset) - schedule.startDay);
  const effectiveDay = day + 1;
  const changes = schedule.changes.filter((change) => change.day < effectiveDay);
  if ((changes.at(-1)?.order ?? schedule.baseOrder) !== order) changes.push({ day: effectiveDay, order });
  return { ...schedule, changes };
}

export function dailyName(installation: PluginInstallation, now: number) {
  const schedule = scheduleFor(installation);
  const day = Math.max(0, localDay(now, installation.timeZoneIana, installation.utcOffset) - schedule.startDay);
  const cycle = Math.floor(day / NAMES.length);
  const offset = day % NAMES.length;
  // A boundary swap can only affect the first two positions. An order change at
  // slot 1 needs the real prefix, so replay affected cycles in calendar order.
  let last: number | undefined;
  for (let index = 0; index < cycle; index++) {
    last = buildCycle(schedule, index, NAMES.length - 1, last).at(-1);
  }
  const number = buildCycle(schedule, cycle, offset, last)[offset]!;
  const preferences = preferencesFor(installation);
  const rotatingPattern = PATTERNS[(day + cycle) % PATTERNS.length]!.id;
  const rotatingMihrabStyle = MIHRAB_STYLES[(day + cycle) % MIHRAB_STYLES.length]!.id;
  return {
    entry: NAMES[number - 1]!,
    rotatingPattern,
    pattern: preferences.pattern === "rotate"
      ? rotatingPattern
      : preferences.pattern,
    rotatingMihrabStyle,
    mihrabStyle: !preferences.mihrabStyle || preferences.mihrabStyle === "rotate"
      ? rotatingMihrabStyle
      : preferences.mihrabStyle,
    preferences,
    requestedOrder: schedule.changes.at(-1)?.order ?? schedule.baseOrder,
    pendingOrder: schedule.changes.find((change) => change.day === day + 1)?.order,
  };
}

export type ArtSize = "regular" | "compact";

export function nameArtworkPath(
  number: number,
  style: Pattern | "lettering",
  size: ArtSize,
  letteringStyle: LetteringStyle = "naskh",
): string {
  // A correction changes the name's URL without rebuilding any image assets.
  let spellingHash = 2166136261;
  for (const letter of NAMES[number - 1]!.arabic) {
    spellingHash = Math.imul(spellingHash ^ letter.codePointAt(0)!, 16777619);
  }
  const scriptPrefix = letteringStyle === "thuluth" ? "thuluth/" : "";
  return `/art/${scriptPrefix}${style}/${number}-${size}.svg?v=1-${revision}-${(spellingHash >>> 0).toString(16)}`;
}

export function artworkPath(
  number: number,
  pattern: Pattern,
  size: ArtSize,
  letteringStyle: LetteringStyle = "naskh",
): string {
  return nameArtworkPath(number, pattern, size, letteringStyle);
}

export function letteringPath(
  number: number,
  size: ArtSize,
  letteringStyle: LetteringStyle = "naskh",
): string {
  return nameArtworkPath(number, "lettering", size, letteringStyle);
}

export const BORDER_VERSION = "2";
export const FRAME_VIEWS = ["full", "half_horizontal", "half_vertical", "quadrant"] as const;

export function borderPath(
  pattern: Pattern,
  profile: "og" | "x" | "frame",
  orientation: "landscape" | "portrait",
  view: (typeof FRAME_VIEWS)[number],
): string {
  return `/art/borders/${pattern}/${profile}-${orientation}-${view}.svg?v=${BORDER_VERSION}`;
}

export function mihrabPath(
  style: MihrabStyle,
  profile: "og" | "x" | "frame",
  orientation: "landscape" | "portrait",
): string {
  return `/art/borders/mihrab/${style}-${profile}-${orientation}-full.svg?v=${BORDER_VERSION}`;
}
