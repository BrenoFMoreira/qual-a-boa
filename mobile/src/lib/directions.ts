// Links de rota até o local. São links "universais" (https): no iPhone abrem
// o app se estiver instalado; senão, abrem no navegador. Não precisam de
// permissão nem de configuração extra no app.

export type DirectionsApp = "waze" | "apple" | "google";

export const DIRECTIONS_APP_LABELS: Record<DirectionsApp, string> = {
  waze: "Waze",
  apple: "Apple Maps",
  google: "Google Maps",
};

type Destination = { name: string; latitude: number; longitude: number };

export function getDirectionsUrl(app: DirectionsApp, { name, latitude, longitude }: Destination): string {
  const coords = `${latitude},${longitude}`;
  switch (app) {
    case "waze":
      return `https://waze.com/ul?ll=${coords}&navigate=yes`;
    case "apple":
      return `https://maps.apple.com/?daddr=${coords}&q=${encodeURIComponent(name)}`;
    case "google":
      return `https://www.google.com/maps/dir/?api=1&destination=${coords}`;
  }
}
