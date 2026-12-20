import { StyleSheet, Text, View } from "react-native";

import { VIBE_LABELS } from "@/constants/labels";
import { colors } from "@/constants/theme";
import { toVibeLevel } from "@/lib/posts";

type VibeIndicatorProps = {
  vibe: number | null; // média de animação (ex.: 2.6) ou null sem posts
};

export function VibeIndicator({ vibe }: VibeIndicatorProps) {
  if (vibe === null) {
    return <Text style={styles.empty}>—</Text>;
  }
  const level = toVibeLevel(vibe);
  return (
    <View style={styles.container}>
      <Text style={styles.flames}>{"🔥".repeat(level)}</Text>
      <Text style={styles.label}>{VIBE_LABELS[level]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: "center", minWidth: 72 },
  flames: { fontSize: 18 },
  label: { marginTop: 2, fontSize: 12, color: colors.accent },
  empty: { minWidth: 72, textAlign: "center", fontSize: 18, color: colors.muted },
});
