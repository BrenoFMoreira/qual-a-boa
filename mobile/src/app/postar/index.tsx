import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EmptyState } from "@/components/EmptyState";
import { Icon } from "@/components/Icon";
import { VenueAvatar } from "@/components/VenueAvatar";
import { CATEGORY_LABELS } from "@/constants/labels";
import { CHECKIN_RADIUS_M } from "@/constants/rules";
import { colors, radius, type } from "@/constants/theme";
import { formatDistance, sortByDistance } from "@/lib/geo";
import { getOpeningStatus, isClosedNow } from "@/lib/hours";
import { getCurrentCoordinates } from "@/services/location";
import { fetchMyVenues, isVenueAccount } from "@/services/venue-admin";
import { fetchVenues } from "@/services/venues";
import type { Venue } from "@/types/models";

/** Quantos locais mostrar (os mais perto primeiro). */
const MAX_ITEMS = 8;

type ScreenState =
  | { status: "locating" }
  | { status: "venue-account"; myVenueId: string | null }
  | { status: "denied" }
  | { status: "unavailable" }
  | { status: "error" }
  | { status: "ready"; nearby: { item: Venue; meters: number }[]; loadedAt: Date };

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
      if (await isVenueAccount()) {
        const [mine] = await fetchMyVenues();
        setState({ status: "venue-account", myVenueId: mine?.id ?? null });
        return;
      }
      const [location, venues] = await Promise.all([getCurrentCoordinates(), fetchVenues()]);
      if (!location.ok) {
        setState({ status: location.reason });
        return;
      }
      setState({ status: "ready", nearby: sortByDistance(venues, location.coords).slice(0, MAX_ITEMS), loadedAt: new Date() });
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
        <Text style={type.title}>Onde você está?</Text>
        <Pressable onPress={close} accessibilityRole="button" accessibilityLabel="Fechar" hitSlop={12} style={styles.close}>
          <Icon name="close" size={22} />
        </Pressable>
      </View>
      <View style={styles.note}>
        <Icon name="pin" size={15} color={colors.muted} />
        <Text style={styles.noteText}>Localização lida agora · não fica salva</Text>
      </View>

      {state.status === "locating" ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.text} />
          <Text style={styles.wait}>Procurando os rolês perto de você…</Text>
        </View>
      ) : state.status === "venue-account" ? (
        <View style={styles.center}>
          <EmptyState
            icon="lock"
            title="Só pessoas postam aqui"
            message="Os posts mostram o que quem está no local achou. Para chamar o pessoal, use o story do seu local."
            actionLabel={state.myVenueId ? "Abrir meu local" : "Cadastrar meu local"}
            onAction={() =>
              state.myVenueId
                ? router.replace({ pathname: "/venue/[id]", params: { id: state.myVenueId } })
                : router.replace("/estabelecimento/cadastro")
            }
          />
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
            const isClosed = isClosedNow(item.hours, state.loadedAt);
            const canPost = isNear && !isClosed;
            return (
              <Pressable
                key={item.id}
                disabled={!canPost}
                onPress={() => router.replace({ pathname: "/postar/[venueId]", params: { venueId: item.id } })}
                accessibilityRole="button"
                accessibilityState={{ disabled: !canPost }}
                accessibilityLabel={`${item.name}, a ${formatDistance(meters)}${!isNear ? ", longe demais para postar" : isClosed ? ", fechado agora" : ""}`}
                style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              >
                <VenueAvatar venue={item} level={canPost ? 3 : 0} />
                <View style={styles.rowText}>
                  <Text style={[type.name, !canPost && styles.far]} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={type.meta}>
                    {!isNear
                      ? `a ${formatDistance(meters)} · chegue a ${CHECKIN_RADIUS_M} m para postar`
                      : isClosed
                        ? getOpeningStatus(item.hours, state.loadedAt)?.message
                        : `${CATEGORY_LABELS[item.category]} · você está a ${formatDistance(meters)}`}
                  </Text>
                </View>
                <Icon name={canPost ? "forward" : "lock"} size={16} color={colors.faint} />
              </Pressable>
            );
          })}
          {state.nearby.every(({ meters }) => meters > CHECKIN_RADIUS_M) ? (
            <Text style={styles.nobodyNear}>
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
  note: { marginTop: 4, flexDirection: "row", alignItems: "center", gap: 6 },
  noteText: { fontSize: 14, color: colors.muted },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  wait: { marginTop: 14, fontSize: 15, color: colors.muted },
  list: { marginTop: 16 },
  row: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 11, borderRadius: radius.medium },
  pressed: { backgroundColor: colors.surface },
  rowText: { flex: 1, gap: 2 },
  far: { color: colors.muted },
  nobodyNear: { marginTop: 16, fontSize: 15, lineHeight: 21, color: colors.muted },
});
