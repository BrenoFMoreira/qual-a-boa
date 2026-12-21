import { StyleSheet, View } from "react-native";

import { VenueAvatar } from "@/components/VenueAvatar";
import { colors } from "@/constants/theme";
import type { VenueCategory, VibeLevel } from "@/types/models";

/** Desenho do local no mapa: bolinha com anel se tem gente postando, ponto cinza se está parado. */
export function VenueMarker({ category, level }: { category: VenueCategory; level: 0 | VibeLevel }) {
  return (
    // A margem em volta aumenta a área de toque e evita cortar a borda.
    <View style={styles.touch}>
      {level > 0 ? <VenueAvatar category={category} level={level} size={38} /> : <View style={styles.idleDot} />}
    </View>
  );
}

const styles = StyleSheet.create({
  touch: { minWidth: 32, minHeight: 32, padding: 3, alignItems: "center", justifyContent: "center" },
  idleDot: { width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: colors.background, backgroundColor: colors.muted },
});
