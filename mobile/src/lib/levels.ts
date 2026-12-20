import type { LevelInfo } from "@/types/models";

export type LevelProgress = {
  current: LevelInfo;
  next: LevelInfo | null; // null = já está no nível máximo
  pointsToNext: number; // 0 no nível máximo
  progress: number; // 0 a 1 dentro da faixa atual
};

/**
 * Onde o usuário está na escada de níveis. A tabela de níveis vem do banco,
 * então mudar os números lá muda a tela sem mexer neste código.
 */
export function getLevelProgress(points: number, levels: LevelInfo[]): LevelProgress {
  const sorted = [...levels].sort((a, b) => a.minPoints - b.minPoints);
  const fallback: LevelInfo = { level: 1, minPoints: 0, name: "Novato" };
  let current = sorted[0] ?? fallback;
  for (const level of sorted) {
    if (points >= level.minPoints) current = level;
  }
  const next = sorted.find((level) => level.minPoints > current.minPoints) ?? null;
  if (next === null) return { current, next: null, pointsToNext: 0, progress: 1 };

  const span = next.minPoints - current.minPoints;
  const done = Math.max(0, points - current.minPoints);
  return { current, next, pointsToNext: next.minPoints - points, progress: Math.min(1, done / span) };
}
