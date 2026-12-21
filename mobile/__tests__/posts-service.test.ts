import { createPost, formatDistance, toPost, translatePostError } from "@/services/posts";

const HERE = { latitude: -19.9389, longitude: -43.9346 };

const mockRpc = jest.fn();
jest.mock("@/services/photos", () => ({ uploadStoryPhoto: async () => "u/1.jpg", discardStoryPhoto: (path: string) => mockDiscard(path) }));
const mockDiscard = jest.fn();
jest.mock("@/lib/supabase", () => ({
  supabase: { rpc: (...args: unknown[]) => mockRpc(...args) },
}));

beforeEach(() => jest.clearAllMocks());

describe("toPost", () => {
  it("converte a linha do banco (snake_case + join do perfil)", () => {
    const post = toPost({
      id: "p1",
      venue_id: "v1",
      user_id: "u1",
      vibe: 3,
      comment: null,
      photo_path: null,
      created_at: "2026-12-20T22:00:00Z",
      expires_at: "2026-12-21T00:00:00Z",
      profiles: { username: "ana.bh" },
    });
    expect(post).toEqual({
      id: "p1",
      venueId: "v1",
      userId: "u1",
      username: "ana.bh",
      vibe: 3,
      comment: null,
      photoPath: null,
      createdAt: "2026-12-20T22:00:00Z",
      expiresAt: "2026-12-21T00:00:00Z",
    });
  });
});

describe("createPost", () => {
  it("chama a função do servidor com comentário aparado", async () => {
    mockRpc.mockResolvedValue({ data: {}, error: null });
    expect(await createPost("v1", 2, "  Lotado!  ", HERE)).toEqual({ ok: true });
    expect(mockRpc).toHaveBeenCalledWith("create_post", { p_venue_id: "v1", p_vibe: 2, p_latitude: -19.9389, p_longitude: -43.9346, p_comment: "Lotado!", p_photo_path: null });
  });

  it("comentário vazio vai como null", async () => {
    mockRpc.mockResolvedValue({ data: {}, error: null });
    await createPost("v1", 1, "   ", HERE);
    expect(mockRpc).toHaveBeenCalledWith("create_post", { p_venue_id: "v1", p_vibe: 1, p_latitude: -19.9389, p_longitude: -43.9346, p_comment: null, p_photo_path: null });
  });

  it("post recusado: apaga a foto que já tinha subido", async () => {
    mockRpc.mockResolvedValue({ data: null, error: { message: "VENUE_CLOSED" } });
    await createPost("v1", 3, "", HERE, { uri: "x", base64: "x" });
    expect(mockRpc.mock.calls[0][1].p_photo_path).toBe("u/1.jpg");
    expect(mockDiscard).toHaveBeenCalledWith("u/1.jpg");
  });

  it("traduz o limite de 2 posts", async () => {
    mockRpc.mockResolvedValue({ data: null, error: { message: "POST_LIMIT_REACHED" } });
    expect(await createPost("v1", 3, "", HERE)).toEqual({
      ok: false,
      error: "Você já postou 2 vezes aqui nas últimas 2 horas. Volte mais tarde!",
    });
  });
});

describe("translatePostError", () => {
  it.each([
    ["NOT_AUTHENTICATED", "Sua sessão expirou. Entre de novo."],
    ["TOO_FAR:156", "Você está a 156 m daqui. Só dá para postar a até 100 m do local."],
    ["TOO_FAR:2340", "Você está a 2,3 km daqui. Só dá para postar a até 100 m do local."],
    ["VENUE_ACCOUNT_CANNOT_POST", "Conta de estabelecimento não posta aqui."],
    ["VENUE_CLOSED", "O local está fechado agora. Dá para postar quando ele abrir."],
    ["INVALID_LOCATION", "Não deu para confirmar sua localização. Tente de novo."],
    ["VENUE_NOT_FOUND", "Esse local não existe mais."],
    ["TypeError: Failed to fetch", "Sem conexão. Confira sua internet."],
    ["outra coisa", "Não deu para postar. Tente de novo."],
  ])("%p", (message, expected) => {
    expect(translatePostError(message)).toBe(expected);
  });
});

describe("formatDistance", () => {
  it.each([
    [80, "80 m"],
    [999, "999 m"],
    [1000, "1,0 km"],
    [12345, "12,3 km"],
  ])("%p → %p", (meters, expected) => {
    expect(formatDistance(meters)).toBe(expected);
  });
});
