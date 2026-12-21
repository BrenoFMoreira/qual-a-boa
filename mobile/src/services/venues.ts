import { supabase } from "@/lib/supabase";
import { isVenueActive } from "@/lib/venue-status";
import type { Venue, VenueCategory, VenueHours } from "@/types/models";

// Locais do Supabase, com Instagram e horário de funcionamento. Posts: services/posts.ts.

/** Formato da linha no banco (snake_case). */
type VenueRow = {
  id: string;
  name: string;
  category: VenueCategory;
  neighborhood: string;
  address: string;
  latitude: number;
  longitude: number;
  instagram: string | null;
  photo_path: string | null;
  active_until: string | null;
  venue_hours: { weekday: number; opens_at: string; closes_at: string }[] | null;
};

const VENUE_COLUMNS =
  "id, name, category, neighborhood, address, latitude, longitude, instagram, photo_path, active_until, venue_hours(weekday, opens_at, closes_at)";

export function toVenue(row: VenueRow): Venue {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    neighborhood: row.neighborhood,
    address: row.address,
    latitude: row.latitude,
    longitude: row.longitude,
    instagram: row.instagram,
    photoUrl: row.photo_path ? supabase.storage.from("venue-photos").getPublicUrl(row.photo_path).data.publicUrl : null,
    activeUntil: row.active_until,
    hours: (row.venue_hours ?? []).map(
      (item): VenueHours => ({ weekday: item.weekday, opensAt: item.opens_at, closesAt: item.closes_at }),
    ),
  };
}

/** Os locais que aparecem no app. O dono recebe também o seu atrasado, que fica fora da lista. */
export async function fetchVenues(): Promise<Venue[]> {
  const { data, error } = await supabase.from("venues").select(VENUE_COLUMNS).order("name");
  if (error) throw new Error(`Erro ao carregar locais: ${error.message}`);
  const now = new Date();
  return (data as unknown as VenueRow[]).map(toVenue).filter((venue) => isVenueActive(venue.activeUntil, now));
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function fetchVenueById(id: string): Promise<Venue | null> {
  // Link velho/errado (ex.: "/venue/v1") → "não encontrado", sem ir ao banco.
  if (!UUID_PATTERN.test(id)) return null;
  const { data, error } = await supabase.from("venues").select(VENUE_COLUMNS).eq("id", id).maybeSingle();
  if (error) throw new Error(`Erro ao carregar o local: ${error.message}`);
  return data ? toVenue(data as unknown as VenueRow) : null;
}
