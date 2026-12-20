import type { VenueCategory, VibeLevel } from "@/types/models";

export const CATEGORY_LABELS: Record<VenueCategory, string> = {
  bar: "Bar",
  balada: "Balada",
  boteco: "Boteco",
};

export const VIBE_LABELS: Record<VibeLevel, string> = {
  1: "De boa",
  2: "Animado",
  3: "Bombando",
};
