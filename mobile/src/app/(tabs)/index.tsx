import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  PanResponder,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EmptyState } from "@/components/EmptyState";
import { VenueCard } from "@/components/VenueCard";
import { VenueMap } from "@/components/VenueMap";
import { CATEGORY_LABELS } from "@/constants/labels";
import { POST_DURATION_HOURS } from "@/constants/rules";
import { colors, fonts, heat, type } from "@/constants/theme";
import { formatBhNow } from "@/lib/hours";
import { getVenueRanking, type VenueRanking } from "@/lib/ranking";
import { fetchActivePosts } from "@/services/posts";
import { fetchVenues } from "@/services/venues";
import type { VenueCategory } from "@/types/models";

type Filter = "all" | VenueCategory;
const FILTERS: Filter[] = ["all", "balada", "bar", "boteco", "pub", "show"];

/** Altura reservada para a gaveta fechada (o mapa centraliza acima dela). */
const COLLAPSED_SHEET_HEIGHT = 230;

async function loadRanking(): Promise<VenueRanking[]> {
  const [venues, posts] = await Promise.all([fetchVenues(), fetchActivePosts()]);
  return getVenueRanking(venues, posts, new Date());
}

// Tela inicial: o mapa ao vivo + a gaveta "Bombando agora".
// Puxando a gaveta para cima, ela vira o ranking completo ("Qual a boa agora").
export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [ranking, setRanking] = useState<VenueRanking[] | null>(null);
  const [hasError, setHasError] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [now, setNow] = useState(() => new Date());

  const load = useCallback(async () => {
    try {
      setRanking(await loadRanking());
      setNow(new Date());
      setHasError(false);
    } catch {
      setHasError(true);
    }
  }, []);

  // Recarrega toda vez que a tela volta a aparecer (ex.: depois de postar).
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function handleRefresh() {
    setIsRefreshing(true);
    await load();
    setIsRefreshing(false);
  }

  // Arrastar a alça: para cima abre o ranking, para baixo volta ao mapa.
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_event, gesture) => Math.abs(gesture.dy) > 8,
      onPanResponderRelease: (_event, gesture) => {
        if (gesture.dy < -30) setIsExpanded(true);
        else if (gesture.dy > 30) setIsExpanded(false);
      },
    }),
  ).current;

  const filtered = useMemo(
    () => (ranking ?? []).filter((item) => filter === "all" || item.venue.category === filter),
    [ranking, filter],
  );
  const hottest = (ranking ?? []).filter((item) => item.activePostCount > 0).slice(0, 2);

  function openVenue(id: string) {
    router.push({ pathname: "/venue/[id]", params: { id } });
  }

  if (hasError && ranking === null) {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <EmptyState
          icon="offline"
          title="Não deu para carregar"
          message="Confira sua internet e tente de novo."
          actionLabel="Tentar de novo"
          onAction={load}
        />
      </View>
    );
  }

  if (ranking === null) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.text} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <VenueMap rankings={ranking} onOpenVenue={openVenue} insets={{ top: insets.top + 110, bottom: COLLAPSED_SHEET_HEIGHT }} />

      {/* Topo: marca, dia/hora e a régua de calor que explica as cores. */}
      {!isExpanded && (
        <View style={[styles.top, { paddingTop: insets.top + 10 }]} pointerEvents="box-none">
          <View style={styles.topRow}>
            <Text style={styles.brand}>{"QUAL\nA BOA"}</Text>
            <View style={styles.clock}>
              <Text style={type.label}>BH</Text>
              <Text style={styles.clockText}>{formatBhNow(now).toUpperCase()}</Text>
            </View>
          </View>
          <View style={styles.legend} accessible accessibilityLabel="Cores do mapa: amarelo de boa, laranja animado, vermelho bombando">
            <Text style={type.label}>DE BOA</Text>
            <View style={styles.legendBar}>
              <View style={[styles.legendPart, { backgroundColor: heat[1] }]} />
              <View style={[styles.legendPart, { backgroundColor: heat[2] }]} />
              <View style={[styles.legendPart, { backgroundColor: heat[3] }]} />
            </View>
            <Text style={[type.label, { color: heat[3] }]}>BOMBANDO</Text>
          </View>
        </View>
      )}

      {/* Gaveta */}
      <View style={[styles.sheet, isExpanded ? { top: insets.top + 24 } : null]}>
        <View {...pan.panHandlers}>
          <Pressable
            onPress={() => setIsExpanded((value) => !value)}
            accessibilityRole="button"
            accessibilityLabel={isExpanded ? "Baixar a gaveta e ver o mapa" : "Abrir o ranking completo"}
            style={styles.handleArea}
          >
            <View style={styles.handle} />
          </Pressable>

          {isExpanded ? (
            <View style={styles.sheetHeaderBig}>
              <Text style={type.label}>{`BH · ${formatBhNow(now).toUpperCase()} · ÚLTIMAS ${POST_DURATION_HOURS} HORAS`}</Text>
              <Text style={styles.bigTitle}>
                QUAL A BOA <Text style={{ color: heat[3] }}>AGORA</Text>
              </Text>
            </View>
          ) : (
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>BOMBANDO AGORA</Text>
              <Pressable onPress={() => setIsExpanded(true)} accessibilityRole="button" hitSlop={10}>
                <Text style={styles.link}>VER TUDO</Text>
              </Pressable>
            </View>
          )}
        </View>

        {isExpanded ? (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters} style={styles.filtersBox}>
              {FILTERS.map((item) => {
                const isOn = item === filter;
                return (
                  <Pressable
                    key={item}
                    onPress={() => setFilter(item)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isOn }}
                    style={[styles.chip, isOn && styles.chipOn]}
                  >
                    <Text style={[styles.chipText, isOn && styles.chipTextOn]}>
                      {(item === "all" ? "Tudo" : CATEGORY_LABELS[item]).toUpperCase()}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            <FlatList
              data={filtered}
              keyExtractor={(item) => item.venue.id}
              renderItem={({ item, index }) => (
                <VenueCard
                  venue={item.venue}
                  position={index + 1}
                  activePostCount={item.activePostCount}
                  averageVibe={item.averageVibe}
                  onPress={() => openVenue(item.venue.id)}
                />
              )}
              ListEmptyComponent={<EmptyState title="Nenhum local aqui" message="Tente outra categoria." />}
              refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={colors.text} />}
              style={styles.list}
            />
          </>
        ) : hottest.length > 0 ? (
          hottest.map((item, index) => (
            <VenueCard
              key={item.venue.id}
              compact
              venue={item.venue}
              position={index + 1}
              activePostCount={item.activePostCount}
              averageVibe={item.averageVibe}
              onPress={() => openVenue(item.venue.id)}
            />
          ))
        ) : (
          <Text style={styles.quiet}>Tudo parado por enquanto. Chegou num rolê? Seja o primeiro a postar.</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background },
  top: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingBottom: 14,
    gap: 10,
    backgroundColor: "rgba(12, 11, 10, 0.92)",
  },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" },
  brand: { fontFamily: fonts.display, fontSize: 38, lineHeight: 38, color: colors.text },
  clock: { alignItems: "flex-end" },
  clockText: { fontFamily: fonts.display, fontSize: 20, color: colors.text },
  legend: { flexDirection: "row", alignItems: "center", gap: 10 },
  legendBar: { flex: 1, flexDirection: "row", height: 6 },
  legendPart: { flex: 1 },
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.lineStrong,
  },
  handleArea: { alignItems: "center", paddingTop: 10, paddingBottom: 10 },
  handle: { width: 40, height: 4, backgroundColor: colors.lineStrong },
  sheetHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    paddingHorizontal: 20,
    paddingBottom: 4,
  },
  sheetTitle: { fontFamily: fonts.display, fontSize: 22, color: colors.text },
  link: { fontFamily: fonts.label, fontSize: 13, letterSpacing: 1, color: colors.text },
  sheetHeaderBig: { paddingHorizontal: 20, gap: 6 },
  bigTitle: { fontFamily: fonts.display, fontSize: 48, lineHeight: 52, color: colors.text },
  filtersBox: { flexGrow: 0 },
  filters: { gap: 8, paddingHorizontal: 20, paddingVertical: 12 },
  chip: { height: 36, justifyContent: "center", paddingHorizontal: 14, borderWidth: 1, borderColor: colors.lineStrong },
  chipOn: { backgroundColor: colors.text, borderColor: colors.text },
  chipText: { fontFamily: fonts.label, fontSize: 12, letterSpacing: 1, color: colors.text },
  chipTextOn: { color: colors.background },
  list: { flex: 1, borderTopWidth: 1, borderTopColor: colors.line },
  quiet: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 20, fontFamily: fonts.body, fontSize: 14, color: colors.muted },
});
