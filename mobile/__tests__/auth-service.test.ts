import { signIn, signUp } from "@/services/auth";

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
  it("signUp manda o tipo da conta para o banco criar o perfil", async () => {
    mockSignUp.mockResolvedValue({ data: { session: null }, error: null });
    const result = await signUp(" voce@email.com ", "12345678", "venue");
    expect(mockSignUp).toHaveBeenCalledWith({
      email: "voce@email.com",
      password: "12345678",
      options: { data: { account_type: "venue" } },
    });
    expect(result).toEqual({ ok: true, needsEmailConfirmation: true });
  });

  it("signUp com sessão não pede confirmação de e-mail", async () => {
    mockSignUp.mockResolvedValue({ data: { session: { access_token: "x" } }, error: null });
    expect(await signUp("a@b.com", "12345678", "person")).toEqual({ ok: true, needsEmailConfirmation: false });
  });

  it("signIn traduz o erro de senha errada", async () => {
    mockSignIn.mockResolvedValue({ data: {}, error: { message: "Invalid login credentials" } });
    expect(await signIn("a@b.com", "errada")).toEqual({ ok: false, error: "E-mail ou senha incorretos." });
  });
});
