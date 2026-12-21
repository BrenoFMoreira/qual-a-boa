import { StyleSheet, Text, View } from "react-native";

import { Icon } from "@/components/Icon";
import { type } from "@/constants/theme";
import type { Region } from "@/lib/map";
import type { Coordinates } from "@/services/location";

type PinMapProps = { initialRegion: Region; onChange: (coords: Coordinates) => void };

/** Na web (só para desenvolver) não há mapa: fica valendo o ponto inicial. */
export function PinMap(_props: PinMapProps) {
  return (
    <View style={styles.box}>
      <Icon name="pinFill" size={40} />
      <Text style={type.label}>O mapa aparece no app do celular</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: "#2A2B2E" },
});
