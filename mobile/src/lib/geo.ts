// Distâncias no celular, só para ordenar e explicar a lista da tela de postar.
// Quem decide se o post vale (raio de 100 m) é o servidor; nada disto é salvo.

export type LatLng = { latitude: number; longitude: number };

const EARTH_RADIUS_M = 6_371_000;

function toRad(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/** Distância em metros entre dois pontos (fórmula de haversine). */
export function distanceInMeters(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

/** "40 m", "380 m", "1,2 km". */
export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters / 5) * 5} m`;
  return `${(meters / 1000).toFixed(1).replace(".", ",")} km`;
}

/** Os itens com a distância até `from`, do mais perto para o mais longe. */
export function sortByDistance<T extends LatLng>(items: T[], from: LatLng): { item: T; meters: number }[] {
  return items
    .map((item) => ({ item, meters: distanceInMeters(from, item) }))
    .sort((a, b) => a.meters - b.meters);
}
