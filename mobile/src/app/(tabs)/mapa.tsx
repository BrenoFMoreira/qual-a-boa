import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { EmptyState } from "@/components/EmptyState";
import { VenueMap } from "@/components/VenueMap";
import { colors } from "@/constants/theme";
import { MARKER_COLORS } from "@/lib/map";
import { getVenueRanking, type VenueRanking } from "@/lib/ranking";
import { fetchActivePosts } from "@/services/posts";
import { fetchVenues } from "@/services/venues";

// Mesmos dados do feed (locais + posts ativos), desenhados num mapa.
export default function MapScreen() {
  const router = useRouter();
  const [rankings, setRankings] = useState<VenueRanking[] | null>(null);
  const [hasError, setHasError] = useState(false);

  const load = useCallback(async () => {
    try {
      const [venues, posts] = await Promise.all([fetchVenues(), fetchActivePosts()]);
      setRankings(getVenueRanking(venues, posts, new Date()));
      setHasError(false);
    } catch {
      setHasError(true);
    }
  }, []);

  // Recarrega sempre que a aba aparece.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (hasError) {
    return (
      <View style={styles.center}>
        <EmptyState emoji="📡" title="Não deu para carregar o mapa" message="Confira sua internet." actionLabel="Tentar de novo" onAction={load} />
      </View>
    );
  }

  if (rankings === null) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <VenueMap
        rankings={rankings}
        onOpenVenue={(venueId) => router.push({ pathname: "/venue/[id]", params: { id: venueId } })}
      />
      <View style={styles.legend} pointerEvents="none">
        <LegendItem color={MARKER_COLORS[3]} label="Bombando" />
        <LegendItem color={MARKER_COLORS[2]} label="Animado" />
        <LegendItem color={MARKER_COLORS[1]} label="De boa" />
        <LegendItem color={MARKER_COLORS.idle} label="Parado" />
      </View>
    </View>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  legend: {
    position: "absolute",
    top: 12,
    left: 12,
    right: 12,
    flexDirection: "row",
    justifyContent: "space-around",
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "rgba(26, 16, 51, 0.9)",
  },
  legendItem: { flexDirection: "row", alignItems: "center" },
  legendDot: { width: 10, height: 10, borderRadius: 5, marginRight: 6 },
  legendText: { fontSize: 12, color: colors.text },
});
