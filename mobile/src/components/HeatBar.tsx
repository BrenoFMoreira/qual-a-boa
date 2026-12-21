import { StyleSheet, View } from "react-native";

import { VIBE_LABELS } from "@/constants/labels";
import { colors, heat } from "@/constants/theme";
import type { VibeLevel } from "@/types/models";

type HeatBarProps = {
  /** 0 = parado; 1 a 3 = de boa, animado, bombando. */
  level: 0 | VibeLevel;
  /** Tamanho de cada segmento. */
  width?: number;
  height?: number;
};

/** Três segmentos que acendem conforme o calor: a "régua" do app. */
export function HeatBar({ level, width = 6, height = 22 }: HeatBarProps) {
  const label = level === 0 ? "Parado" : VIBE_LABELS[level];
  return (
    <View style={styles.row} accessible accessibilityRole="image" accessibilityLabel={label}>
      {([1, 2, 3] as const).map((segment) => (
        <View
          key={segment}
          style={{ width, height, backgroundColor: segment <= level ? heat[segment] : colors.line }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 3 },
});
