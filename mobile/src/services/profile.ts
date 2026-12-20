import { MOCK_TITLES } from "@/data/mock-profile";
import { supabase } from "@/lib/supabase";
import type { LevelInfo, Profile, Title } from "@/types/models";

/** Linha da tabela profiles (snake_case). */
type ProfileRow = {
  id: string;
  username: string;
  points: number;
  level: number;
  streak_weeks: number;
  selected_title_id: string | null;
};

export function toProfile(row: ProfileRow): Profile {
  return {
    id: row.id,
    username: row.username,
    points: row.points,
    level: row.level,
    streakWeeks: row.streak_weeks,
    selectedTitleId: row.selected_title_id,
    unlockedTitleIds: [], // desbloqueios entram na Etapa 9
  };
}

/** Perfil de quem está logado. */
export async function fetchMyProfile(): Promise<Profile> {
  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData.session?.user.id;
  if (!userId) throw new Error("Ninguém logado.");

  const { data, error } = await supabase
    .from("profiles")
    .select("id, username, points, level, streak_weeks, selected_title_id")
    .eq("id", userId)
    .single();
  if (error) throw new Error(`Erro ao carregar o perfil: ${error.message}`);
  return toProfile(data as ProfileRow);
}

/** Catálogo de títulos: ainda local (vai para o banco na Etapa 9). */
export async function fetchTitles(): Promise<Title[]> {
  return MOCK_TITLES;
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
