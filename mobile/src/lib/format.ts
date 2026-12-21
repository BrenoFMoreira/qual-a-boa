import { POST_DURATION_HOURS } from "@/constants/rules";

/** "agora", "há 15 min", "há 1h", "há 1h05". */
export function formatTimeAgo(isoDate: string, now: Date): string {
  const diffMinutes = Math.floor((now.getTime() - new Date(isoDate).getTime()) / 60_000);
  if (diffMinutes < 1) return "agora";
  if (diffMinutes < 60) return `há ${diffMinutes} min`;
  const hours = Math.floor(diffMinutes / 60);
  const minutes = diffMinutes % 60;
  return minutes === 0 ? `há ${hours}h` : `há ${hours}h${String(minutes).padStart(2, "0")}`;
}

/** "1 post nas últimas 2h", "3 posts nas últimas 2h" ou "Parado por enquanto". */
export function formatActivity(activePostCount: number): string {
  if (activePostCount === 0) return "Parado por enquanto";
  const word = activePostCount === 1 ? "post" : "posts";
  return `${activePostCount} ${word} nas últimas ${POST_DURATION_HOURS}h`;
}

/** Quanto falta para o post sumir: "some em 1h48", "some em 25 min", "sumindo". */
export function formatTimeLeft(expiresAt: string, now: Date): string {
  const minutes = Math.ceil((new Date(expiresAt).getTime() - now.getTime()) / 60_000);
  if (minutes <= 0) return "sumindo";
  if (minutes < 60) return `some em ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `some em ${hours}h` : `some em ${hours}h${String(rest).padStart(2, "0")}`;
}

/** Fração de vida que ainda resta ao post (1 = acabou de sair, 0 = sumiu). */
export function getLifeLeft(createdAt: string, expiresAt: string, now: Date): number {
  const start = new Date(createdAt).getTime();
  const end = new Date(expiresAt).getTime();
  if (end <= start) return 0;
  return Math.min(1, Math.max(0, (end - now.getTime()) / (end - start)));
}

/** "Bombando · 4 posts", "De boa · 1 post" ou "Parado por enquanto" (para listas curtas). */
export function formatHeat(activePostCount: number, vibeLabel: string | null): string {
  if (activePostCount === 0 || vibeLabel === null) return "Parado por enquanto";
  return `${vibeLabel} · ${activePostCount} ${activePostCount === 1 ? "post" : "posts"}`;
}
