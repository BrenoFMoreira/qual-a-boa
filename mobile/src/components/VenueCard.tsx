import { Pressable, StyleSheet, Text, View } from "react-native";

import { HeatBar } from "@/components/HeatBar";
import { OpeningStatusText } from "@/components/OpeningStatusText";
import { VenueAvatar } from "@/components/VenueAvatar";
import { CATEGORY_LABELS, VIBE_LABELS } from "@/constants/labels";
import { colors, type } from "@/constants/theme";
import { formatHeat } from "@/lib/format";
import { toVibeLevel } from "@/lib/posts";
import type { Venue } from "@/types/models";

// Uma linha da lista: bolinha da categoria, nome e o movimento.
// O componente não busca nada nem sabe navegar: só desenha e avisa quando é tocado.
type VenueCardProps = {
  venue: Venue;
  activePostCount: number;
  averageVibe: number | null;
  onPress?: () => void;
  /** Versão menor (sem horário), usada na gaveta fechada do mapa. */
  compact?: boolean;
  /** Tem story do próprio local no ar (publicidade). */
  hasStory?: boolean;
};

export function VenueCard({ venue, activePostCount, averageVibe, onPress, compact = false, hasStory = false }: VenueCardProps) {
  const level = activePostCount > 0 && averageVibe !== null ? toVibeLevel(averageVibe) : 0;
  const heatText = formatHeat(activePostCount, level === 0 ? null : VIBE_LABELS[level]);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Ver detalhes de ${venue.name}`}
      style={({ pressed }) => [styles.row, compact && styles.rowCompact, pressed && styles.pressed]}
    >
      <VenueAvatar venue={venue} level={level} hasStory={hasStory} />
      <View style={styles.info}>
        <Text style={type.name} numberOfLines={1}>
          {venue.name}
        </Text>
        <Text style={type.meta} numberOfLines={1}>
          {compact ? heatText : `${CATEGORY_LABELS[venue.category]} · ${venue.neighborhood}`}
        </Text>
        {!compact && <OpeningStatusText hours={venue.hours} />}
        {hasStory && <Text style={styles.story}>Story do local · Publicidade</Text>}
        {!compact && level > 0 && <Text style={styles.heat}>{heatText}</Text>}
      </View>
      <HeatBar level={level} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 12, paddingHorizontal: 20 },
  rowCompact: { paddingVertical: 9 },
  pressed: { backgroundColor: colors.surfaceHigh },
  info: { flex: 1, gap: 2 },
  story: { fontSize: 13, color: colors.soft },
  heat: { fontSize: 14, fontWeight: "500", color: colors.accent },
});
