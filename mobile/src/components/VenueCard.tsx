import { Pressable, StyleSheet, Text, View } from "react-native";

import { OpeningStatusText } from "@/components/OpeningStatusText";
import { VibeIndicator } from "@/components/VibeIndicator";
import { CATEGORY_LABELS } from "@/constants/labels";
import { colors } from "@/constants/theme";
import { formatActivity } from "@/lib/format";
import type { Venue } from "@/types/models";

// PROPS = dados que o "pai" (a tela) entrega para o componente.
// O card não busca nada nem sabe navegar: só desenha e avisa quando é tocado.
type VenueCardProps = {
  venue: Venue;
  activePostCount: number;
  averageVibe: number | null;
  position?: number; // posição no ranking (1, 2, 3...)
  onPress?: () => void;
};

export function VenueCard({ venue, activePostCount, averageVibe, position, onPress }: VenueCardProps) {
  const isActive = activePostCount > 0;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Ver detalhes de ${venue.name}`}
      style={({ pressed }) => [styles.card, !isActive && styles.cardInactive, pressed && styles.cardPressed]}
    >
      {position !== undefined && <Text style={styles.position}>{`${position}º`}</Text>}
      <View style={styles.info}>
        <Text style={styles.name}>{venue.name}</Text>
        <Text style={styles.meta}>{`${CATEGORY_LABELS[venue.category]} · ${venue.neighborhood}`}</Text>
        <Text style={[styles.activity, isActive && styles.activityOn]}>{formatActivity(activePostCount)}</Text>
        <OpeningStatusText hours={venue.hours} style={styles.opening} />
      </View>
      <VibeIndicator vibe={averageVibe} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  cardInactive: { opacity: 0.6 },
  cardPressed: { opacity: 0.8, transform: [{ scale: 0.98 }] },
  position: { fontSize: 18, fontWeight: "bold", color: colors.accent, minWidth: 32 },
  info: { flex: 1 },
  name: { fontSize: 17, fontWeight: "bold", color: colors.text },
  meta: { marginTop: 2, fontSize: 13, color: colors.muted },
  activity: { marginTop: 6, fontSize: 13, color: colors.muted },
  activityOn: { color: colors.highlight },
  opening: { marginTop: 4, fontSize: 12 },
});
