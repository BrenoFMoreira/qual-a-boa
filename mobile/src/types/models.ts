// "Formatos" dos dados do app. Na Etapa 3 viram tabelas no banco;
// os nomes aqui ficam em camelCase (padrão JS) e o service converte.

export type VenueCategory = "bar" | "balada" | "boteco" | "pub" | "show";

export type Venue = {
  id: string;
  name: string;
  category: VenueCategory;
  neighborhood: string;
  address: string;
  latitude: number;
  longitude: number;
};

/** Nível de animação: 1 = de boa, 2 = animado, 3 = bombando. */
export type VibeLevel = 1 | 2 | 3;

export type Post = {
  id: string;
  venueId: string;
  userId: string;
  username: string;
  vibe: VibeLevel;
  comment: string | null; // opcional: null quando o usuário não escreve nada
  createdAt: string; // data ISO, ex.: "2026-10-18T23:00:00.000Z"
  expiresAt: string; // createdAt + 2h
};

export type Title = {
  id: string;
  name: string;
  description: string;
  secret: boolean; // easter egg: só aparece depois de desbloqueado
};

export type Profile = {
  id: string;
  username: string;
  points: number;
  level: number;
  streakWeeks: number;
  selectedTitleId: string | null;
  unlockedTitleIds: string[];
};

/** Faixa de nível (vem da tabela levels do banco). */
export type LevelInfo = {
  level: number;
  minPoints: number;
  name: string;
};
