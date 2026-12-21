import { supabase } from "@/lib/supabase";
import { discardStoryPhoto, getStoryPhotoUrls, uploadStoryPhoto, type Photo } from "@/services/photos";
import { fetchActivePosts } from "@/services/posts";
import type { Post, Story } from "@/types/models";

// Stories de um local: a foto que veio num post de pessoa e o story do
// próprio estabelecimento (pago, marcado como publicidade).

type HouseStoryRow = { id: string; venue_id: string; user_id: string; photo_path: string; caption: string | null; created_at: string };

export type StoryResult = { ok: true } | { ok: false; error: string };

/** Junta os dois tipos. Primeiro os da casa, depois os das pessoas (do mais novo ao mais antigo). */
export function buildStories(house: HouseStoryRow[], posts: Post[], urls: Map<string, string>, myId: string | null): Story[] {
  type Draft = Omit<Story, "photoUrl" | "photoPath"> & { photoUrl: string | undefined; photoPath: string | null };
  const fromHouse = house.map((row): Draft => ({
    id: row.id,
    kind: "house",
    author: null,
    vibe: null,
    text: row.caption,
    photoUrl: urls.get(row.photo_path),
    photoPath: row.photo_path,
    createdAt: row.created_at,
    isMine: row.user_id === myId,
  }));
  const fromPeople = posts.map((post): Draft => ({
    id: post.id,
    kind: "person",
    author: post.username,
    vibe: post.vibe,
    text: post.comment,
    photoUrl: post.photoPath ? urls.get(post.photoPath) : undefined,
    photoPath: post.photoPath,
    createdAt: post.createdAt,
    isMine: post.userId === myId,
  }));
  return [...fromHouse, ...fromPeople].filter((story): story is Story => story.photoUrl !== undefined);
}

export async function fetchStories(venueId: string): Promise<Story[]> {
  const [posts, house, session] = await Promise.all([
    fetchActivePosts(venueId),
    supabase
      .from("venue_stories")
      .select("id, venue_id, user_id, photo_path, caption, created_at")
      .eq("venue_id", venueId)
      .order("created_at", { ascending: false }),
    supabase.auth.getSession(),
  ]);
  if (house.error) throw new Error(`Erro ao carregar stories: ${house.error.message}`);
  const houseRows = house.data as HouseStoryRow[];
  const paths = [...houseRows.map((row) => row.photo_path), ...posts.flatMap((post) => post.photoPath ?? [])];
  return buildStories(houseRows, posts, await getStoryPhotoUrls(paths), session.data.session?.user.id ?? null);
}

/** Ids dos locais com story da casa no ar (o servidor só devolve os que valem agora). */
export async function fetchVenuesWithHouseStory(): Promise<Set<string>> {
  const { data, error } = await supabase.from("venue_stories").select("venue_id");
  if (error) throw new Error(`Erro ao carregar stories: ${error.message}`);
  return new Set((data as { venue_id: string }[]).map((row) => row.venue_id));
}

export function translateStoryError(message: string): string {
  if (message.includes("VENUE_NOT_ACTIVE")) return "A mensalidade precisa estar em dia para postar stories.";
  if (message.includes("STORY_LIMIT_REACHED")) return "O limite é de 10 stories por dia.";
  if (message.includes("NOT_VENUE_MANAGER")) return "Sua conta não administra este local.";
  if (message.includes("NOT_AUTHENTICATED")) return "Sua sessão expirou. Entre de novo.";
  if (message.includes("row-level security")) return "Você já enviou muitas fotos hoje. Tente amanhã.";
  if (/fetch|network/i.test(message)) return "Sem conexão. Confira sua internet.";
  return "Não deu certo. Tente de novo.";
}

/** Story do estabelecimento: fica 24 horas no ar. */
export async function publishHouseStory(venueId: string, photo: Photo, caption: string): Promise<StoryResult> {
  let path: string;
  try {
    path = await uploadStoryPhoto(photo);
  } catch (error) {
    return { ok: false, error: translateStoryError(error instanceof Error ? error.message : "") };
  }
  const { error } = await supabase.rpc("create_venue_story", {
    p_venue_id: venueId,
    p_photo_path: path,
    p_caption: caption.trim() === "" ? null : caption.trim(),
  });
  if (!error) return { ok: true };
  await discardStoryPhoto(path);
  return { ok: false, error: translateStoryError(error.message) };
}

/** O servidor recebe só um dos ids: o do post da pessoa ou o do story da casa. */
function storyParam(story: Story) {
  return story.kind === "house" ? { p_venue_story_id: story.id } : { p_post_id: story.id };
}

export async function deleteStory(story: Story): Promise<StoryResult> {
  const { error } = await supabase.rpc("delete_story", storyParam(story));
  if (error) return { ok: false, error: translateStoryError(error.message) };
  await discardStoryPhoto(story.photoPath); // apagou o story: o arquivo da foto vai junto
  return { ok: true };
}

export async function reportStory(story: Story): Promise<StoryResult> {
  const { error } = await supabase.rpc("report_story", storyParam(story));
  return error ? { ok: false, error: translateStoryError(error.message) } : { ok: true };
}
