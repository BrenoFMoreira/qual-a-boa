import { fetchMyVenues, managesVenue, removeVenuePhoto, saveVenueHours, saveVenuePhoto, translateAdminError } from "@/services/venue-admin";

const mockRpc = jest.fn();
const mockUpload = jest.fn();
const mockRemove = jest.fn();
let mockRows: Record<string, unknown[]> = {};

jest.mock("expo-image-picker", () => ({ launchImageLibraryAsync: jest.fn() }));
jest.mock("expo-image-manipulator", () => ({ ImageManipulator: {}, SaveFormat: { JPEG: "jpeg" } }));
jest.mock("@/lib/supabase", () => ({
  supabase: {
    rpc: (...args: unknown[]) => mockRpc(...args),
    auth: { getSession: async () => ({ data: { session: { user: { id: "u" } } } }) },
    from: (table: string) => {
      const query: Record<string, unknown> = { data: mockRows[table] ?? [], error: null };
      query.select = () => query;
      query.eq = () => query;
      query.maybeSingle = async () => ({ data: (mockRows[table] ?? [])[0] ?? null, error: null });
      return query;
    },
    storage: {
      from: () => ({
        upload: (...args: unknown[]) => mockUpload(...args),
        list: async () => ({ data: [{ name: "1.jpg" }, { name: "2.jpg" }] }),
        remove: (...args: unknown[]) => mockRemove(...args),
      }),
    },
  },
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockRows = {};
  mockRpc.mockResolvedValue({ error: null });
  mockUpload.mockResolvedValue({ error: null });
});

it("managesVenue e fetchMyVenues", async () => {
  expect(await managesVenue("v")).toBe(false);
  mockRows = { venue_managers: [{ venues: { id: "a", name: "Bar A", active_until: "2020-01-01T00:00:00Z" } }] };
  expect(await managesVenue("a")).toBe(true);
  expect(await fetchMyVenues()).toEqual([{ id: "a", name: "Bar A", isActive: false }]);
});

it("saveVenueHours manda no formato do banco", async () => {
  expect(await saveVenueHours("v", [{ weekday: 5, opensAt: "18:00", closesAt: "01:00" }])).toEqual({ ok: true });
  expect(mockRpc).toHaveBeenCalledWith("set_venue_hours", {
    p_venue_id: "v",
    p_hours: [{ weekday: 5, opens_at: "18:00", closes_at: "01:00" }],
  });
});

describe("saveVenuePhoto", () => {
  it("envia para a pasta do local, aponta o local e apaga as antigas", async () => {
    expect(await saveVenuePhoto("v", "Zm90bw==")).toEqual({ ok: true });
    const [path, body] = mockUpload.mock.calls[0];
    expect(path).toMatch(/^v\/\d+\.jpg$/);
    expect(body.byteLength).toBe(4); // "foto"
    expect(mockRpc).toHaveBeenCalledWith("set_venue_photo", { p_venue_id: "v", p_photo_path: path });
    expect(mockRemove).toHaveBeenCalledWith(["v/1.jpg", "v/2.jpg"]);
  });

  it("envio recusado → não mexe no local nem apaga nada", async () => {
    mockUpload.mockResolvedValue({ error: { message: "new row violates row-level security policy" } });
    expect(await saveVenuePhoto("v", "Zm90bw==")).toEqual({ ok: false, error: "Sua conta não administra este local." });
    expect(mockRpc).not.toHaveBeenCalled();
    expect(mockRemove).not.toHaveBeenCalled();
  });
});

it("removeVenuePhoto volta para o ícone", async () => {
  expect(await removeVenuePhoto("v")).toEqual({ ok: true });
  expect(mockRpc).toHaveBeenCalledWith("set_venue_photo", { p_venue_id: "v", p_photo_path: null });
});

it.each([
  ["CNPJ_IN_USE", "Esse CNPJ já tem um local cadastrado."],
  ["INVALID_CNPJ", "Confira o CNPJ."],
  ["outra coisa", "Não deu certo. Tente de novo."],
])("translateAdminError(%p)", (message, expected) => {
  expect(translateAdminError(message)).toBe(expected);
});
