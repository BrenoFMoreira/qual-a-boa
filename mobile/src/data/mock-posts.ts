import { getExpiresAt } from "@/lib/posts";
import type { Post, VibeLevel } from "@/types/models";

type MockPostSeed = {
  id: string;
  venueId: string;
  username: string;
  vibe: VibeLevel;
  minutesAgo: number; // há quantos minutos foi postado (relativo a "agora")
  comment?: string;
};

// > 120 min = já expirou (regra das 2h). O "Pé de Serra" (110 min) expira
// 10 min depois de abrir o app: dá para ver a regra funcionando ao vivo.
const SEEDS: MockPostSeed[] = [
  { id: "p1", venueId: "v1", username: "ana.bh", vibe: 3, minutesAgo: 10, comment: "Pista lotada, DJ mandando bem!" },
  { id: "p2", venueId: "v1", username: "rafa_noturno", vibe: 3, minutesAgo: 25 },
  { id: "p3", venueId: "v1", username: "ju.savassi", vibe: 2, minutesAgo: 40, comment: "Fila andando rápido" },
  { id: "p4", venueId: "v1", username: "pedrao", vibe: 3, minutesAgo: 90 },
  { id: "p5", venueId: "v1", username: "bia.roxa", vibe: 2, minutesAgo: 150, comment: "Começando a encher" },
  { id: "p6", venueId: "v2", username: "lu_santate", vibe: 2, minutesAgo: 5, comment: "Samba na calçada 🎶" },
  { id: "p7", venueId: "v2", username: "caio.bh", vibe: 3, minutesAgo: 30 },
  { id: "p8", venueId: "v2", username: "ana.bh", vibe: 2, minutesAgo: 60, comment: "Tropeiro saindo" },
  { id: "p9", venueId: "v3", username: "ju.savassi", vibe: 2, minutesAgo: 15 },
  { id: "p10", venueId: "v3", username: "pedrao", vibe: 2, minutesAgo: 50, comment: "Mesa fácil ainda" },
  { id: "p11", venueId: "v3", username: "bia.roxa", vibe: 1, minutesAgo: 100 },
  { id: "p12", venueId: "v8", username: "rafa_noturno", vibe: 3, minutesAgo: 20, comment: "Open bar até meia-noite" },
  { id: "p13", venueId: "v8", username: "caio.bh", vibe: 2, minutesAgo: 45 },
  { id: "p14", venueId: "v4", username: "lu_santate", vibe: 2, minutesAgo: 70 },
  { id: "p15", venueId: "v4", username: "ana.bh", vibe: 1, minutesAgo: 200 },
  { id: "p16", venueId: "v6", username: "pedrao", vibe: 1, minutesAgo: 110, comment: "Tranquilo, bom pra conversar" },
  { id: "p17", venueId: "v5", username: "bia.roxa", vibe: 3, minutesAgo: 130 },
  { id: "p18", venueId: "v5", username: "caio.bh", vibe: 2, minutesAgo: 300 },
];

/** Gera os posts com datas relativas ao `now` (sempre há ativos e expirados). */
export function buildMockPosts(now: Date): Post[] {
  return SEEDS.map((seed) => {
    const createdAt = new Date(now.getTime() - seed.minutesAgo * 60_000);
    return {
      id: seed.id,
      venueId: seed.venueId,
      userId: `user-${seed.username}`,
      username: seed.username,
      vibe: seed.vibe,
      comment: seed.comment ?? null,
      createdAt: createdAt.toISOString(),
      expiresAt: getExpiresAt(createdAt).toISOString(),
    };
  });
}
