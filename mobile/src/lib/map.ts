import { toVibeLevel } from "@/lib/posts";
import type { VenueRanking } from "@/lib/ranking";
import type { Venue } from "@/types/models";

export type MarkerStatus = { label: string; color: string; isActive: boolean };

// Cores dos marcadores: cinza = parado; amarelo/laranja/vermelho = de boa/animado/bombando.
export const MARKER_COLORS = {
  idle: "#6b6385",
  1: "#f5c542",
  2: "#ff9f1c",
  3: "#ff3b5c",
} as const;

/** Como o marcador do local aparece no mapa. */
export function getMarkerStatus(ranking: VenueRanking): MarkerStatus {
  if (ranking.activePostCount === 0 || ranking.averageVibe === null) {
    return { label: "💤", color: MARKER_COLORS.idle, isActive: false };
  }
  const level = toVibeLevel(ranking.averageVibe);
  return { label: `🔥 ${ranking.activePostCount}`, color: MARKER_COLORS[level], isActive: true };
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
