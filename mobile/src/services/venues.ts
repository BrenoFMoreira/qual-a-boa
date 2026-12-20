import { supabase } from "@/lib/supabase";
import type { Venue, VenueCategory } from "@/types/models";

// Locais (bares, baladas, botecos) do Supabase. Posts: services/posts.ts.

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
