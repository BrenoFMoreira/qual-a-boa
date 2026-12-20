import { getDirectionsUrl } from "@/lib/directions";

const venue = { name: "Bar & Cia", latitude: -19.93, longitude: -43.94 };

describe("getDirectionsUrl", () => {
  it("Waze já abre navegando", () => {
    expect(getDirectionsUrl("waze", venue)).toBe("https://waze.com/ul?ll=-19.93,-43.94&navigate=yes");
  });
  it("Apple Maps com destino e nome codificado", () => {
    expect(getDirectionsUrl("apple", venue)).toBe("https://maps.apple.com/?daddr=-19.93,-43.94&q=Bar%20%26%20Cia");
  });
  it("Google Maps em modo rota", () => {
    expect(getDirectionsUrl("google", venue)).toBe(
      "https://www.google.com/maps/dir/?api=1&destination=-19.93,-43.94",
    );
  });
});
