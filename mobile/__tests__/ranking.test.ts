import { getExpiresAt } from "@/lib/posts";
import { getVenueRanking } from "@/lib/ranking";
import type { Post, Venue } from "@/types/models";

const NOW = new Date("2026-10-18T23:00:00.000Z");

function makeVenue(id: string, name: string): Venue {
  return { id, name, category: "bar", neighborhood: "Savassi", address: "Rua X, 1", latitude: 0, longitude: 0 };
}

function makePost(id: string, venueId: string, minutesAgo: number, vibe: 1 | 2 | 3 = 2): Post {
  const createdAt = new Date(NOW.getTime() - minutesAgo * 60_000);
  return {
    id,
    venueId,
    userId: "u1",
    username: "teste",
    vibe,
    comment: null,
    photoPath: null,
    createdAt: createdAt.toISOString(),
    expiresAt: getExpiresAt(createdAt).toISOString(),
  };
}

const venues = [
  makeVenue("a", "Bar A"),
  makeVenue("b", "Bar B"),
  makeVenue("c", "Bar C"),
  makeVenue("z", "Zeca Bar"),
  makeVenue("d", "Dona Bar"),
];

const posts = [
  // A: 3 ativos, o mais recente há 30 min
  makePost("a1", "a", 30, 3),
  makePost("a2", "a", 40, 3),
  makePost("a3", "a", 50, 3),
  // B: 3 ativos, o mais recente há 5 min → ganha o desempate
  makePost("b1", "b", 5, 1),
  makePost("b2", "b", 60, 1),
  makePost("b3", "b", 90, 1),
  // C: 1 ativo + 2 expirados
  makePost("c1", "c", 10, 2),
  makePost("c2", "c", 130, 2),
  makePost("c3", "c", 300, 2),
  // Z e D: nenhum post
];

describe("getVenueRanking", () => {
  const ranking = getVenueRanking(venues, posts, NOW);

  it("ordena por posts ativos, desempata pelo mais recente e depois pelo nome", () => {
    expect(ranking.map((r) => r.venue.id)).toEqual(["b", "a", "c", "d", "z"]);
  });

  it("não conta posts expirados", () => {
    const c = ranking.find((r) => r.venue.id === "c");
    expect(c?.activePostCount).toBe(1);
  });

  it("calcula a média de animação só dos ativos", () => {
    expect(ranking.find((r) => r.venue.id === "a")?.averageVibe).toBe(3);
  });

  it("local sem posts fica com contagem 0, média null e sem último post", () => {
    expect(ranking.find((r) => r.venue.id === "z")).toMatchObject({
      activePostCount: 0,
      averageVibe: null,
      lastPostAt: null,
    });
  });

  it("não altera o array original de locais", () => {
    expect(venues.map((v) => v.id)).toEqual(["a", "b", "c", "z", "d"]);
  });
});
