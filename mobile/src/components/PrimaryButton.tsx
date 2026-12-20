import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";

import { colors } from "@/constants/theme";

type PrimaryButtonProps = { label: string; onPress: () => void; loading?: boolean; variant?: "solid" | "outline" };

export function PrimaryButton({ label, onPress, loading = false, variant = "solid" }: PrimaryButtonProps) {
  const isSolid = variant === "solid";
  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      accessibilityRole="button"
      accessibilityState={{ busy: loading, disabled: loading }}
      style={({ pressed }) => [styles.button, isSolid ? styles.solid : styles.outline, (pressed || loading) && styles.pressed]}
    >
      {loading ? (
        <ActivityIndicator color={isSolid ? colors.background : colors.accent} />
      ) : (
        <Text style={[styles.text, isSolid ? styles.solidText : styles.outlineText]}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 48, alignItems: "center", justifyContent: "center", borderRadius: 999, paddingHorizontal: 24 },
  solid: { backgroundColor: colors.accent },
  outline: { borderWidth: 1, borderColor: colors.accent },
  pressed: { opacity: 0.7 },
  text: { fontSize: 16, fontWeight: "bold" },
  solidText: { color: colors.background },
  outlineText: { color: colors.accent },
});
