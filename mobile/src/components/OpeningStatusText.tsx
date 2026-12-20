import { StyleSheet, Text, type TextStyle } from "react-native";

import { colors } from "@/constants/theme";
import { getOpeningStatus, type OpeningStatus } from "@/lib/hours";
import type { VenueHours } from "@/types/models";

const STATE_STYLE: Record<OpeningStatus["state"], { icon: string; color: string }> = {
  open: { icon: "🟢", color: colors.highlight },
  "closing-soon": { icon: "⚠️", color: "#ff9f1c" },
  closed: { icon: "🔴", color: colors.muted },
};

type OpeningStatusTextProps = {
  hours: VenueHours[] | undefined;
  now?: Date;
  style?: TextStyle;
  /** Cor fixa (ex.: texto escuro no balão branco do mapa). */
  color?: string;
};

/** "🟢 Aberto agora · fecha às 01:00", "⚠️ Fecha em 25 min…" ou "🔴 Fechado · abre…". */
export function OpeningStatusText({ hours, now = new Date(), style, color }: OpeningStatusTextProps) {
  const status = getOpeningStatus(hours, now);
  if (!status) return null;
  const look = STATE_STYLE[status.state];
  return (
    <Text style={[styles.text, { color: color ?? look.color }, status.state === "closing-soon" && styles.bold, style]}>
      {`${look.icon} ${status.message}`}
    </Text>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: 13 },
  bold: { fontWeight: "bold" },
});
