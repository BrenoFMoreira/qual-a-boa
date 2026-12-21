import { fetchMyVenues, fetchVenueRole, removeVenuePhoto, saveVenueHours, saveVenuePhoto, translateAdminError } from "@/services/venue-admin";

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

describe("fetchVenueRole", () => {
  it("administrador, pedido em análise ou pessoa comum", async () => {
    expect(await fetchVenueRole("v")).toBe("none");
    mockRows = { profiles: [{ account_type: "person" }] };
    expect(await fetchVenueRole("v")).toBe("none");
    mockRows = { profiles: [{ account_type: "venue" }] };
    expect(await fetchVenueRole("v")).toBe("candidate");
    mockRows = { venue_claims: [{ id: "c" }] };
    expect(await fetchVenueRole("v")).toBe("pending");
    mockRows = { venue_managers: [{ venue_id: "v" }] };
    expect(await fetchVenueRole("v")).toBe("manager");
  });
});

it("fetchMyVenues junta os que administra e os pedidos em análise", async () => {
  mockRows = { venue_managers: [{ venues: { id: "a", name: "Bar A" } }], venue_claims: [{ venues: { id: "b", name: "Bar B" } }] };
  expect(await fetchMyVenues()).toEqual([
    { id: "a", name: "Bar A", status: "manager" },
    { id: "b", name: "Bar B", status: "pending" },
  ]);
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
  ["TOO_MANY_CLAIMS", "Você já tem 3 pedidos em análise. Aguarde a resposta."],
  ["venue_claims_message_check", "Escreva entre 10 e 300 caracteres."],
  ["outra coisa", "Não deu certo. Tente de novo."],
])("translateAdminError(%p)", (message, expected) => {
  expect(translateAdminError(message)).toBe(expected);
});
