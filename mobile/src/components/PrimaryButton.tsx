import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";

import { Icon, type IconName } from "@/components/Icon";
import { colors, radius } from "@/constants/theme";

type Variant = "primary" | "secondary";

type PrimaryButtonProps = {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  /** primary = branco (ação principal da tela), secondary = cinza escuro. */
  variant?: Variant;
  icon?: IconName;
};

const LOOK: Record<Variant, { bg: string; fg: string }> = {
  primary: { bg: colors.text, fg: colors.background },
  secondary: { bg: colors.surfaceHigh, fg: colors.text },
};

export function PrimaryButton({ label, onPress, loading = false, disabled = false, variant = "primary", icon }: PrimaryButtonProps) {
  const look = LOOK[variant];
  const isDisabled = loading || disabled;
  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy: loading, disabled: isDisabled }}
      style={({ pressed }) => [styles.button, { backgroundColor: look.bg }, (pressed || isDisabled) && styles.pressed]}
    >
      {loading ? (
        <ActivityIndicator color={look.fg} />
      ) : (
        <>
          {icon ? <Icon name={icon} size={17} color={look.fg} /> : null}
          <Text style={[styles.text, { color: look.fg }]}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 50,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 18,
    borderRadius: radius.medium,
  },
  pressed: { opacity: 0.6 },
  text: { fontSize: 16, fontWeight: "600" },
});
