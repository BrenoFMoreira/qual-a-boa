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
