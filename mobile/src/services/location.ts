import * as Location from "expo-location";
import { Platform } from "react-native";

// Localização: lida só durante a postagem (a tela de postar já começa a buscar
// ao abrir, para ganhar tempo). Nada em segundo plano, nada salvo no aparelho
// nem no banco (o servidor usa e descarta).

export type Coordinates = { latitude: number; longitude: number };

export type LocationResult =
  | { ok: true; coords: Coordinates }
  | { ok: false; reason: "denied" | "unavailable" };

/** Posição que o iPhone já tem serve se for recente e precisa (o raio é 100 m). */
export const RECENT_POSITION_MAX_AGE_MS = 30_000;
export const RECENT_POSITION_MIN_ACCURACY_M = 50;

function toResult(position: Location.LocationObject): LocationResult {
  return { ok: true, coords: { latitude: position.coords.latitude, longitude: position.coords.longitude } };
}

export async function getCurrentCoordinates(): Promise<LocationResult> {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (permission.status !== "granted") return { ok: false, reason: "denied" };

  // 1) Atalho instantâneo: posição recente e precisa que o aparelho já sabe.
  try {
    const last = await Location.getLastKnownPositionAsync({
      maxAge: RECENT_POSITION_MAX_AGE_MS,
      requiredAccuracy: RECENT_POSITION_MIN_ACCURACY_M,
    });
    if (last) return toResult(last);
  } catch {
    // sem posição guardada: segue para a leitura do GPS
  }

  // 2) Leitura nova do GPS (mais lenta, alta precisão).
  try {
    return toResult(await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }));
  } catch {
    return { ok: false, reason: "unavailable" };
  }
}

/**
 * Acha o ponto de um endereço (cadastro do estabelecimento). Não lê a posição
 * da pessoa. null = não achou; aí o dono marca o ponto no mapa.
 */
export async function geocodeAddress(address: string): Promise<Coordinates | null> {
  try {
    // O Android só procura endereços com a permissão liberada; o iPhone não precisa.
    if (Platform.OS === "android" && !(await Location.requestForegroundPermissionsAsync()).granted) return null;
    const [found] = await Location.geocodeAsync(address);
    return found ? { latitude: found.latitude, longitude: found.longitude } : null;
  } catch {
    return null;
  }
}
