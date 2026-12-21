import { formatBhClock, formatBhNow, formatTime, getBhWeekday, getOpeningStatus, getWeeklyHours, parseTime } from "@/lib/hours";
import type { VenueHours } from "@/types/models";

// Data em horário de BH (UTC−3). 2026-12-18 é sexta; 19 sábado; 20 domingo.
function bh(isoLocal: string): Date {
  return new Date(`${isoLocal}-03:00`);
}

// Balada: quinta a sábado 23h–5h.
const BALADA: VenueHours[] = [
  { weekday: 4, opensAt: "23:00:00", closesAt: "05:00:00" },
  { weekday: 5, opensAt: "23:00:00", closesAt: "05:00:00" },
  { weekday: 6, opensAt: "23:00:00", closesAt: "05:00:00" },
];
// Boteco: segunda a sábado 17h–0h.
const BOTECO: VenueHours[] = [1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, opensAt: "17:00", closesAt: "00:00" }));

describe("parseTime / formatTime", () => {
  it("converte ida e volta", () => {
    expect(parseTime("18:30:00")).toBe(1110);
    expect(formatTime(1110)).toBe("18:30");
    expect(formatTime(1500)).toBe("01:00");
  });
});

describe("getOpeningStatus", () => {
  it("sem horário → null", () => {
    expect(getOpeningStatus([], bh("2026-12-18T20:00:00"))).toBeNull();
    expect(getOpeningStatus(undefined, bh("2026-12-18T20:00:00"))).toBeNull();
  });

  it("aberto com folga", () => {
    expect(getOpeningStatus(BOTECO, bh("2026-12-18T20:00:00"))).toEqual({
      state: "open",
      message: "Aberto agora · fecha às 00:00",
    });
  });

  it("avisa quando vai fechar em até 1 hora", () => {
    expect(getOpeningStatus(BOTECO, bh("2026-12-18T23:35:00"))).toEqual({
      state: "closing-soon",
      message: "Fecha em 25 min (às 00:00)",
    });
  });

  it("madrugada: a balada que abriu sexta ainda está aberta no sábado 2h", () => {
    expect(getOpeningStatus(BALADA, bh("2026-12-19T02:00:00"))?.state).toBe("open");
  });

  it("domingo 4h30: a balada de sábado fecha em 30 min (virada da semana)", () => {
    expect(getOpeningStatus(BALADA, bh("2026-12-20T04:30:00"))).toEqual({
      state: "closing-soon",
      message: "Fecha em 30 min (às 05:00)",
    });
  });

  it("fechado, abre hoje", () => {
    expect(getOpeningStatus(BOTECO, bh("2026-12-18T10:00:00"))?.message).toBe("Fechado · abre hoje às 17:00");
  });

  it("fechado, abre amanhã", () => {
    // Sábado 0h30 → boteco fechou; domingo fechado; próxima abertura é segunda.
    expect(getOpeningStatus(BOTECO, bh("2026-12-19T00:30:00"))?.message).toBe("Fechado · abre hoje às 17:00");
    expect(getOpeningStatus(BOTECO, bh("2026-12-20T12:00:00"))?.message).toBe("Fechado · abre amanhã às 17:00");
  });

  it("fechado, abre num dia mais à frente (passa da semana)", () => {
    // Domingo 12h → balada só abre quinta.
    expect(getOpeningStatus(BALADA, bh("2026-12-20T12:00:00"))?.message).toBe("Fechado · abre quinta às 23:00");
  });
});

describe("getWeeklyHours", () => {
  it("lista segunda a domingo, com dias fechados", () => {
    const week = getWeeklyHours(BALADA);
    expect(week.map((day) => day.label)).toEqual(["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"]);
    expect(week[0].text).toBe("Fechado");
    expect(week[3].text).toBe("23:00 – 05:00");
  });
});

describe("relógio de BH", () => {
  it("dia da semana em BH, não em UTC", () => {
    // sábado 23h40 em BH = domingo 02h40 em UTC
    expect(getBhWeekday(bh("2026-12-19T23:40:00"))).toBe(6);
  });
  it("hora em BH", () => expect(formatBhClock(bh("2026-12-19T23:40:00"))).toBe("23:40"));
  it("dia e hora para o topo do mapa", () => expect(formatBhNow(bh("2026-12-19T23:40:00"))).toBe("Sábado · 23:40"));
});
