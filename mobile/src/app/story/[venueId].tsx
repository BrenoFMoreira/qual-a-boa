import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, Animated, Easing, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EmptyState } from "@/components/EmptyState";
import { HeatBar } from "@/components/HeatBar";
import { Icon } from "@/components/Icon";
import { VIBE_LABELS } from "@/constants/labels";
import { colors, radius } from "@/constants/theme";
import { formatTimeAgo } from "@/lib/format";
import { deleteStory, fetchStories, reportStory } from "@/services/stories";
import { fetchVenueById } from "@/services/venues";
import type { Story } from "@/types/models";

/** Quanto tempo cada foto fica na tela. */
const STORY_MS = 6000;

// Stories de um local, em tela cheia: tocar na direita avança, na esquerda volta.
export default function StoryScreen() {
  const { venueId, start } = useLocalSearchParams<{ venueId: string; start?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [stories, setStories] = useState<Story[] | null>(null);
  const [venueName, setVenueName] = useState("");
  const [index, setIndex] = useState(0);
  const [hasError, setHasError] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [isReady, setIsReady] = useState(false); // a foto atual já apareceu?
  const [isPaused, setIsPaused] = useState(false);
  const [progress] = useState(() => new Animated.Value(0));

  const load = useCallback(async () => {
    setHasError(false);
    try {
      const [loaded, venue] = await Promise.all([fetchStories(venueId), fetchVenueById(venueId)]);
      setVenueName(venue?.name ?? "");
      setIndex(Math.max(0, loaded.findIndex((story) => story.id === start)));
      setNow(new Date());
      setStories(loaded);
    } catch {
      setHasError(true);
    }
  }, [venueId, start]);

  useEffect(() => {
    load();
  }, [load]);

  const close = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace({ pathname: "/venue/[id]", params: { id: venueId } });
  }, [router, venueId]);

  const total = stories?.length ?? 0;

  const goTo = useCallback(
    (next: number) => {
      if (next >= total) return close();
      setIsReady(false);
      progress.setValue(0);
      setIndex(Math.max(0, next));
    },
    [total, close, progress],
  );

  const current = stories?.[index];
  const currentId = current?.id;

  // O tempo só corre com a foto na tela e sem menu aberto.
  useEffect(() => {
    if (!currentId || !isReady || isPaused) return;
    progress.setValue(0);
    const animation = Animated.timing(progress, { toValue: 1, duration: STORY_MS, easing: Easing.linear, useNativeDriver: false });
    animation.start(({ finished }) => {
      if (finished) goTo(index + 1);
    });
    return () => animation.stop();
  }, [currentId, isReady, isPaused, index, goTo, progress]);

  function removeFromList(story: Story) {
    const rest = (stories ?? []).filter((item) => item.id !== story.id);
    if (rest.length === 0) return close();
    setIsReady(false);
    setStories(rest);
    setIndex(Math.min(index, rest.length - 1));
  }

  async function runDelete(story: Story) {
    const result = await deleteStory(story);
    if (result.ok) removeFromList(story);
    else Alert.alert("Não deu para apagar", result.error);
    setIsPaused(false);
  }

  async function runReport(story: Story) {
    const result = await reportStory(story);
    if (result.ok) {
      Alert.alert("Denúncia enviada", "Obrigado por avisar.");
      removeFromList(story);
    } else Alert.alert("Não deu para denunciar", result.error);
    setIsPaused(false);
  }

  function openMenu(story: Story) {
    setIsPaused(true);
    const resume = () => setIsPaused(false);
    const action = story.isMine
      ? { text: "Apagar", style: "destructive" as const, onPress: () => runDelete(story) }
      : { text: "Denunciar", style: "destructive" as const, onPress: () => runReport(story) };
    Alert.alert(
      story.isMine ? "Apagar este story?" : "Denunciar este story?",
      story.isMine ? "Ele sai do ar na hora." : "Use para foto ofensiva, falsa ou que expõe alguém.",
      [{ text: "Cancelar", style: "cancel", onPress: resume }, action],
      { cancelable: true, onDismiss: resume },
    );
  }

  if (hasError || (stories !== null && !current)) {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <EmptyState
          icon={hasError ? "offline" : "photo"}
          title={hasError ? "Não deu para carregar" : "Nenhum story no ar"}
          message={hasError ? "Confira sua internet." : "As fotos deste local já saíram do ar."}
          actionLabel={hasError ? "Tentar de novo" : "Voltar"}
          onAction={hasError ? load : close}
        />
        {hasError ? (
          <Pressable onPress={close} accessibilityRole="button" hitSlop={12}>
            <Text style={styles.back}>Voltar</Text>
          </Pressable>
        ) : null}
      </View>
    );
  }

  if (!current) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.text} />
      </View>
    );
  }

  const isHouse = current.kind === "house";

  return (
    <View style={styles.container}>
      <Image
        key={current.id}
        source={{ uri: current.photoUrl }}
        style={StyleSheet.absoluteFill}
        contentFit="contain"
        onLoad={() => setIsReady(true)}
        onError={() => setIsReady(true)}
        accessibilityLabel={isHouse ? `Story de ${venueName}` : `Story de ${current.author} em ${venueName}`}
      />
      {!isReady ? <ActivityIndicator style={StyleSheet.absoluteFill} color={colors.text} /> : null}

      <View style={styles.touchAreas}>
        <Pressable style={styles.touchBack} onPress={() => goTo(index - 1)} accessibilityRole="button" accessibilityLabel="Story anterior" />
        <Pressable style={styles.touchNext} onPress={() => goTo(index + 1)} accessibilityRole="button" accessibilityLabel="Próximo story" />
      </View>

      <View style={[styles.top, { paddingTop: insets.top + 8 }]} pointerEvents="box-none">
        <View style={styles.bars} pointerEvents="none">
          {stories?.map((story, position) => (
            <View key={story.id} style={styles.bar}>
              {position < index ? <View style={styles.barFull} /> : null}
              {position === index ? (
                <Animated.View style={[styles.barFill, { width: progress.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) }]} />
              ) : null}
            </View>
          ))}
        </View>
        <View style={styles.header} pointerEvents="box-none">
          <View style={styles.headerText} pointerEvents="none">
            <Text style={styles.name} numberOfLines={1}>{isHouse ? venueName : current.author}</Text>
            <Text style={styles.when}>
              {isHouse ? formatTimeAgo(current.createdAt, now) : `em ${venueName} · ${formatTimeAgo(current.createdAt, now)}`}
            </Text>
          </View>
          <Pressable onPress={() => openMenu(current)} accessibilityRole="button" accessibilityLabel={current.isMine ? "Apagar story" : "Denunciar story"} style={styles.headerButton}>
            <Icon name="more" size={22} />
          </Pressable>
          <Pressable onPress={close} accessibilityRole="button" accessibilityLabel="Fechar" style={styles.headerButton}>
            <Icon name="close" size={22} />
          </Pressable>
        </View>
      </View>

      <View style={[styles.bottom, { paddingBottom: insets.bottom + 20 }]} pointerEvents="none">
        {isHouse ? (
          <View style={styles.tag}>
            <Text style={styles.tagText}>Publicidade</Text>
          </View>
        ) : null}
        {current.vibe !== null ? (
          <View style={styles.tag}>
            <HeatBar level={current.vibe} />
            <Text style={styles.tagText}>{VIBE_LABELS[current.vibe]}</Text>
          </View>
        ) : null}
        {current.text ? <Text style={styles.caption}>{current.text}</Text> : null}
      </View>
    </View>
  );
}

