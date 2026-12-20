import { createPost, toPost, translatePostError } from "@/services/posts";

const mockRpc = jest.fn();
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
      createdAt: "2026-12-20T22:00:00Z",
      expiresAt: "2026-12-21T00:00:00Z",
    });
  });
});

describe("createPost", () => {
  it("chama a função do servidor com comentário aparado", async () => {
    mockRpc.mockResolvedValue({ data: {}, error: null });
    expect(await createPost("v1", 2, "  Lotado!  ")).toEqual({ ok: true });
    expect(mockRpc).toHaveBeenCalledWith("create_post", { p_venue_id: "v1", p_vibe: 2, p_comment: "Lotado!" });
  });

  it("comentário vazio vai como null", async () => {
    mockRpc.mockResolvedValue({ data: {}, error: null });
    await createPost("v1", 1, "   ");
    expect(mockRpc).toHaveBeenCalledWith("create_post", { p_venue_id: "v1", p_vibe: 1, p_comment: null });
  });

  it("traduz o limite de 2 posts", async () => {
    mockRpc.mockResolvedValue({ data: null, error: { message: "POST_LIMIT_REACHED" } });
    expect(await createPost("v1", 3, "")).toEqual({
      ok: false,
      error: "Você já postou 2 vezes aqui nas últimas 2 horas. Volte mais tarde!",
    });
  });
});

describe("translatePostError", () => {
  it.each([
    ["NOT_AUTHENTICATED", "Sua sessão expirou. Entre de novo."],
    ["VENUE_NOT_FOUND", "Esse local não existe mais."],
    ["TypeError: Failed to fetch", "Sem conexão. Confira sua internet."],
    ["outra coisa", "Não deu para postar. Tente de novo."],
  ])("%p", (message, expected) => {
    expect(translatePostError(message)).toBe(expected);
  });
});
