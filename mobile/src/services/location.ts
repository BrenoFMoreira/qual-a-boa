import * as Location from "expo-location";

// Localização: lida UMA vez, só na hora de postar. Nada em segundo plano,
// nada salvo no aparelho nem no banco (o servidor usa e descarta).

export type Coordinates = { latitude: number; longitude: number };

export type LocationResult =
  | { ok: true; coords: Coordinates }
  | { ok: false; reason: "denied" | "unavailable" };

export async function getCurrentCoordinates(): Promise<LocationResult> {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (permission.status !== "granted") return { ok: false, reason: "denied" };

  try {
    const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
    return { ok: true, coords: { latitude: position.coords.latitude, longitude: position.coords.longitude } };
  } catch {
    return { ok: false, reason: "unavailable" };
  }
}
