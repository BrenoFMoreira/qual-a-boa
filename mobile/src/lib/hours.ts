import type { VenueHours } from "@/types/models";

// Horários são de Belo Horizonte: UTC−3 fixo (o Brasil não tem horário de verão desde 2019).
const BH_OFFSET_MINUTES = -3 * 60;
const DAY = 24 * 60;
const WEEK = 7 * DAY;

/** Avisa "fechando" quando faltar até esse tempo. */
export const CLOSING_SOON_MINUTES = 60;

const WEEKDAY_NAMES = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const WEEKDAY_SHORT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export type OpeningStatus =
  | { state: "open"; message: string }
  | { state: "closing-soon"; message: string }
  | { state: "closed"; message: string };

/** "18:00:00" → minutos desde 0h. */
export function parseTime(value: string): number {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

/** Minutos → "18:00" (vira o dia: 1500 → "01:00"). */
export function formatTime(minutes: number): string {
  const inDay = ((minutes % DAY) + DAY) % DAY;
  const hours = Math.floor(inDay / 60);
  const mins = inDay % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

/** Momento da semana em BH, em minutos desde domingo 0h. */
function weekMinute(now: Date): number {
  const bh = new Date(now.getTime() + BH_OFFSET_MINUTES * 60_000);
  return bh.getUTCDay() * DAY + bh.getUTCHours() * 60 + bh.getUTCMinutes();
}

/** Intervalos [início, fim) na semana; fecha depois da meia-noite → passa para o dia seguinte. */
function toIntervals(hours: VenueHours[]): { start: number; end: number }[] {
  return hours.map((item) => {
    const opens = parseTime(item.opensAt);
    const closes = parseTime(item.closesAt);
    const start = item.weekday * DAY + opens;
    const duration = closes > opens ? closes - opens : closes + DAY - opens;
    return { start, end: start + duration };
  });
}

function describeDay(fromMinute: number, targetMinute: number): string {
  const days = Math.floor(targetMinute / DAY) - Math.floor(fromMinute / DAY);
  if (days === 0) return "hoje";
  if (days === 1) return "amanhã";
  return WEEKDAY_NAMES[Math.floor(targetMinute / DAY) % 7];
}

/** Aberto, fechando em breve ou fechado agora. null = horário não informado. */
export function getOpeningStatus(hours: VenueHours[] | undefined, now: Date): OpeningStatus | null {
  if (!hours || hours.length === 0) return null;
  const t = weekMinute(now);
  // Copia a semana anterior e a seguinte para cobrir sábado→domingo e "abre semana que vem".
  const intervals = toIntervals(hours).flatMap(({ start, end }) => [
    { start: start - WEEK, end: end - WEEK },
    { start, end },
    { start: start + WEEK, end: end + WEEK },
  ]);

  const current = intervals.find(({ start, end }) => start <= t && t < end);
  if (current) {
    const left = current.end - t;
    const closesAt = formatTime(current.end);
    if (left <= CLOSING_SOON_MINUTES) {
      return { state: "closing-soon", message: `Fecha em ${left} min (às ${closesAt})` };
    }
    return { state: "open", message: `Aberto agora · fecha às ${closesAt}` };
  }

  const next = intervals.filter(({ start }) => start > t).sort((a, b) => a.start - b.start)[0];
  return {
    state: "closed",
    message: `Fechado · abre ${describeDay(t, next.start)} às ${formatTime(next.start)}`,
  };
}

/** Fechado agora = não dá para postar (o servidor confere a mesma regra). Sem horário informado, não bloqueia. */
export function isClosedNow(hours: VenueHours[] | undefined, now: Date): boolean {
  return getOpeningStatus(hours, now)?.state === "closed";
}

/** Tabela da semana (segunda a domingo) para mostrar na página do local. */
export function getWeeklyHours(hours: VenueHours[]): { label: string; text: string }[] {
  return [1, 2, 3, 4, 5, 6, 0].map((weekday) => {
    const day = hours.find((item) => item.weekday === weekday);
    return {
      label: WEEKDAY_SHORT[weekday],
      text: day ? `${formatTime(parseTime(day.opensAt))} – ${formatTime(parseTime(day.closesAt))}` : "Fechado",
    };
  });
}

/** Dia da semana agora em BH (0 = domingo ... 6 = sábado). */
export function getBhWeekday(now: Date): number {
  return new Date(now.getTime() + BH_OFFSET_MINUTES * 60_000).getUTCDay();
}

export const WEEKDAY_LONG = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

/** "23:40": a hora de um momento, no relógio de BH. */
export function formatBhClock(date: Date): string {
  const bh = new Date(date.getTime() + BH_OFFSET_MINUTES * 60_000);
  return formatTime(bh.getUTCHours() * 60 + bh.getUTCMinutes());
}

/** "Sábado · 23:40": dia e hora agora em BH, para o topo do mapa. */
export function formatBhNow(now: Date): string {
  return `${WEEKDAY_LONG[getBhWeekday(now)]} · ${formatBhClock(now)}`;
}

/** "20/01/2027": a data de um momento, em BH. */
export function formatBhDate(date: Date): string {
  const bh = new Date(date.getTime() + BH_OFFSET_MINUTES * 60_000);
  return `${String(bh.getUTCDate()).padStart(2, "0")}/${String(bh.getUTCMonth() + 1).padStart(2, "0")}/${bh.getUTCFullYear()}`;
}
