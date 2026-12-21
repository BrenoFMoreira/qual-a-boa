import { Platform, StyleSheet } from "react-native";
import MapView, { Marker } from "react-native-maps";

import { VenueMarker } from "@/components/VenueMarker";
import { getMarkerStatus, getRegionForVenues } from "@/lib/map";
import type { VenueRanking } from "@/lib/ranking";

export type VenueMapProps = {
  rankings: VenueRanking[];
  /** Locais com story da casa no ar. */
  storyVenueIds?: ReadonlySet<string>;
  /** Tocou num marcador (id) ou no mapa vazio (null). */
  onSelectVenue: (venueId: string | null) => void;
  /** Espaço que o topo e a gaveta ocupam, para o mapa não esconder locais embaixo deles. */
  insets?: { top: number; bottom: number };
};

// Mapa nativo em tela cheia (Apple Maps no iPhone, sem custo e sem chave), na
// versão "muted", que apaga as cores do mapa para os locais aparecerem.
// A posição do usuário NÃO é mostrada: a regra do app é ler a localização só na
// hora de postar. A versão web fica em VenueMap.web.tsx.
export function VenueMap({ rankings, storyVenueIds, onSelectVenue, insets }: VenueMapProps) {
  return (
    <MapView
      style={StyleSheet.absoluteFill}
      initialRegion={getRegionForVenues(rankings.map((item) => item.venue))}
      mapType={Platform.OS === "ios" ? "mutedStandard" : "standard"}
      userInterfaceStyle="dark"
      showsPointsOfInterests={false}
      showsCompass={false}
      toolbarEnabled={false}
      mapPadding={{ top: insets?.top ?? 0, bottom: insets?.bottom ?? 0, left: 0, right: 0 }}
      onPress={(event) => {
        // No iPhone, tocar num marcador também avisa o mapa: ignora esse aviso.
        if (event.nativeEvent.action !== "marker-press") onSelectVenue(null);
      }}
    >
      {rankings.map((item) => {
        const status = getMarkerStatus(item);
        return (
          <Marker
            key={item.venue.id}
            coordinate={{ latitude: item.venue.latitude, longitude: item.venue.longitude }}
            anchor={{ x: 0.5, y: 0.5 }}
            tracksViewChanges={Platform.OS === "android"}
            zIndex={status.level}
            onPress={() => onSelectVenue(item.venue.id)}
            accessibilityLabel={`${item.venue.name}: ${status.isActive ? `${status.label} posts` : "parado"}`}
          >
            <VenueMarker venue={item.venue} level={status.level} hasStory={storyVenueIds?.has(item.venue.id)} />
          </Marker>
        );
      })}
    </MapView>
  );
}
