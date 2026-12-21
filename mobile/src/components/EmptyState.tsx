import { StyleSheet, Text, View } from "react-native";

import { Icon, type IconName } from "@/components/Icon";
import { PrimaryButton } from "@/components/PrimaryButton";
import { colors, fonts } from "@/constants/theme";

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
      <Text style={styles.title}>{title.toUpperCase()}</Text>
      {message !== undefined && <Text style={styles.message}>{message}</Text>}
      {actionLabel !== undefined && onAction !== undefined && (
        <View style={styles.button}>
          <PrimaryButton label={actionLabel} onPress={onAction} variant="paper" />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: "center", paddingVertical: 32, paddingHorizontal: 24 },
  title: { marginTop: 12, fontFamily: fonts.display, fontSize: 24, color: colors.text, textAlign: "center" },
  message: { marginTop: 6, fontFamily: fonts.body, fontSize: 14, color: colors.muted, textAlign: "center" },
  button: { marginTop: 20, alignSelf: "stretch" },
});
