import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";

import { Icon } from "@/components/Icon";
import { colors, heat } from "@/constants/theme";
import type { Venue, VibeLevel } from "@/types/models";

type VenueAvatarProps = { venue: Pick<Venue, "category" | "photoUrl">; level: 0 | VibeLevel; size?: number; hasStory?: boolean };

/**
 * Bolinha do local: a foto que o estabelecimento escolheu ou, sem foto, o ícone
 * da categoria. Anel verde = tem gente postando; anel branco = só story do próprio local.
 */
export function VenueAvatar({ venue, level, size = 46, hasStory = false }: VenueAvatarProps) {
  return (
    <View
      style={[
        styles.circle,
        { width: size, height: size, borderRadius: size / 2, borderColor: level > 0 ? heat[level as VibeLevel] : hasStory ? colors.text : "transparent" },
      ]}
    >
      {venue.photoUrl ? (
        <Image source={venue.photoUrl} style={styles.photo} contentFit="cover" />
      ) : (
        <Icon name={venue.category} size={Math.round(size * 0.42)} color={level === 0 && !hasStory ? colors.muted : colors.text} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: "center", justifyContent: "center", overflow: "hidden", borderWidth: 2, backgroundColor: colors.surface },
  photo: { width: "100%", height: "100%" },
});
