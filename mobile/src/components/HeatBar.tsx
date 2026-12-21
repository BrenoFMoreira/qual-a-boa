import { StyleSheet, View } from "react-native";

import { VIBE_LABELS } from "@/constants/labels";
import { colors } from "@/constants/theme";
import type { VibeLevel } from "@/types/models";

/** 0 = parado; 1 a 3 = de boa, animado, bombando. */
type HeatBarProps = { level: 0 | VibeLevel };

/** Três barrinhas que sobem, como o sinal do celular: quanto mais cheias, mais animado. */
export function HeatBar({ level }: HeatBarProps) {
  const label = level === 0 ? "Parado" : VIBE_LABELS[level];
  return (
    <View style={styles.row} accessible accessibilityRole="image" accessibilityLabel={label}>
      {([1, 2, 3] as const).map((bar) => (
        <View
          key={bar}
          style={[styles.bar, { height: 2 + bar * 4, backgroundColor: bar <= level ? colors.accent : colors.lineStrong }]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { height: 14, flexDirection: "row", alignItems: "flex-end", gap: 2 },
  bar: { width: 4, borderRadius: 2 },
});
