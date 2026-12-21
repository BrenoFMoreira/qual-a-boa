/** Mensalidade em dia? Sem data = local da equipe, que não paga. (O servidor confere a mesma regra.) */
export function isVenueActive(activeUntil: string | null | undefined, now: Date): boolean {
  return !activeUntil || new Date(activeUntil).getTime() > now.getTime();
}
