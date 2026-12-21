import { closesNextDay, copyToOpenDays, maskTime, toWeekForm, validateWeek } from "@/lib/hours-form";
import { matchesSearch } from "@/lib/search";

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

it("busca ignora acento, maiúscula e ordem", () => {
  expect(matchesSearch("Galpão Noturno Centro", "galpao")).toBe(true);
  expect(matchesSearch("Galpão Noturno Centro", "centro GALPÃO")).toBe(true);
  expect(matchesSearch("Galpão Noturno Centro", "savassi")).toBe(false);
  expect(matchesSearch("Galpão", "")).toBe(true);
});
