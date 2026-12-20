import type { Profile, Title } from "@/types/models";

// Os títulos secretos abaixo são PROVISÓRIOS: a lista real de easter eggs
// será definida pelo usuário antes da Etapa 9.
export const MOCK_TITLES: Title[] = [
  { id: "inimigo-do-fim", name: "Inimigo do fim", description: "Fez check-in depois das 3h", secret: false },
  { id: "rei-da-noite", name: "Rei da noite", description: "Chegou ao nível 3", secret: false },
  { id: "rainha-baladeira", name: "Rainha baladeira", description: "Fez check-in em 5 baladas diferentes", secret: false },
  { id: "secreto-1", name: "Coruja de Santa Tereza", description: "Easter egg provisório", secret: true },
  { id: "secreto-2", name: "Lenda da Savassi", description: "Easter egg provisório", secret: true },
];

export const MOCK_PROFILE: Profile = {
  id: "user-voce",
  username: "noturno.bh",
  points: 340,
  level: 3,
  streakWeeks: 4,
  selectedTitleId: "inimigo-do-fim",
  unlockedTitleIds: ["inimigo-do-fim", "rei-da-noite"],
};
