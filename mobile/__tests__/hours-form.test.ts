import { closesNextDay, copyToOpenDays, maskTime, toWeekForm, validateWeek } from "@/lib/hours-form";
import { isValidCnpj, maskCnpj } from "@/lib/cnpj";
import { isVenueActive } from "@/lib/venue-status";

const friday = { weekday: 5, opensAt: "18:00:00", closesAt: "01:00:00" };

describe("formulário de horário", () => {
  it("monta a semana de segunda a domingo, com os dias sem horário fechados", () => {
    const week = toWeekForm([friday]);
    expect(week.map((day) => day.weekday)).toEqual([1, 2, 3, 4, 5, 6, 0]);
    expect(week[4]).toEqual({ weekday: 5, isOpen: true, opensAt: "18:00", closesAt: "01:00" });
    expect(week[0].isOpen).toBe(false);
  });

  it.each([["1", "1"], ["18", "18"], ["183", "18:3"], ["18:30", "18:30"], ["1830999", "18:30"], ["ab", ""]])("maskTime(%p) = %p", (raw, expected) => {
    expect(maskTime(raw)).toBe(expected);
  });

  it("sabe quando fecha no dia seguinte", () => {
    const [day] = toWeekForm([friday]).filter((item) => item.isOpen);
    expect(closesNextDay(day)).toBe(true);
    expect(closesNextDay({ ...day, closesAt: "23:00" })).toBe(false);
    expect(closesNextDay({ ...day, closesAt: "2" })).toBe(false);
  });

  it("copia só para os dias abertos", () => {
    const week = toWeekForm([friday, { weekday: 6, opensAt: "20:00", closesAt: "02:00" }]);
    const copied = copyToOpenDays(week, week[4]);
    expect(copied[5].opensAt).toBe("18:00");
    expect(copied[0]).toEqual(week[0]);
  });

  it("valida: um dia aberto no mínimo e hora completa", () => {
    expect(validateWeek(toWeekForm([])).ok).toBe(false);
    expect(validateWeek([{ weekday: 1, isOpen: true, opensAt: "25:00", closesAt: "01:00" }]).ok).toBe(false);
    expect(validateWeek(toWeekForm([friday]))).toEqual({ ok: true, hours: [{ weekday: 5, opensAt: "18:00", closesAt: "01:00" }] });
  });
});

it("CNPJ: antigo, novo com letras, errado e repetido", () => {
  expect(isValidCnpj("11.222.333/0001-81")).toBe(true);
  expect(isValidCnpj("12ABC34501DE35")).toBe(true);
  expect(isValidCnpj("11222333000182")).toBe(false);
  expect(isValidCnpj("00000000000000")).toBe(false);
  expect(maskCnpj("11222333000181")).toBe("11.222.333/0001-81");
});

it("mensalidade: sem data ou no futuro = no ar", () => {
  const now = new Date("2026-12-20T12:00:00Z");
  expect(isVenueActive(null, now)).toBe(true);
  expect(isVenueActive("2026-12-21T00:00:00Z", now)).toBe(true);
  expect(isVenueActive("2026-12-20T00:00:00Z", now)).toBe(false);
});
