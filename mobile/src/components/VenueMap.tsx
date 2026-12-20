import { StyleSheet, Text, View } from "react-native";
import MapView, { Callout, Marker } from "react-native-maps";

import { OpeningStatusText } from "@/components/OpeningStatusText";
import { CATEGORY_LABELS } from "@/constants/labels";
import { colors } from "@/constants/theme";
import { formatActivity } from "@/lib/format";
import { getMarkerStatus, getRegionForVenues } from "@/lib/map";
import type { VenueRanking } from "@/lib/ranking";

type VenueMapProps = {
  rankings: VenueRanking[];
  onOpenVenue: (venueId: string) => void;
};

// Mapa nativo (Apple Maps no iPhone, sem custo e sem chave).
// A posição do usuário NÃO é mostrada: a regra do app é ler a localização
// só na hora de postar. A versão web fica em VenueMap.web.tsx.
export function VenueMap({ rankings, onOpenVenue }: VenueMapProps) {
  return (
    <MapView
      style={StyleSheet.absoluteFill}
      initialRegion={getRegionForVenues(rankings.map((item) => item.venue))}
      userInterfaceStyle="dark"
      showsPointsOfInterests={false}
    >
      {rankings.map((item) => {
        const status = getMarkerStatus(item);
        return (
          <Marker
            key={item.venue.id}
            coordinate={{ latitude: item.venue.latitude, longitude: item.venue.longitude }}
            tracksViewChanges={false}
            zIndex={status.isActive ? item.activePostCount + 1 : 0}
          >
            <View style={[styles.bubble, { backgroundColor: status.color }]}>
              <Text style={styles.bubbleText}>{status.label}</Text>
            </View>
            <Callout onPress={() => onOpenVenue(item.venue.id)}>
              <View style={styles.callout}>
                <Text style={styles.calloutTitle}>{item.venue.name}</Text>
                <Text style={styles.calloutMeta}>
                  {`${CATEGORY_LABELS[item.venue.category]} · ${item.venue.neighborhood}`}
                </Text>
                <Text style={styles.calloutActivity}>{formatActivity(item.activePostCount)}</Text>
                <OpeningStatusText hours={item.venue.hours} color="#1a1033" style={styles.calloutOpening} />
                <Text style={styles.calloutLink}>Toque para ver o local →</Text>
              </View>
            </Callout>
          </Marker>
        );
      })}
    </MapView>
  );
}

const styles = StyleSheet.create({
  bubble: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: colors.background,
  },
  bubbleText: { fontSize: 13, fontWeight: "bold", color: "#ffffff" },
  callout: { width: 200, padding: 4 },
  calloutTitle: { fontSize: 15, fontWeight: "bold", color: "#1a1033" },
  calloutMeta: { marginTop: 2, fontSize: 12, color: "#555555" },
  calloutActivity: { marginTop: 4, fontSize: 12, color: "#1a1033" },
  calloutOpening: { marginTop: 4, fontSize: 12 },
  calloutLink: { marginTop: 6, fontSize: 12, fontWeight: "bold", color: "#6b4fd8" },
});
