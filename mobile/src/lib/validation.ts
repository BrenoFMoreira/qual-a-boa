// Validações dos formulários de conta. Funções puras = fáceis de testar.
// As mesmas regras existem no banco (a validação aqui é só para dar
// resposta rápida; quem garante é o servidor).

export const USERNAME_PATTERN = /^[a-z0-9._]{3,20}$/;
export const PASSWORD_MIN_LENGTH = 8;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Deixa o nome no formato do banco: sem espaços nas pontas e minúsculo. */
export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

export function validateUsername(raw: string): string | null {
  const username = normalizeUsername(raw);
  if (username.length < 3 || username.length > 20) return "O nome de usuário precisa ter de 3 a 20 caracteres.";
  if (!USERNAME_PATTERN.test(username)) return "Use só letras, números, ponto e _ (sem espaço nem acento).";
  return null;
}

export function validateEmail(raw: string): string | null {
  return EMAIL_PATTERN.test(raw.trim()) ? null : "Digite um e-mail válido.";
}

export function validatePassword(password: string): string | null {
  return password.length >= PASSWORD_MIN_LENGTH ? null : `A senha precisa ter pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`;
}

/** Traduz os erros mais comuns do Supabase Auth para português. */
export function translateAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login credentials")) return "E-mail ou senha incorretos.";
  if (lower.includes("email not confirmed")) return "Confirme seu e-mail pelo link que enviamos antes de entrar.";
  if (lower.includes("already registered") || lower.includes("already been registered")) return "Esse e-mail já tem conta. Tente entrar.";
  if (lower.includes("rate limit") || lower.includes("too many")) return "Muitas tentativas. Espere um pouco e tente de novo.";
  if (lower.includes("password")) return "Senha fraca. Use pelo menos 8 caracteres.";
  if (lower.includes("database error")) return "Não deu para criar a conta. Tente outro nome de usuário.";
  if (lower.includes("network") || lower.includes("fetch")) return "Sem conexão. Confira sua internet.";
  return "Algo deu errado. Tente de novo.";
}
