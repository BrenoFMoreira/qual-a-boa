import { averageVibe, isPostActive } from "@/lib/posts";
import type { Post, Venue } from "@/types/models";

export type VenueRanking = {
  venue: Venue;
  activePostCount: number;
  averageVibe: number | null;
  lastPostAt: string | null;
};

/**
 * Ranking do feed "Qual a boa agora":
 * 1º mais posts ativos; 2º empate → post mais recente; 3º empate → nome (A-Z).
 * Locais sem posts ativos vão para o fim (aparecem como "parado").
 * Não altera os arrays recebidos (função pura).
 */
export function getVenueRanking(venues: Venue[], posts: Post[], now: Date): VenueRanking[] {
  const activePosts = posts.filter((post) => isPostActive(post, now));

  const ranking = venues.map((venue): VenueRanking => {
    const venuePosts = activePosts.filter((post) => post.venueId === venue.id);
    let lastPostAt: string | null = null;
    for (const post of venuePosts) {
      if (lastPostAt === null || toTime(post.createdAt) > toTime(lastPostAt)) {
        lastPostAt = post.createdAt;
      }
    }
    return {
      venue,
      activePostCount: venuePosts.length,
      averageVibe: averageVibe(venuePosts),
      lastPostAt,
    };
  });

  return ranking.sort((a, b) => {
    if (b.activePostCount !== a.activePostCount) return b.activePostCount - a.activePostCount;
    const lastA = a.lastPostAt === null ? 0 : toTime(a.lastPostAt);
    const lastB = b.lastPostAt === null ? 0 : toTime(b.lastPostAt);
    if (lastB !== lastA) return lastB - lastA;
    return a.venue.name.localeCompare(b.venue.name, "pt-BR");
  });
}

function toTime(isoDate: string): number {
  return new Date(isoDate).getTime();
}
