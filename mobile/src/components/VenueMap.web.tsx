import { StyleSheet, Text, View } from "react-native";

import { colors, type } from "@/constants/theme";
import type { VenueRanking } from "@/lib/ranking";

type VenueMapProps = {
  rankings: VenueRanking[];
  onOpenVenue: (venueId: string) => void;
  insets?: { top: number; bottom: number };
};

// O react-native-maps não funciona no navegador. Na versão web (usada só para
// desenvolver) fica um fundo escuro no lugar do mapa; o ranking está na gaveta.
export function VenueMap(_props: VenueMapProps) {
  return (
    <View style={styles.backdrop}>
      <Text style={styles.notice}>O MAPA APARECE NO APP DO CELULAR</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center", backgroundColor: "#151412" },
  notice: { ...type.label, color: colors.faint },
});
