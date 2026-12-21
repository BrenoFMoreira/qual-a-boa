import { colors, heat } from "@/constants/theme";
import { toVibeLevel } from "@/lib/posts";
import type { VenueRanking } from "@/lib/ranking";
import type { Venue } from "@/types/models";

export type MarkerStatus = { label: string; color: string; isActive: boolean; level: 0 | 1 | 2 | 3 };

// Anel dos marcadores: cinza = parado; o mesmo verde suave, mais forte quanto mais animado.
export const MARKER_COLORS = {
  idle: colors.faint,
  1: heat[1],
  2: heat[2],
  3: heat[3],
} as const;

/** Como o marcador do local aparece no mapa. */
export function getMarkerStatus(ranking: VenueRanking): MarkerStatus {
  if (ranking.activePostCount === 0 || ranking.averageVibe === null) {
    return { label: "", color: MARKER_COLORS.idle, isActive: false, level: 0 };
  }
  const level = toVibeLevel(ranking.averageVibe);
  return { label: String(ranking.activePostCount), color: MARKER_COLORS[level], isActive: true, level };
}

export type Region = { latitude: number; longitude: number; latitudeDelta: number; longitudeDelta: number };

/** Centro de BH (Praça Sete), usado quando não há locais. */
export const BH_REGION: Region = { latitude: -19.9191, longitude: -43.9386, latitudeDelta: 0.06, longitudeDelta: 0.06 };

/** Enquadra todos os locais com uma margem de 40% em volta. */
export function getRegionForVenues(venues: Venue[]): Region {
  if (venues.length === 0) return BH_REGION;
  const lats = venues.map((venue) => venue.latitude);
  const lons = venues.map((venue) => venue.longitude);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLon = Math.min(...lons);
  const maxLon = Math.max(...lons);
  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLon + maxLon) / 2,
    latitudeDelta: Math.max((maxLat - minLat) * 1.4, 0.01),
    longitudeDelta: Math.max((maxLon - minLon) * 1.4, 0.01),
  };
}
