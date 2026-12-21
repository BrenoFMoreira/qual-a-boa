import { supabase } from "@/lib/supabase";
import { normalizeUsername, translateAuthError } from "@/lib/validation";
import type { AccountType } from "@/types/models";

// Resultado simples para as telas: ok, ou uma mensagem em português.
export type AuthResult = { ok: true; needsEmailConfirmation?: boolean } | { ok: false; error: string };

export async function isUsernameAvailable(username: string): Promise<boolean> {
  const { data, error } = await supabase.rpc("is_username_available", { candidate: normalizeUsername(username) });
  if (error) throw new Error(error.message);
  return data === true;
}

export async function signUp(email: string, password: string, username: string, accountType: AccountType): Promise<AuthResult> {
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    // Vai para raw_user_meta_data; o trigger do banco cria o perfil com ele.
    options: { data: { username: normalizeUsername(username), account_type: accountType } },
  });
  if (error) return { ok: false, error: translateAuthError(error.message) };
  // Sem sessão = o Supabase exige confirmar o e-mail antes de entrar.
  return { ok: true, needsEmailConfirmation: data.session === null };
}

export async function signIn(email: string, password: string): Promise<AuthResult> {
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) return { ok: false, error: translateAuthError(error.message) };
  return { ok: true };
}

export async function signOut(): Promise<void> {
  await supabase.auth.signOut();
}
