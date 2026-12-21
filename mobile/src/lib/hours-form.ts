import { formatTime, parseTime } from "@/lib/hours";
import type { VenueHours } from "@/types/models";

// Regras do formulário de horário do estabelecimento (funções puras).

/** Um dia no formulário. Os textos ficam como a pessoa digitou. */
export type DayForm = { weekday: number; isOpen: boolean; opensAt: string; closesAt: string };

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Segunda a domingo; dia sem horário começa fechado. */
export function toWeekForm(hours: VenueHours[]): DayForm[] {
  return [1, 2, 3, 4, 5, 6, 0].map((weekday) => {
    const day = hours.find((item) => item.weekday === weekday);
    return day
      ? { weekday, isOpen: true, opensAt: formatTime(parseTime(day.opensAt)), closesAt: formatTime(parseTime(day.closesAt)) }
      : { weekday, isOpen: false, opensAt: "", closesAt: "" };
  });
}

/** Só números e os dois-pontos no lugar: "1830" → "18:30". */
export function maskTime(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 4);
  return digits.length <= 2 ? digits : `${digits.slice(0, 2)}:${digits.slice(2)}`;
}

/** Fecha antes (ou na mesma hora) em que abre = fecha no dia seguinte. */
export function closesNextDay(day: DayForm): boolean {
  return TIME_PATTERN.test(day.opensAt) && TIME_PATTERN.test(day.closesAt) && parseTime(day.closesAt) <= parseTime(day.opensAt);
}

/** Copia o horário de um dia para todos os outros que estão abertos. */
export function copyToOpenDays(week: DayForm[], source: DayForm): DayForm[] {
  return week.map((day) => (day.isOpen ? { ...day, opensAt: source.opensAt, closesAt: source.closesAt } : day));
}

export type WeekResult = { ok: true; hours: VenueHours[] } | { ok: false; error: string };

export function validateWeek(week: DayForm[]): WeekResult {
  const open = week.filter((day) => day.isOpen);
  if (open.length === 0) return { ok: false, error: "Deixe pelo menos um dia aberto." };
  if (open.some((day) => !TIME_PATTERN.test(day.opensAt) || !TIME_PATTERN.test(day.closesAt))) {
    return { ok: false, error: "Confira os horários. Use o formato 18:00." };
  }
  return { ok: true, hours: open.map(({ weekday, opensAt, closesAt }) => ({ weekday, opensAt, closesAt })) };
}
