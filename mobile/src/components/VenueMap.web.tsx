import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";

import { OpeningStatusText } from "@/components/OpeningStatusText";
import { colors } from "@/constants/theme";
import { formatActivity } from "@/lib/format";
import { getMarkerStatus } from "@/lib/map";
import type { VenueRanking } from "@/lib/ranking";

type VenueMapProps = {
  rankings: VenueRanking[];
  onOpenVenue: (venueId: string) => void;
};

// O react-native-maps não funciona no navegador. Na versão web (usada só
// para desenvolver), mostramos uma lista com as mesmas cores do mapa.
export function VenueMap({ rankings, onOpenVenue }: VenueMapProps) {
  return (
    <FlatList
      data={rankings}
      keyExtractor={(item) => item.venue.id}
      ListHeaderComponent={<Text style={styles.notice}>🗺️ O mapa aparece no app do celular. Aqui vai a lista:</Text>}
      renderItem={({ item }) => {
        const status = getMarkerStatus(item);
        return (
          <Pressable onPress={() => onOpenVenue(item.venue.id)} accessibilityRole="button" style={styles.row}>
            <View style={[styles.dot, { backgroundColor: status.color }]} />
            <View style={styles.texts}>
              <Text style={styles.name}>{item.venue.name}</Text>
              <Text style={styles.meta}>{formatActivity(item.activePostCount)}</Text>
              <OpeningStatusText hours={item.venue.hours} style={styles.meta} />
            </View>
            <Text style={styles.label}>{status.label}</Text>
          </Pressable>
        );
      }}
      contentContainerStyle={styles.content}
    />
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingTop: 72 },
  notice: { marginBottom: 12, fontSize: 14, color: colors.accent },
  row: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    marginBottom: 8,
    borderRadius: 12,
    backgroundColor: colors.surface,
  },
  dot: { width: 14, height: 14, borderRadius: 7, marginRight: 12 },
  texts: { flex: 1 },
  name: { fontSize: 15, fontWeight: "bold", color: colors.text },
  meta: { marginTop: 2, fontSize: 12, color: colors.muted },
  label: { fontSize: 14, color: colors.text },
});