const SHADE = "rgba(11, 11, 12, 0.6)";

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background },
  back: { padding: 12, fontSize: 15, fontWeight: "500", color: colors.muted },
  touchAreas: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, flexDirection: "row" },
  touchBack: { flex: 1 },
  touchNext: { flex: 2 },
  top: { position: "absolute", top: 0, left: 0, right: 0, paddingHorizontal: 12, paddingBottom: 10, backgroundColor: SHADE },
  bars: { flexDirection: "row", gap: 4 },
  bar: { flex: 1, height: 3, borderRadius: 2, overflow: "hidden", backgroundColor: "rgba(245, 245, 246, 0.3)" },
  barFull: { flex: 1, backgroundColor: colors.text },
  barFill: { height: 3, backgroundColor: colors.text },
  header: { marginTop: 8, flexDirection: "row", alignItems: "center" },
  headerText: { flex: 1, paddingLeft: 6 },
  name: { fontSize: 16, fontWeight: "600", color: colors.text },
  when: { fontSize: 13, color: colors.soft },
  headerButton: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  bottom: { position: "absolute", left: 0, right: 0, bottom: 0, alignItems: "flex-start", gap: 10, paddingHorizontal: 20, paddingTop: 16, backgroundColor: SHADE },
  tag: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.full, backgroundColor: colors.surfaceHigh },
  tagText: { fontSize: 14, fontWeight: "600", color: colors.text },
  caption: { fontSize: 17, lineHeight: 24, color: colors.text },
});
