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
