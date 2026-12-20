import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors } from "@/constants/theme";

type EmptyStateProps = {
  emoji?: string;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function EmptyState({ emoji = "🌙", title, message, actionLabel, onAction }: EmptyStateProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.emoji}>{emoji}</Text>
      <Text style={styles.title}>{title}</Text>
      {message !== undefined && <Text style={styles.message}>{message}</Text>}
      {actionLabel !== undefined && onAction !== undefined && (
        <Pressable onPress={onAction} accessibilityRole="button" style={styles.button}>
          <Text style={styles.buttonText}>{actionLabel}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: "center", paddingVertical: 32, paddingHorizontal: 24 },
  emoji: { fontSize: 40 },
  title: { marginTop: 12, fontSize: 18, fontWeight: "bold", color: colors.text, textAlign: "center" },
  message: { marginTop: 6, fontSize: 14, color: colors.muted, textAlign: "center" },
  button: { marginTop: 20, paddingVertical: 10, paddingHorizontal: 24, borderRadius: 999, backgroundColor: colors.accent },
  buttonText: { fontSize: 15, fontWeight: "bold", color: colors.background },
});
