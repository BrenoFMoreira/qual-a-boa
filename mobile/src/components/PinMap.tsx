import { Platform, StyleSheet, View } from "react-native";
import MapView from "react-native-maps";

import { Icon } from "@/components/Icon";
import type { Region } from "@/lib/map";
import type { Coordinates } from "@/services/location";

export type PinMapProps = { initialRegion: Region; onChange: (coords: Coordinates) => void };

const PIN_SIZE = 40;

/** O pino fica parado no meio e a pessoa arrasta o mapa até ele cair na porta do local. */
export function PinMap({ initialRegion, onChange }: PinMapProps) {
  return (
    <View style={styles.box}>
      <MapView
        style={StyleSheet.absoluteFill}
        initialRegion={initialRegion}
        mapType={Platform.OS === "ios" ? "mutedStandard" : "standard"}
        userInterfaceStyle="dark"
        rotateEnabled={false}
        pitchEnabled={false}
        showsCompass={false}
        toolbarEnabled={false}
        onRegionChangeComplete={({ latitude, longitude }) => onChange({ latitude, longitude })}
        accessibilityLabel="Mapa: arraste até o pino ficar em cima do seu local"
      />
      <View style={styles.pin} pointerEvents="none">
        <Icon name="pinFill" size={PIN_SIZE} />
        <View style={styles.dot} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flex: 1, overflow: "hidden" },
  // A ponta do pino (o pontinho) fica exatamente no centro do mapa.
  pin: { position: "absolute", left: 0, right: 0, bottom: "50%", marginBottom: -3, alignItems: "center" },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#F5F5F6" },
});
