import { Pressable, StyleSheet, Text, View } from "react-native";

import { HeatBar } from "@/components/HeatBar";
import { OpeningStatusText } from "@/components/OpeningStatusText";
import { CATEGORY_LABELS, VIBE_LABELS } from "@/constants/labels";
import { colors, fonts, heat } from "@/constants/theme";
import { formatHeat } from "@/lib/format";
import { toVibeLevel } from "@/lib/posts";
import type { Venue } from "@/types/models";

// Uma linha do ranking, estilo pôster: número grande, nome em caixa alta e a régua de calor.
// O componente não busca nada nem sabe navegar: só desenha e avisa quando é tocado.
type VenueCardProps = {
  venue: Venue;
  activePostCount: number;
  averageVibe: number | null;
  position?: number; // posição no ranking (1, 2, 3...)
  onPress?: () => void;
  /** Versão menor, usada na gaveta fechada do mapa. */
  compact?: boolean;
};

export function VenueCard({ venue, activePostCount, averageVibe, position, onPress, compact = false }: VenueCardProps) {
  const isActive = activePostCount > 0 && averageVibe !== null;
  const level = isActive ? toVibeLevel(averageVibe) : 0;
  const color = level === 0 ? colors.faint : heat[level];
  const heatText = formatHeat(activePostCount, level === 0 ? null : VIBE_LABELS[level]);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Ver detalhes de ${venue.name}`}
      style={({ pressed }) => [styles.row, compact && styles.rowCompact, pressed && styles.pressed]}
    >
      {position !== undefined && (
        <Text style={[styles.position, compact && styles.positionCompact, { color }]}>
          {String(position).padStart(2, "0")}
        </Text>
      )}
      <View style={styles.info}>
        <Text style={[styles.name, compact && styles.nameCompact]} numberOfLines={1}>
          {venue.name.toUpperCase()}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>{`${CATEGORY_LABELS[venue.category]} · ${venue.neighborhood}`}</Text>
        {!compact && <OpeningStatusText hours={venue.hours} style={styles.opening} />}
        {!compact && (
          <View style={styles.heatRow}>
            <HeatBar level={level} width={22} height={6} />
            <Text style={[styles.heatText, { color: level === 0 ? colors.muted : color }]}>{heatText.toUpperCase()}</Text>
          </View>
        )}
      </View>
      {compact && <HeatBar level={level} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  rowCompact: { alignItems: "center", paddingVertical: 10 },
  pressed: { backgroundColor: colors.surface },
  position: { width: 64, fontFamily: fonts.display, fontSize: 52, lineHeight: 56 },
  positionCompact: { width: 44, fontSize: 36, lineHeight: 40 },
  info: { flex: 1, gap: 4 },
  name: { fontFamily: fonts.display, fontSize: 24, lineHeight: 28, color: colors.text },
  nameCompact: { fontSize: 20, lineHeight: 24 },
  meta: { fontFamily: fonts.body, fontSize: 13, color: colors.muted },
  opening: { fontSize: 13 },
  heatRow: { marginTop: 2, flexDirection: "row", alignItems: "center", gap: 8 },
  heatText: { flexShrink: 1, fontFamily: fonts.label, fontSize: 11, letterSpacing: 1 },
});
