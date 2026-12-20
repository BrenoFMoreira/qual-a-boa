import { buildMockPosts } from "@/data/mock-posts";
import { MOCK_VENUES } from "@/data/mock-venues";
import { supabase } from "@/lib/supabase";
import type { Post, Venue, VenueCategory } from "@/types/models";

// As telas só conhecem ESTAS funções. Etapa 4: locais vêm do Supabase;
// posts continuam falsos até a Etapa 6.

/** Formato da linha no banco (snake_case). */
type VenueRow = {
  id: string;
  name: string;
  category: VenueCategory;
  neighborhood: string;
  address: string;
  latitude: number;
  longitude: number;
};

const VENUE_COLUMNS = "id, name, category, neighborhood, address, latitude, longitude";

export function toVenue(row: VenueRow): Venue {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    neighborhood: row.neighborhood,
    address: row.address,
    latitude: row.latitude,
    longitude: row.longitude,
  };
}

export async function fetchVenues(): Promise<Venue[]> {
  const { data, error } = await supabase.from("venues").select(VENUE_COLUMNS).order("name");
  if (error) throw new Error(`Erro ao carregar locais: ${error.message}`);
  return (data as VenueRow[]).map(toVenue);
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function fetchVenueById(id: string): Promise<Venue | null> {
  // Link velho/errado (ex.: "/venue/v1") → "não encontrado", sem ir ao banco.
  if (!UUID_PATTERN.test(id)) return null;
  const { data, error } = await supabase.from("venues").select(VENUE_COLUMNS).eq("id", id).maybeSingle();
  if (error) throw new Error(`Erro ao carregar o local: ${error.message}`);
  return data ? toVenue(data as VenueRow) : null;
}

/**
 * Posts falsos (até a Etapa 6). Os mocks usam ids "v1".."v8"; aqui
 * trocamos pelo id real do banco, casando pelo nome do local.
 */
export async function fetchPosts(): Promise<Post[]> {
  const venues = await fetchVenues();
  const realIdByName = new Map(venues.map((venue) => [venue.name, venue.id]));
  const realIdByMockId = new Map(
    MOCK_VENUES.map((mock) => [mock.id, realIdByName.get(mock.name) ?? mock.id]),
  );
  return buildMockPosts(new Date()).map((post) => ({
    ...post,
    venueId: realIdByMockId.get(post.venueId) ?? post.venueId,
  }));
}

export async function fetchPostsByVenue(venueId: string): Promise<Post[]> {
  const posts = await fetchPosts();
  return posts.filter((post) => post.venueId === venueId);
}
