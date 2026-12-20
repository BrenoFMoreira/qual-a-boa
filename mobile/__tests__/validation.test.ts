import { normalizeUsername, translateAuthError, validateEmail, validatePassword, validateUsername } from "@/lib/validation";

describe("validateUsername", () => {
  it.each(["noturno.bh", "ana_bh", "abc", "a".repeat(20), "  Maiusculo  "])("aceita %p", (name) => {
    expect(validateUsername(name)).toBeNull();
  });
  it.each(["ab", "a".repeat(21), "com espaço", "joão", "nome!", ""])("recusa %p", (name) => {
    expect(validateUsername(name)).not.toBeNull();
  });
  it("normaliza para minúsculo e sem espaços nas pontas", () => {
    expect(normalizeUsername("  Noturno.BH ")).toBe("noturno.bh");
  });
});

describe("validateEmail", () => {
  it("aceita e-mail comum", () => expect(validateEmail(" voce@email.com ")).toBeNull());
  it.each(["", "voce", "voce@", "voce@email", "a b@c.com"])("recusa %p", (email) => {
    expect(validateEmail(email)).not.toBeNull();
  });
});

describe("validatePassword", () => {
  it("exige 8 caracteres", () => {
    expect(validatePassword("1234567")).not.toBeNull();
    expect(validatePassword("12345678")).toBeNull();
  });
});

describe("translateAuthError", () => {
  it.each([
    ["Invalid login credentials", "E-mail ou senha incorretos."],
    ["Email not confirmed", "Confirme seu e-mail pelo link que enviamos antes de entrar."],
    ["User already registered", "Esse e-mail já tem conta. Tente entrar."],
    ["Database error saving new user", "Não deu para criar a conta. Tente outro nome de usuário."],
    ["algo estranho", "Algo deu errado. Tente de novo."],
  ])("%p → %p", (message, expected) => {
    expect(translateAuthError(message)).toBe(expected);
  });
});
