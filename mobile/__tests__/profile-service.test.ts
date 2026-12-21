import { selectTitle, toProfile } from "@/services/profile";

const mockRpc = jest.fn();
jest.mock("@/lib/supabase", () => ({
  supabase: { rpc: (...args: unknown[]) => mockRpc(...args) },
}));

beforeEach(() => jest.clearAllMocks());

describe("toProfile", () => {
  it("usa a streak 'valendo agora' e lista os títulos desbloqueados", () => {
    const profile = toProfile({
      id: "u1",
      account_type: "person",
      username: "breno",
      points: 60,
      level: 2,
      current_streak: 1,
      selected_title_id: null,
      user_titles: [{ title_id: "rainha-baladeira" }],
    });
    expect(profile).toEqual({
      id: "u1",
      accountType: "person",
      username: "breno",
      points: 60,
      level: 2,
      streakWeeks: 1,
      selectedTitleId: null,
      unlockedTitleIds: ["rainha-baladeira"],
    });
  });

  it("sem títulos → lista vazia", () => {
    const profile = toProfile({
      id: "u1", account_type: "person", username: "a", points: 0, level: 1, current_streak: 0, selected_title_id: null, user_titles: null,
    });
    expect(profile.unlockedTitleIds).toEqual([]);
  });
});

describe("selectTitle", () => {
  it("chama a função do servidor", async () => {
    mockRpc.mockResolvedValue({ error: null });
    expect(await selectTitle("rainha-baladeira")).toEqual({ ok: true });
    expect(mockRpc).toHaveBeenCalledWith("select_title", { p_title_id: "rainha-baladeira" });
  });

  it("null tira o título", async () => {
    mockRpc.mockResolvedValue({ error: null });
    await selectTitle(null);
    expect(mockRpc).toHaveBeenCalledWith("select_title", { p_title_id: null });
  });

  it("traduz título bloqueado", async () => {
    mockRpc.mockResolvedValue({ error: { message: "TITLE_LOCKED" } });
    expect(await selectTitle("rei-da-noite")).toEqual({ ok: false, error: "Esse título ainda está bloqueado." });
  });
});
