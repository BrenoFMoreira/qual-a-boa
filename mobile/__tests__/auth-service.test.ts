import { isUsernameAvailable, signIn, signUp } from "@/services/auth";

const mockSignUp = jest.fn();
const mockSignIn = jest.fn();
const mockRpc = jest.fn();
jest.mock("@/lib/supabase", () => ({
  supabase: {
    rpc: (...args: unknown[]) => mockRpc(...args),
    auth: {
      signUp: (...args: unknown[]) => mockSignUp(...args),
      signInWithPassword: (...args: unknown[]) => mockSignIn(...args),
    },
  },
}));

beforeEach(() => jest.clearAllMocks());

describe("services/auth", () => {
  it("signUp manda o nome normalizado para o banco criar o perfil", async () => {
    mockSignUp.mockResolvedValue({ data: { session: null }, error: null });
    const result = await signUp(" voce@email.com ", "12345678", " Noturno.BH ", "venue");
    expect(mockSignUp).toHaveBeenCalledWith({
      email: "voce@email.com",
      password: "12345678",
      options: { data: { username: "noturno.bh", account_type: "venue" } },
    });
    expect(result).toEqual({ ok: true, needsEmailConfirmation: true });
  });

  it("signUp com sessão não pede confirmação de e-mail", async () => {
    mockSignUp.mockResolvedValue({ data: { session: { access_token: "x" } }, error: null });
    expect(await signUp("a@b.com", "12345678", "abc", "person")).toEqual({ ok: true, needsEmailConfirmation: false });
  });

  it("signIn traduz o erro de senha errada", async () => {
    mockSignIn.mockResolvedValue({ data: {}, error: { message: "Invalid login credentials" } });
    expect(await signIn("a@b.com", "errada")).toEqual({ ok: false, error: "E-mail ou senha incorretos." });
  });

  it("isUsernameAvailable consulta a função do banco", async () => {
    mockRpc.mockResolvedValue({ data: false, error: null });
    expect(await isUsernameAvailable("Ana.BH")).toBe(false);
    expect(mockRpc).toHaveBeenCalledWith("is_username_available", { candidate: "ana.bh" });
  });
});
