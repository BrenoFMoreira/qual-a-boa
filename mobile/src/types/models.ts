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
  /** @ do Instagram sem o "@" (null = não cadastrado). */
  instagram?: string | null;
  /** Foto escolhida pelo estabelecimento (null = usa o ícone da categoria). */
  photoUrl?: string | null;
  /** Mensalidade paga até esta data (null = local da equipe, não paga). */
  activeUntil?: string | null;
  /** Horário de funcionamento (vazio = não informado). */
  hours?: VenueHours[];
};

/** Um dia de funcionamento, no horário de BH. */
export type VenueHours = {
  weekday: number; // 0 = domingo ... 6 = sábado (dia em que abre)
  opensAt: string; // "18:00" ou "18:00:00"
  closesAt: string; // menor ou igual a opensAt = fecha no dia seguinte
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
  /** Foto do story (caminho no armazenamento; null = post sem foto). */
  photoPath: string | null;
  createdAt: string; // data ISO, ex.: "2026-10-18T23:00:00.000Z"
  expiresAt: string; // createdAt + 2h
};

/** Uma foto no ar: person = veio num post; house = story pago do estabelecimento. */
export type Story = {
  id: string;
  kind: "person" | "house";
  author: string | null; // null no story da casa
  vibe: VibeLevel | null; // null no story da casa
  text: string | null;
  photoUrl: string;
  photoPath: string;
  createdAt: string;
  isMine: boolean;
};

export type Title = {
  id: string;
  name: string;
  description: string;
  secret: boolean; // easter egg: só aparece depois de desbloqueado
};

/** person = quem sai; venue = conta de estabelecimento. Escolhido no cadastro, não muda. */
export type AccountType = "person" | "venue";

export type Profile = {
  id: string;
  accountType: AccountType;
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
