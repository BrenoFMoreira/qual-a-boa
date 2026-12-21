import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EmptyState } from "@/components/EmptyState";
import { Icon } from "@/components/Icon";
import { CATEGORY_LABELS } from "@/constants/labels";
import { CHECKIN_RADIUS_M } from "@/constants/rules";
import { colors, fonts, heat, type } from "@/constants/theme";
import { formatDistance, sortByDistance } from "@/lib/geo";
import { getCurrentCoordinates } from "@/services/location";
import { fetchVenues } from "@/services/venues";
import type { Venue } from "@/types/models";

/** Quantos locais mostrar (os mais perto primeiro). */
const MAX_ITEMS = 8;

type ScreenState =
  | { status: "locating" }
  | { status: "denied" }
  | { status: "unavailable" }
  | { status: "error" }
  | { status: "ready"; nearby: { item: Venue; meters: number }[] };

// Botão "Postar" do centro: descobre de quais locais você está perto.
// A localização fica só na memória desta tela (nada é salvo) e quem confere
// os 100 m de verdade é o servidor, na hora de postar.
export default function PickVenueScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [state, setState] = useState<ScreenState>({ status: "locating" });

  const locate = useCallback(async () => {
    setState({ status: "locating" });
    try {
      const [location, venues] = await Promise.all([getCurrentCoordinates(), fetchVenues()]);
      if (!location.ok) {
        setState({ status: location.reason });
        return;
      }
      setState({ status: "ready", nearby: sortByDistance(venues, location.coords).slice(0, MAX_ITEMS) });
    } catch {
      setState({ status: "error" });
    }
  }, []);

  useEffect(() => {
    locate();
  }, [locate]);

  function close() {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top + 6 }]}>
      <View style={styles.topRow}>
        <Text style={type.label}>POSTAR</Text>
        <Pressable onPress={close} accessibilityRole="button" accessibilityLabel="Fechar" hitSlop={12} style={styles.close}>
          <Icon name="close" size={22} />
        </Pressable>
      </View>
      <Text style={styles.title}>{"ONDE VOCÊ\nESTÁ?"}</Text>
      <View style={styles.note}>
        <Icon name="pin" size={15} color={colors.soft} />
        <Text style={styles.noteText}>Localização lida agora · não fica salva</Text>
      </View>

      {state.status === "locating" ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.text} />
          <Text style={styles.wait}>Procurando os rolês perto de você…</Text>
        </View>
      ) : state.status === "denied" ? (
        <View style={styles.center}>
          <EmptyState
            icon="pin"
            title="Libere a localização"
            message="Para postar, o app precisa ver onde você está (só agora; não fica salvo)."
            actionLabel="Abrir os Ajustes"
            onAction={() => Linking.openSettings()}
          />
        </View>
      ) : state.status === "unavailable" || state.status === "error" ? (
        <View style={styles.center}>
          <EmptyState
            icon={state.status === "error" ? "offline" : "pin"}
            title="Não deu para te achar"
            message={state.status === "error" ? "Confira sua internet." : "Confira se o GPS está ligado."}
            actionLabel="Tentar de novo"
            onAction={locate}
          />
        </View>
      ) : (
        <ScrollView style={styles.list} contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
          {state.nearby.map(({ item, meters }) => {
            const isNear = meters <= CHECKIN_RADIUS_M;
            const category = CATEGORY_LABELS[item.category];
            return (
              <Pressable
                key={item.id}
                disabled={!isNear}
                onPress={() => router.replace({ pathname: "/postar/[venueId]", params: { venueId: item.id } })}
                accessibilityRole="button"
                accessibilityState={{ disabled: !isNear }}
                accessibilityLabel={`${item.name}, a ${formatDistance(meters)}${isNear ? "" : ", longe demais para postar"}`}
                style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              >
                {isNear ? (
                  <View style={styles.go}>
                    <Icon name="plus" size={16} color={colors.background} />
                  </View>
                ) : (
                  <Icon name="lock" size={20} color={colors.faint} />
                )}
                <View style={styles.rowText}>
                  <Text style={[styles.name, !isNear && styles.faint]} numberOfLines={1}>
                    {item.name.toUpperCase()}
                  </Text>
                  <Text style={[styles.meta, !isNear && styles.faint]}>
                    {isNear
                      ? `${category} · você está a ${formatDistance(meters)}`
                      : `a ${formatDistance(meters)} · chegue a ${CHECKIN_RADIUS_M} m para postar`}
                  </Text>
                </View>
              </Pressable>
            );
          })}
          {state.nearby.every(({ meters }) => meters > CHECKIN_RADIUS_M) ? (
            <Text style={styles.far}>
              {`Nenhum local a ${CHECKIN_RADIUS_M} m de você. O post só vale de quem está no rolê.`}
            </Text>
          ) : null}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 20, backgroundColor: colors.background },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  close: { width: 44, height: 44, alignItems: "flex-end", justifyContent: "center" },
  title: { fontFamily: fonts.display, fontSize: 52, lineHeight: 54, color: colors.text },
  note: { marginTop: 10, flexDirection: "row", alignItems: "center", gap: 6 },
  noteText: { fontFamily: fonts.body, fontSize: 13, color: colors.soft },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  wait: { marginTop: 14, fontFamily: fonts.body, fontSize: 14, color: colors.muted },
  list: { marginTop: 18, borderTopWidth: 1, borderTopColor: colors.line },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  pressed: { backgroundColor: colors.surface },
  go: { width: 24, height: 24, alignItems: "center", justifyContent: "center", backgroundColor: heat[3] },
  rowText: { flex: 1 },
  name: { fontFamily: fonts.display, fontSize: 22, lineHeight: 26, color: colors.text },
  meta: { fontFamily: fonts.body, fontSize: 13, color: colors.muted },
  faint: { color: colors.faint },
  far: { marginTop: 16, fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.muted },
});
