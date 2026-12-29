import { esc } from "./escape";

export const TERM_ZONE = "America/Bogota";
export const TERM_NOTE = "Fechas si pagas hoy";

export type TimelineOption = { value: string; label: string; months: number; detail?: string };

export type TimelineStop = TimelineOption & { date: string; spoken: string; at: number };

const SHORT = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const LONG = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const MIN_GAP = 1 / 3;

export function termEnd(start: Date, months: number): Date {
  const end = new Date(start.getTime());
  const day = end.getUTCDate();
  end.setUTCMonth(end.getUTCMonth() + months);
  if (end.getUTCDate() !== day) end.setUTCDate(0);
  return end;
}

function zoned(date: Date): { day: number; month: number; year: number } {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: TERM_ZONE, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date);
  const read = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  return { day: read("day"), month: read("month"), year: read("year") };
}

export function shortDate(date: Date): string {
  const { day, month, year } = zoned(date);
  return `${day} ${SHORT[month - 1]} ${year}`;
}

export function longDate(date: Date): string {
  const { day, month, year } = zoned(date);
  return `${day} de ${LONG[month - 1]} de ${year}`;
}

export function timelineStops(options: readonly TimelineOption[], start: Date): TimelineStop[] {
  const sorted = [...options].sort((a, b) => a.months - b.months);
  const longest = sorted[sorted.length - 1]?.months ?? 1;
  const crowded = sorted.some((option, at) => (option.months - (sorted[at - 1]?.months ?? 0)) / longest < MIN_GAP);
  return sorted.map((option, at) => {
    const end = termEnd(start, option.months);
    return {
      ...option,
      date: shortDate(end),
      spoken: `${option.label}, hasta el ${longDate(end)}`,
      at: crowded ? (at + 1) / sorted.length : option.months / longest,
    };
  });
}

export type TimelineProps = {
  attribute: string;
  label: string;
  selected: string;
  options: readonly TimelineOption[];
  start?: Date;
  startLabel?: string;
};

export function termTimeline({ attribute, label, selected, options, start = new Date(), startLabel = "Hoy" }: TimelineProps): string {
  const stops = timelineStops(options, start);
  const current = stops.find((stop) => stop.value === selected) ?? stops[0];
  if (!current) return "";
  const buttons = stops
    .map((stop) => {
      const spoken = stop.detail ? `${stop.spoken}, ${stop.detail}` : stop.spoken;
      const state = `${stop.at < current.at ? " is-past" : ""}${stop.at === 1 ? " is-end" : ""}`;
      const detail = stop.detail ? `<small>${esc(stop.detail)}</small>` : "";
      return `<button type="button" role="radio" class="term-stop${state}" style="--at:${stop.at}" aria-checked="${stop === current}" aria-label="${esc(spoken)}" tabindex="${stop === current ? 0 : -1}" ${attribute}="${esc(stop.value)}"><i></i><b>${esc(stop.label)}</b><span>${esc(stop.date)}</span>${detail}</button>`;
    })
    .join("");
  const tall = stops.some((stop) => stop.detail) ? " has-detail" : "";
  return `<div class="term-timeline${tall}" role="radiogroup" aria-label="${esc(label)}" style="--fill:${current.at}"><div class="term-origin" aria-hidden="true"><i></i><b>${esc(startLabel)}</b><span>${esc(shortDate(start))}</span></div>${buttons}</div>`;
}
