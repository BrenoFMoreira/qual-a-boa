import { formatActivity, formatHeat, formatTimeAgo, formatTimeLeft, getLifeLeft } from "@/lib/format";

const NOW = new Date("2026-10-18T23:00:00.000Z");

function minutesAgo(minutes: number): string {
  return new Date(NOW.getTime() - minutes * 60_000).toISOString();
}

describe("formatTimeAgo", () => {
  it.each([
    [0, "agora"],
    [15, "há 15 min"],
    [60, "há 1h"],
    [65, "há 1h05"],
    [110, "há 1h50"],
  ])("%p minutos → %p", (minutes, expected) => {
    expect(formatTimeAgo(minutesAgo(minutes), NOW)).toBe(expected);
  });
});

describe("formatActivity", () => {
  it("sem posts", () => expect(formatActivity(0)).toBe("Parado por enquanto"));
  it("singular", () => expect(formatActivity(1)).toBe("1 post nas últimas 2h"));
  it("plural", () => expect(formatActivity(3)).toBe("3 posts nas últimas 2h"));
});

describe("formatTimeLeft", () => {
  function minutesAhead(minutes: number): string {
    return new Date(NOW.getTime() + minutes * 60_000).toISOString();
  }
  it.each([
    [108, "some em 1h48"],
    [120, "some em 2h"],
    [25, "some em 25 min"],
    [0, "sumindo"],
    [-5, "sumindo"],
  ])("%p minutos → %p", (minutes, expected) => {
    expect(formatTimeLeft(minutesAhead(minutes), NOW)).toBe(expected);
  });
});

describe("getLifeLeft", () => {
  const created = minutesAgo(30);
  const expires = new Date(new Date(created).getTime() + 120 * 60_000).toISOString();
  it("30 min de 2h → 75% restante", () => expect(getLifeLeft(created, expires, NOW)).toBeCloseTo(0.75));
  it("nunca passa de 0 a 1", () => {
    expect(getLifeLeft(created, minutesAgo(1), NOW)).toBe(0);
  });
});

describe("formatHeat", () => {
  it("parado", () => expect(formatHeat(0, null)).toBe("Parado por enquanto"));
  it("singular", () => expect(formatHeat(1, "De boa")).toBe("De boa · 1 post"));
  it("plural", () => expect(formatHeat(4, "Bombando")).toBe("Bombando · 4 posts"));
});
