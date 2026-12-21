import { distanceInMeters, formatDistance, sortByDistance } from "@/lib/geo";

// Praça da Liberdade e Praça Sete, em BH: cerca de 1,9 km em linha reta.
const LIBERDADE = { latitude: -19.9321, longitude: -43.9378 };
const SETE = { latitude: -19.9191, longitude: -43.9386 };

describe("distanceInMeters", () => {
  it("mesmo ponto → 0", () => expect(distanceInMeters(SETE, SETE)).toBe(0));
  it("Praça da Liberdade → Praça Sete ≈ 1,45 km", () => {
    expect(distanceInMeters(LIBERDADE, SETE)).toBeGreaterThan(1400);
    expect(distanceInMeters(LIBERDADE, SETE)).toBeLessThan(1500);
  });
  it("0,0009° de latitude ≈ 100 m", () => {
    const near = { latitude: SETE.latitude + 0.0009, longitude: SETE.longitude };
    expect(Math.round(distanceInMeters(SETE, near))).toBe(100);
  });
});

describe("formatDistance", () => {
  it.each([
    [38, "40 m"],
    [380, "380 m"],
    [1240, "1,2 km"],
  ])("%p → %p", (meters, expected) => expect(formatDistance(meters)).toBe(expected));
});

describe("sortByDistance", () => {
  it("ordena do mais perto para o mais longe", () => {
    const far = { id: "longe", ...LIBERDADE };
    const near = { id: "perto", latitude: SETE.latitude + 0.0003, longitude: SETE.longitude };
    const result = sortByDistance([far, near], SETE);
    expect(result.map((entry) => entry.item.id)).toEqual(["perto", "longe"]);
  });
});
