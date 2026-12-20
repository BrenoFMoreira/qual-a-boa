import { getLevelProgress } from "@/lib/levels";
import type { LevelInfo } from "@/types/models";

const LEVELS: LevelInfo[] = [
  { level: 2, minPoints: 50, name: "Rolezeiro" },
  { level: 1, minPoints: 0, name: "Novato da noite" },
  { level: 3, minPoints: 150, name: "Figurinha carimbada" },
];

describe("getLevelProgress", () => {
  it("0 pontos: nível 1, faltam 50", () => {
    const result = getLevelProgress(0, LEVELS);
    expect(result.current.level).toBe(1);
    expect(result.next?.level).toBe(2);
    expect(result.pointsToNext).toBe(50);
    expect(result.progress).toBe(0);
  });

  it("60 pontos: nível 2, 10% do caminho até o 3", () => {
    const result = getLevelProgress(60, LEVELS);
    expect(result.current.name).toBe("Rolezeiro");
    expect(result.pointsToNext).toBe(90);
    expect(result.progress).toBeCloseTo(0.1);
  });

  it("exatamente no mínimo já conta como o nível", () => {
    expect(getLevelProgress(150, LEVELS).current.level).toBe(3);
  });

  it("nível máximo: sem próximo e barra cheia", () => {
    const result = getLevelProgress(999, LEVELS);
    expect(result.next).toBeNull();
    expect(result.pointsToNext).toBe(0);
    expect(result.progress).toBe(1);
  });

  it("sem tabela de níveis não quebra", () => {
    expect(getLevelProgress(30, []).current.level).toBe(1);
  });
});
