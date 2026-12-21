import { MOCK_VENUES } from "@/data/mock-venues";
import { fetchVenueById, fetchVenues } from "@/services/venues";

// Simula o Supabase: devolve os locais com ids "reais" (uuid) inventados.
const mockRows = MOCK_VENUES.map((venue, index) => ({
  ...venue,
  id: `00000000-0000-4000-8000-00000000000${index}`,
}));

const mockEq = jest.fn();
jest.mock("@/lib/supabase", () => ({
  supabase: {
    storage: { from: () => ({ getPublicUrl: (path: string) => ({ data: { publicUrl: `https://fotos.test/${path}` } }) }) },
    from: () => ({
      select: () => ({
        order: async () => ({ data: mockRows, error: null }),
        eq: (column: string, value: string) => {
          mockEq(column, value);
          return { maybeSingle: async () => ({ data: mockRows.find((row) => row.id === value) ?? null, error: null }) };
        },
      }),
    }),
  },
}));

describe("services/venues (Supabase simulado)", () => {
  it("fetchVenues devolve os locais do banco", async () => {
    const venues = await fetchVenues();
    expect(venues).toHaveLength(MOCK_VENUES.length);
    expect(venues[0].id).toMatch(/^0000/);
  });

  it("fetchVenueById com id que não é uuid devolve null sem consultar o banco", async () => {
    mockEq.mockClear();
    expect(await fetchVenueById("v1")).toBeNull();
    expect(mockEq).not.toHaveBeenCalled();
  });

  it("fetchVenueById encontra pelo uuid", async () => {
    const venue = await fetchVenueById(mockRows[2].id);
    expect(venue?.name).toBe(MOCK_VENUES[2].name);
  });
});

describe("toVenue", () => {
  it("converte Instagram e horários do banco", () => {
    const { toVenue } = jest.requireActual("@/services/venues") as typeof import("@/services/venues");
    const venue = toVenue({
      id: "x",
      name: "Bar",
      category: "bar",
      neighborhood: "Savassi",
      address: "Rua 1",
      latitude: 0,
      longitude: 0,
      instagram: "bardoteste",
      photo_path: "x/1.jpg",
      active_until: null,
      venue_hours: [{ weekday: 5, opens_at: "18:00:00", closes_at: "01:00:00" }],
    });
    expect(venue.instagram).toBe("bardoteste");
    expect(venue.photoUrl).toBe("https://fotos.test/x/1.jpg");
    expect(venue.hours).toEqual([{ weekday: 5, opensAt: "18:00:00", closesAt: "01:00:00" }]);
  });

  it("local sem horário → lista vazia", () => {
    const { toVenue } = jest.requireActual("@/services/venues") as typeof import("@/services/venues");
    const venue = toVenue({
      id: "x", name: "Bar", category: "bar", neighborhood: "S", address: "R", latitude: 0, longitude: 0,
      instagram: null, photo_path: null, active_until: null, venue_hours: null,
    });
    expect(venue.hours).toEqual([]);
    expect(venue.instagram).toBeNull();
    expect(venue.photoUrl).toBeNull();
  });
});
