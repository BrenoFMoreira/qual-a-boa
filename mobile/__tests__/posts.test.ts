import { averageVibe, getActivePosts, getExpiresAt, isPostActive, toVibeLevel } from "@/lib/posts";
import type { Post } from "@/types/models";

// "Agora" fixo → o teste sempre dá o mesmo resultado (determinístico).
const NOW = new Date("2026-10-18T23:00:00.000Z");

// Cria um post de teste feito há `minutesAgo` minutos.
function makePost(minutesAgo: number, overrides: Partial<Post> = {}): Post {
  const createdAt = new Date(NOW.getTime() - minutesAgo * 60_000);
  return {
    id: `p-${minutesAgo}`,
    venueId: "v1",
    userId: "u1",
    username: "teste",
    vibe: 2,
    comment: null,
    photoPath: null,
    createdAt: createdAt.toISOString(),
    expiresAt: getExpiresAt(createdAt).toISOString(),
    ...overrides,
  };
}

describe("getExpiresAt", () => {
  it("soma 2 horas à data de criação", () => {
    const created = new Date("2026-10-18T20:00:00.000Z");
    expect(getExpiresAt(created).toISOString()).toBe("2026-10-18T22:00:00.000Z");
  });
});

describe("isPostActive", () => {
  it("post de 10 minutos atrás está ativo", () => {
    expect(isPostActive(makePost(10), NOW)).toBe(true);
  });
  it("post de 119 minutos atrás ainda está ativo", () => {
    expect(isPostActive(makePost(119), NOW)).toBe(true);
  });
  it("post com exatamente 2 horas já expirou", () => {
    expect(isPostActive(makePost(120), NOW)).toBe(false);
  });
  it("post de 3 horas atrás expirou", () => {
    expect(isPostActive(makePost(180), NOW)).toBe(false);
  });
});

describe("getActivePosts", () => {
  it("remove expirados e ordena do mais recente ao mais antigo", () => {
    const posts = [makePost(60), makePost(150), makePost(5)];
    expect(getActivePosts(posts, NOW).map((p) => p.id)).toEqual(["p-5", "p-60"]);
  });
});

describe("averageVibe", () => {
  it("retorna null sem posts", () => {
    expect(averageVibe([])).toBeNull();
  });
  it("calcula a média", () => {
    const posts = [makePost(1, { vibe: 1 }), makePost(2, { vibe: 2 }), makePost(3, { vibe: 3 })];
    expect(averageVibe(posts)).toBe(2);
  });
});

describe("toVibeLevel", () => {
  it.each([
    [1.2, 1],
    [2.4, 2],
    [2.5, 3],
    [3, 3],
  ])("média %p vira nível %p", (average, expected) => {
    expect(toVibeLevel(average)).toBe(expected);
  });
});
