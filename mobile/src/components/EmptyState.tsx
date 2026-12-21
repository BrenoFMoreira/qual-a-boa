import { StyleSheet, Text, View } from "react-native";

import { Icon, type IconName } from "@/components/Icon";
import { PrimaryButton } from "@/components/PrimaryButton";
import { colors, type } from "@/constants/theme";

type EmptyStateProps = {
  icon?: IconName;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function EmptyState({ icon = "moon", title, message, actionLabel, onAction }: EmptyStateProps) {
  return (
    <View style={styles.container}>
      <Icon name={icon} size={30} color={colors.muted} />
      <Text style={styles.title}>{title}</Text>
      {message !== undefined && <Text style={styles.message}>{message}</Text>}
      {actionLabel !== undefined && onAction !== undefined && (
        <View style={styles.button}>
          <PrimaryButton label={actionLabel} onPress={onAction} variant="secondary" />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: "center", paddingVertical: 32, paddingHorizontal: 24 },
  title: { ...type.heading, marginTop: 12, textAlign: "center" },
  message: { marginTop: 6, fontSize: 15, lineHeight: 21, color: colors.muted, textAlign: "center" },
  button: { marginTop: 20, alignSelf: "stretch" },
});
