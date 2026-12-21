import { StyleSheet, Text, type TextStyle } from "react-native";

import { colors, fonts, heat } from "@/constants/theme";
import { getOpeningStatus, type OpeningStatus } from "@/lib/hours";
import type { VenueHours } from "@/types/models";

const STATE_COLOR: Record<OpeningStatus["state"], string> = {
  open: colors.soft,
  "closing-soon": heat[2],
  closed: colors.muted,
};

type OpeningStatusTextProps = {
  hours: VenueHours[] | undefined;
  now?: Date;
  style?: TextStyle;
  /** Cor fixa (ex.: texto escuro no balão branco do mapa). */
  color?: string;
};

/** "Aberto agora · fecha às 01:00", "Fecha em 25 min (às 00:00)" ou "Fechado · abre…". */
export function OpeningStatusText({ hours, now = new Date(), style, color }: OpeningStatusTextProps) {
  const status = getOpeningStatus(hours, now);
  if (!status) return null;
  return (
    <Text style={[styles.text, { color: color ?? STATE_COLOR[status.state] }, status.state === "closing-soon" && styles.bold, style]}>
      {status.message}
    </Text>
  );
}

const styles = StyleSheet.create({
  text: { fontFamily: fonts.body, fontSize: 13 },
  bold: { fontFamily: fonts.bold },
});
