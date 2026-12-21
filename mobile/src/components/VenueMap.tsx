import { StyleSheet, Text, View } from "react-native";
import MapView, { Callout, Marker } from "react-native-maps";

import { OpeningStatusText } from "@/components/OpeningStatusText";
import { CATEGORY_LABELS } from "@/constants/labels";
import { formatActivity } from "@/lib/format";

import { colors, fonts } from "@/constants/theme";
import { getMarkerStatus, getRegionForVenues } from "@/lib/map";
import type { VenueRanking } from "@/lib/ranking";

type VenueMapProps = {
  rankings: VenueRanking[];
  onOpenVenue: (venueId: string) => void;
  /** Espaço que a gaveta e o topo ocupam, para o mapa não esconder locais embaixo deles. */
  insets?: { top: number; bottom: number };
};

// Mapa nativo (Apple Maps no iPhone, sem custo e sem chave), com a aparência
// de sempre do Apple Maps no modo escuro. A posição do usuário NÃO é mostrada:
// a regra do app é ler a localização só na hora de postar.
// A versão web fica em VenueMap.web.tsx.
export function VenueMap({ rankings, onOpenVenue, insets }: VenueMapProps) {
  return (
    <MapView
      style={StyleSheet.absoluteFill}
      initialRegion={getRegionForVenues(rankings.map((item) => item.venue))}
      userInterfaceStyle="dark"
      showsPointsOfInterests={false}
      mapPadding={{ top: insets?.top ?? 0, bottom: insets?.bottom ?? 0, left: 0, right: 0 }}
    >
      {rankings.map((item) => {
        const status = getMarkerStatus(item);
        return (
          <Marker
            key={item.venue.id}
            coordinate={{ latitude: item.venue.latitude, longitude: item.venue.longitude }}
            tracksViewChanges={false}
            zIndex={status.isActive ? item.activePostCount + 1 : 0}
            accessibilityLabel={`${item.venue.name}: ${status.isActive ? `${status.label} posts` : "parado"}`}
          >
            {status.isActive ? (
              <View style={[styles.bubble, { backgroundColor: status.color }]}>
                <Text style={styles.bubbleText}>{status.label}</Text>
              </View>
            ) : (
              <View style={styles.idleDot} />
            )}
            <Callout onPress={() => onOpenVenue(item.venue.id)}>
              <View style={styles.callout}>
                <Text style={styles.calloutTitle}>{item.venue.name.toUpperCase()}</Text>
                <Text style={styles.calloutMeta}>{`${CATEGORY_LABELS[item.venue.category]} · ${item.venue.neighborhood}`}</Text>
                <Text style={styles.calloutMeta}>{formatActivity(item.activePostCount)}</Text>
                <OpeningStatusText hours={item.venue.hours} color={colors.background} style={styles.calloutMeta} />
                <Text style={styles.calloutLink}>VER O LOCAL</Text>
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
    minWidth: 30,
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 2,
    borderColor: colors.background,
  },
  bubbleText: { fontFamily: fonts.display, fontSize: 16, color: colors.background },
  callout: { width: 210, padding: 4, gap: 2 },
  calloutTitle: { fontFamily: fonts.display, fontSize: 18, color: colors.background },
  calloutMeta: { fontFamily: fonts.body, fontSize: 12, color: "#4A4640" },
  calloutLink: { marginTop: 6, fontFamily: fonts.label, fontSize: 12, letterSpacing: 1, color: "#D9202C" },
  idleDot: { width: 14, height: 14, backgroundColor: "#5E5952", borderWidth: 3, borderColor: colors.background },
});
