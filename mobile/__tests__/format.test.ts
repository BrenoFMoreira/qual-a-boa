import { formatActivity, formatTimeAgo } from "@/lib/format";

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
