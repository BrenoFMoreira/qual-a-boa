import { BH_REGION, getMarkerStatus, getRegionForVenues, MARKER_COLORS } from "@/lib/map";
import type { VenueRanking } from "@/lib/ranking";
import type { Venue } from "@/types/models";

function venue(id: string, latitude: number, longitude: number): Venue {
  return { id, name: id, category: "bar", neighborhood: "Centro", address: "Rua X", latitude, longitude };
}

function ranking(activePostCount: number, averageVibe: number | null): VenueRanking {
  return { venue: venue("v1", 0, 0), activePostCount, averageVibe, lastPostAt: null };
}

describe("getMarkerStatus", () => {
  it("sem posts → parado (cinza)", () => {
    expect(getMarkerStatus(ranking(0, null))).toEqual({ label: "", color: MARKER_COLORS.idle, isActive: false, level: 0 });
  });
  it("bombando → vermelho com a contagem", () => {
    expect(getMarkerStatus(ranking(4, 2.8))).toEqual({ label: "4", color: MARKER_COLORS[3], isActive: true, level: 3 });
  });
  it("de boa → amarelo", () => {
    expect(getMarkerStatus(ranking(1, 1)).color).toBe(MARKER_COLORS[1]);
  });
});

describe("getRegionForVenues", () => {
  it("sem locais → centro de BH", () => {
    expect(getRegionForVenues([])).toEqual(BH_REGION);
  });
  it("centraliza entre os locais com margem", () => {
    const region = getRegionForVenues([venue("a", -19.9, -43.9), venue("b", -19.95, -43.95)]);
    expect(region.latitude).toBeCloseTo(-19.925);
    expect(region.longitude).toBeCloseTo(-43.925);
    expect(region.latitudeDelta).toBeCloseTo(0.07);
  });
  it("um local só → zoom mínimo, sem delta zero", () => {
    expect(getRegionForVenues([venue("a", -19.9, -43.9)]).latitudeDelta).toBe(0.01);
  });
});

