import { StyleSheet, View } from "react-native";

import { Icon } from "@/components/Icon";
import { colors, heat } from "@/constants/theme";
import type { VenueCategory, VibeLevel } from "@/types/models";

type VenueAvatarProps = { category: VenueCategory; level: 0 | VibeLevel; size?: number };

/** Bolinha do local com o ícone da categoria. O anel (como o dos stories) = tem gente postando. */
export function VenueAvatar({ category, level, size = 46 }: VenueAvatarProps) {
  return (
    <View
      style={[
        styles.circle,
        { width: size, height: size, borderRadius: size / 2, borderColor: level === 0 ? "transparent" : heat[level] },
      ]}
    >
      <Icon name={category} size={Math.round(size * 0.42)} color={level === 0 ? colors.muted : colors.text} />
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: "center", justifyContent: "center", borderWidth: 2, backgroundColor: colors.surface },
});
