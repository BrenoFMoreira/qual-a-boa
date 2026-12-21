import { supabase } from "@/lib/supabase";
import { normalizeUsername } from "@/lib/validation";
import type { AccountType, LevelInfo, Profile, Title } from "@/types/models";

/** Linha de profiles + campo calculado current_streak + títulos desbloqueados. */
type ProfileRow = {
  id: string;
  account_type: AccountType;
  username: string;
  points: number;
  level: number;
  current_streak: number;
  selected_title_id: string | null;
  user_titles: { title_id: string }[] | null;
};

export function toProfile(row: ProfileRow): Profile {
  return {
    id: row.id,
    accountType: row.account_type,
    username: row.username,
    points: row.points,
    level: row.level,
    streakWeeks: row.current_streak, // já considera streak quebrada (0)
    selectedTitleId: row.selected_title_id,
    unlockedTitleIds: (row.user_titles ?? []).map((item) => item.title_id),
  };
}

/** Perfil de quem está logado. */
export async function fetchMyProfile(): Promise<Profile> {
  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData.session?.user.id;
  if (!userId) throw new Error("Ninguém logado.");

  const { data, error } = await supabase
    .from("profiles")
    .select("id, account_type, username, points, level, current_streak, selected_title_id, user_titles(title_id)")
    .eq("id", userId)
    .single();
  if (error) throw new Error(`Erro ao carregar o perfil: ${error.message}`);
  return toProfile(data as unknown as ProfileRow);
}

/**
 * Catálogo de títulos (configurável no banco). Títulos secretos só vêm
 * depois de desbloqueados: o banco esconde os outros (RLS).
 */
export async function fetchTitles(): Promise<Title[]> {
  const { data, error } = await supabase
    .from("titles")
    .select("id, name, description, secret")
    .order("sort_order");
  if (error) throw new Error(`Erro ao carregar títulos: ${error.message}`);
  return data as Title[];
}

/** Escolhe o título exibido (null = nenhum). O servidor confere o desbloqueio. */
export async function selectTitle(titleId: string | null): Promise<{ ok: true } | { ok: false; error: string }> {
  const { error } = await supabase.rpc("select_title", { p_title_id: titleId });
  if (!error) return { ok: true };
  if (error.message.includes("TITLE_LOCKED")) return { ok: false, error: "Esse título ainda está bloqueado." };
  return { ok: false, error: "Não deu para trocar o título. Tente de novo." };
}

/** Troca o nome que aparece nos posts. */
export async function updateUsername(username: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const { data } = await supabase.auth.getSession();
  const userId = data.session?.user.id;
  if (!userId) return { ok: false, error: "Sua sessão expirou. Entre de novo." };
  const { error } = await supabase.from("profiles").update({ username: normalizeUsername(username) }).eq("id", userId);
  if (!error) return { ok: true };
  if (error.code === "23505") return { ok: false, error: "Esse nome já existe. Escolha outro." };
  return { ok: false, error: "Não deu para trocar o nome. Tente de novo." };
}

/** Escada de níveis (configurável no banco). */
export async function fetchLevels(): Promise<LevelInfo[]> {
  const { data, error } = await supabase.from("levels").select("level, min_points, name").order("level");
  if (error) throw new Error(`Erro ao carregar níveis: ${error.message}`);
  return (data as { level: number; min_points: number; name: string }[]).map((row) => ({
    level: row.level,
    minPoints: row.min_points,
    name: row.name,
  }));
}
