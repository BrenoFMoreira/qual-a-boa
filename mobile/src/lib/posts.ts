import { POST_DURATION_MS } from "@/constants/rules";
import type { Post, VibeLevel } from "@/types/models";

/** Calcula quando um post expira (regra: 2h depois de criado). */
export function getExpiresAt(createdAt: Date): Date {
  return new Date(createdAt.getTime() + POST_DURATION_MS);
}

/**
 * Um post está ativo enquanto "agora" for antes da expiração.
 * Recebe `now` como parâmetro (em vez de ler o relógio) para ser testável.
 */
export function isPostActive(post: Post, now: Date): boolean {
  return now.getTime() < new Date(post.expiresAt).getTime();
}

/** Só os posts ativos, do mais recente para o mais antigo. */
export function getActivePosts(posts: Post[], now: Date): Post[] {
  return posts
    .filter((post) => isPostActive(post, now))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

/** Média da animação; null quando não há posts. */
export function averageVibe(posts: Post[]): number | null {
  if (posts.length === 0) return null;
  const total = posts.reduce((sum, post) => sum + post.vibe, 0);
  return total / posts.length;
}

/** Arredonda uma média (ex.: 2.6) para um nível inteiro de 1 a 3. */
export function toVibeLevel(average: number): VibeLevel {
  const rounded = Math.round(average);
  if (rounded <= 1) return 1;
  if (rounded >= 3) return 3;
  return 2;
}
