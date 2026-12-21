import { supabase } from "@/lib/supabase";
import type { Coordinates } from "@/services/location";
import { discardStoryPhoto, uploadStoryPhoto, type Photo } from "@/services/photos";
import type { Post, VibeLevel } from "@/types/models";

// Posts "tá rolando" do banco. Criar post é SEMPRE pela função
// create_post do servidor, que aplica as regras (local aberto, 100 m, 2h, limite de 2 por local).

/** Linha de posts com o nome de usuário embutido (join com profiles). */
type PostRow = {
  id: string;
  venue_id: string;
  user_id: string;
  vibe: number;
  comment: string | null;
  photo_path: string | null;
  created_at: string;
  expires_at: string;
  profiles: { username: string } | null;
};

const POST_COLUMNS = "id, venue_id, user_id, vibe, comment, photo_path, created_at, expires_at, profiles(username)";

export function toPost(row: PostRow): Post {
  return {
    id: row.id,
    venueId: row.venue_id,
    userId: row.user_id,
    username: row.profiles?.username ?? "alguém",
    vibe: row.vibe as VibeLevel,
    comment: row.comment,
    photoPath: row.photo_path,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
  };
}

/** Só posts ainda válidos (expires_at no futuro), do mais novo ao mais antigo. */
export async function fetchActivePosts(venueId?: string): Promise<Post[]> {
  let query = supabase
    .from("posts")
    .select(POST_COLUMNS)
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false });
  if (venueId !== undefined) query = query.eq("venue_id", venueId);

  const { data, error } = await query;
  if (error) throw new Error(`Erro ao carregar posts: ${error.message}`);
  return (data as unknown as PostRow[]).map(toPost);
}

export type CreatePostResult = { ok: true } | { ok: false; error: string };

/** Traduz os erros da função create_post para português. */
export function translatePostError(message: string): string {
  const tooFar = message.match(/TOO_FAR:(\d+)/);
  if (tooFar) return `Você está a ${formatDistance(Number(tooFar[1]))} daqui. Só dá para postar a até 100 m do local.`;
  if (message.includes("VENUE_CLOSED")) return "O local está fechado agora. Dá para postar quando ele abrir.";
  if (message.includes("VENUE_ACCOUNT_CANNOT_POST")) return "Conta de estabelecimento não posta aqui.";
  if (message.includes("INVALID_LOCATION")) return "Não deu para confirmar sua localização. Tente de novo.";
  if (message.includes("POST_LIMIT_REACHED")) return "Você já postou 2 vezes aqui nas últimas 2 horas. Volte mais tarde!";
  if (message.includes("row-level security")) return "Você já enviou muitas fotos hoje. Poste sem foto.";
  if (message.includes("INVALID_PHOTO")) return "A foto não chegou. Tente de novo.";
  if (message.includes("NOT_AUTHENTICATED")) return "Sua sessão expirou. Entre de novo.";
  if (message.includes("VENUE_NOT_FOUND")) return "Esse local não existe mais.";
  if (message.includes("comment_check")) return "O comentário pode ter no máximo 140 caracteres.";
  if (message.toLowerCase().includes("fetch") || message.toLowerCase().includes("network")) return "Sem conexão. Confira sua internet.";
  return "Não deu para postar. Tente de novo.";
}

/** 850 → "850 m"; 2300 → "2,3 km". */
export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1).replace(".", ",")} km`;
}

export async function createPost(
  venueId: string,
  vibe: VibeLevel,
  comment: string,
  coords: Coordinates,
  photo: Photo | null = null,
): Promise<CreatePostResult> {
  let photoPath: string | null = null;
  if (photo !== null) {
    try {
      photoPath = await uploadStoryPhoto(photo);
    } catch (error) {
      return { ok: false, error: translatePostError(error instanceof Error ? error.message : "") };
    }
  }
  const { error } = await supabase.rpc("create_post", {
    p_venue_id: venueId,
    p_vibe: vibe,
    p_latitude: coords.latitude,
    p_longitude: coords.longitude,
    p_comment: comment.trim() === "" ? null : comment.trim(),
    p_photo_path: photoPath,
  });
  if (!error) return { ok: true };
  if (photoPath !== null) await discardStoryPhoto(photoPath); // o post foi recusado: a foto não fica guardada
  return { ok: false, error: translatePostError(error.message) };
}
