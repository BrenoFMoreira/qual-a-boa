import { Pressable, StyleSheet, Text } from "react-native";

import { VenueMarker } from "@/components/VenueMarker";
import { type } from "@/constants/theme";
import { getMarkerStatus, getRegionForVenues } from "@/lib/map";
import type { VenueRanking } from "@/lib/ranking";

type VenueMapProps = {
  rankings: VenueRanking[];
  storyVenueIds?: ReadonlySet<string>;
  onSelectVenue: (venueId: string | null) => void;
  insets?: { top: number; bottom: number };
};

// O react-native-maps não funciona no navegador. Na versão web (usada só para
// desenvolver) os marcadores aparecem num fundo liso, na posição aproximada.
export function VenueMap({ rankings, storyVenueIds, onSelectVenue }: VenueMapProps) {
  const region = getRegionForVenues(rankings.map((item) => item.venue));
  return (
    <Pressable style={styles.backdrop} onPress={() => onSelectVenue(null)}>
      <Text style={type.label}>O mapa aparece no app do celular</Text>
      {rankings.map(({ venue, ...rest }) => (
        <Pressable
          key={venue.id}
          onPress={() => onSelectVenue(venue.id)}
          accessibilityLabel={venue.name}
          style={[
            styles.marker,
            {
              left: `${50 + ((venue.longitude - region.longitude) / region.longitudeDelta) * 90}%`,
              top: `${45 - ((venue.latitude - region.latitude) / region.latitudeDelta) * 60}%`,
            },
          ]}
        >
          <VenueMarker venue={venue} level={getMarkerStatus({ venue, ...rest }).level} hasStory={storyVenueIds?.has(venue.id)} />
        </Pressable>
      ))}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center", backgroundColor: "#2A2B2E" },
  marker: { position: "absolute" },
});
