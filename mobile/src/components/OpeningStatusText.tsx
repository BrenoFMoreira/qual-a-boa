import { StyleSheet, Text, type TextStyle } from "react-native";

import { colors } from "@/constants/theme";
import { getOpeningStatus, type OpeningStatus } from "@/lib/hours";
import type { VenueHours } from "@/types/models";

const STATE_COLOR: Record<OpeningStatus["state"], string> = {
  open: colors.muted,
  "closing-soon": colors.text,
  closed: colors.muted,
};

type OpeningStatusTextProps = {
  hours: VenueHours[] | undefined;
  now?: Date;
  style?: TextStyle;
};

/** "Aberto agora · fecha às 01:00", "Fecha em 25 min (às 00:00)" ou "Fechado · abre…". */
export function OpeningStatusText({ hours, now = new Date(), style }: OpeningStatusTextProps) {
  const status = getOpeningStatus(hours, now);
  if (!status) return null;
  return (
    <Text style={[styles.text, { color: STATE_COLOR[status.state] }, status.state === "closing-soon" && styles.bold, style]}>
      {status.message}
    </Text>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: 14 },
  bold: { fontWeight: "600" },
});
