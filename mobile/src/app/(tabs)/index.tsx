import { LinearGradient } from "expo-linear-gradient";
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
import { colors, radius, type } from "@/constants/theme";
import { formatBhNow } from "@/lib/hours";
import { getVenueRanking, type VenueRanking } from "@/lib/ranking";
import { fetchActivePosts } from "@/services/posts";
import { fetchVenuesWithHouseStory } from "@/services/stories";
import { fetchVenues } from "@/services/venues";
import type { VenueCategory } from "@/types/models";

type Filter = "all" | VenueCategory;
const FILTERS: Filter[] = ["all", "balada", "bar", "boteco", "pub", "show"];

/** Altura reservada para a gaveta fechada (o mapa centraliza acima dela). */
const COLLAPSED_SHEET_HEIGHT = 200;

async function loadRanking(): Promise<VenueRanking[]> {
  const [venues, posts] = await Promise.all([fetchVenues(), fetchActivePosts()]);
  return getVenueRanking(venues, posts, new Date());
}

// Tela inicial: o mapa ocupa a tela toda; a marca e os filtros flutuam por cima
// e a gaveta mostra o que está rolando. Tocar num local do mapa mostra ele na
// gaveta; puxar a gaveta para cima abre a lista completa.
export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [ranking, setRanking] = useState<VenueRanking[] | null>(null);
  const [storyVenueIds, setStoryVenueIds] = useState<ReadonlySet<string>>(new Set());
  const [hasError, setHasError] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());

  const load = useCallback(async () => {
    try {
      const [loaded, withStory] = await Promise.all([
        loadRanking(),
        fetchVenuesWithHouseStory().catch(() => new Set<string>()), // sem stories, o mapa abre do mesmo jeito
      ]);
      setRanking(loaded);
      setStoryVenueIds(withStory);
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
  const selected = filtered.find((item) => item.venue.id === selectedId);
  const hottest = filtered.filter((item) => item.activePostCount > 0).slice(0, 2);

  const preview = selected ? [selected] : hottest;

  function chooseFilter(next: Filter) {
    setFilter(next);
    setSelectedId(null);
  }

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

  const filters = (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.filters}
      style={styles.filtersBox}
    >
      {FILTERS.map((item) => {
        const isOn = item === filter;
        return (
          <Pressable
            key={item}
            onPress={() => chooseFilter(item)}
            accessibilityRole="button"
            accessibilityState={{ selected: isOn }}
            style={[styles.chip, isOn && styles.chipOn]}
          >
            <Text style={[styles.chipText, isOn && styles.chipTextOn]}>{item === "all" ? "Tudo" : CATEGORY_LABELS[item]}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );

  return (
    <View style={styles.container}>
      <VenueMap
        rankings={filtered}
        storyVenueIds={storyVenueIds}
        onSelectVenue={setSelectedId}
        insets={{ top: insets.top + 100, bottom: COLLAPSED_SHEET_HEIGHT }}
      />

      {/* Topo flutuante: só escurece um pouco o mapa para a marca ficar legível. */}
      {!isExpanded && (
        <View style={styles.top} pointerEvents="box-none">
          <LinearGradient
            colors={["rgba(11, 11, 12, 0.85)", "rgba(11, 11, 12, 0)"]}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />
          <Text style={[styles.brand, { marginTop: insets.top + 8 }]} pointerEvents="none">
            Qual a Boa
          </Text>
          {filters}
        </View>
      )}

      {/* Gaveta */}
      <View style={[styles.sheet, isExpanded ? { top: insets.top + 8 } : null]}>
        <View {...pan.panHandlers}>
          <Pressable
            onPress={() => setIsExpanded((value) => !value)}
            accessibilityRole="button"
            accessibilityLabel={isExpanded ? "Baixar a gaveta e ver o mapa" : "Abrir a lista completa"}
            style={styles.handleArea}
          >
            <View style={styles.handle} />
          </Pressable>

          <View style={styles.sheetHeader}>
            {isExpanded ? (
              <View style={styles.sheetTitles}>
                <Text style={type.title}>Rolando agora</Text>
                <Text style={type.meta}>{`Belo Horizonte · ${formatBhNow(now)}`}</Text>
              </View>
            ) : (
              <Text style={type.heading}>{selected ? "Local escolhido" : "Rolando agora"}</Text>
            )}
            <Pressable
              onPress={() => (selected && !isExpanded ? openVenue(selected.venue.id) : setIsExpanded((value) => !value))}
              accessibilityRole="button"
              hitSlop={12}
            >
              <Text style={styles.link}>{isExpanded ? "Ver mapa" : selected ? "Abrir" : "Ver tudo"}</Text>
            </Pressable>
          </View>
        </View>

        {isExpanded ? (
          <>
            {filters}
            <FlatList
              data={filtered}
              keyExtractor={(item) => item.venue.id}
              renderItem={({ item }) => (
                <VenueCard
                  venue={item.venue}
                  activePostCount={item.activePostCount}
                  averageVibe={item.averageVibe}
                  hasStory={storyVenueIds.has(item.venue.id)}
                  onPress={() => openVenue(item.venue.id)}
                />
              )}
              ListEmptyComponent={<EmptyState title="Nenhum local aqui" message="Tente outra categoria." />}
              refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={colors.text} />}
              contentContainerStyle={styles.listContent}
              style={styles.list}
            />
          </>
        ) : preview.length > 0 ? (
          preview.map((item) => (
            <VenueCard
              key={item.venue.id}
              compact
              venue={item.venue}
              activePostCount={item.activePostCount}
              averageVibe={item.averageVibe}
              hasStory={storyVenueIds.has(item.venue.id)}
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
  top: { position: "absolute", top: 0, left: 0, right: 0, paddingBottom: 20 },
  brand: { paddingHorizontal: 20, fontSize: 24, fontWeight: "700", letterSpacing: -0.5, color: colors.text },
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingBottom: 6,
    overflow: "hidden",
    backgroundColor: colors.background,
    borderTopLeftRadius: radius.large,
    borderTopRightRadius: radius.large,
  },
  handleArea: { alignItems: "center", paddingTop: 8, paddingBottom: 12 },
  handle: { width: 36, height: 4, borderRadius: 2, backgroundColor: colors.lineStrong },
  sheetHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 6,
  },
  sheetTitles: { gap: 2 },
  link: { fontSize: 15, fontWeight: "500", color: colors.muted },
  filtersBox: { flexGrow: 0 },
  filters: { gap: 8, paddingHorizontal: 20, paddingVertical: 10 },
  chip: { height: 36, justifyContent: "center", paddingHorizontal: 15, borderRadius: radius.full, backgroundColor: colors.surfaceHigh },
  chipOn: { backgroundColor: colors.text },
  chipText: { fontSize: 14, fontWeight: "500", color: colors.text },
  chipTextOn: { color: colors.background },
  list: { flex: 1 },
  listContent: { paddingBottom: 16 },
  quiet: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 20, fontSize: 15, lineHeight: 21, color: colors.muted },
});
