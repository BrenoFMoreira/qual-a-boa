import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";

import { Icon, type IconName } from "@/components/Icon";
import { colors, fonts, heat } from "@/constants/theme";

type Variant = "hot" | "paper" | "outline";

type PrimaryButtonProps = {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  /** hot = vermelho (ação principal), paper = papel, outline = só contorno. */
  variant?: Variant;
  icon?: IconName;
  /** Botão grande com a fonte de pôster (ex.: "POSTAR"). */
  big?: boolean;
};

const LOOK: Record<Variant, { bg: string; fg: string; border: string }> = {
  hot: { bg: heat[3], fg: colors.background, border: heat[3] },
  paper: { bg: colors.text, fg: colors.background, border: colors.text },
  outline: { bg: "transparent", fg: colors.text, border: colors.lineStrong },
};

export function PrimaryButton({ label, onPress, loading = false, disabled = false, variant = "hot", icon, big = false }: PrimaryButtonProps) {
  const look = LOOK[variant];
  const isDisabled = loading || disabled;
  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy: loading, disabled: isDisabled }}
      style={({ pressed }) => [
        styles.button,
        big && styles.big,
        { backgroundColor: look.bg, borderColor: look.border },
        (pressed || isDisabled) && styles.pressed,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={look.fg} />
      ) : (
        <>
          {icon ? <Icon name={icon} size={17} color={look.fg} /> : null}
          <Text style={[big ? styles.bigText : styles.text, { color: look.fg }]}>{label.toUpperCase()}</Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 18,
    borderWidth: 1,
  },
  big: { minHeight: 56 },
  pressed: { opacity: 0.6 },
  text: { fontFamily: fonts.label, fontSize: 13, letterSpacing: 1 },
  bigText: { fontFamily: fonts.display, fontSize: 24, letterSpacing: 0.5 },
});
