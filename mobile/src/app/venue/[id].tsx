import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EmptyState } from "@/components/EmptyState";
import { HeatBar } from "@/components/HeatBar";
import { Icon } from "@/components/Icon";
import { OpeningStatusText } from "@/components/OpeningStatusText";
import { PrimaryButton } from "@/components/PrimaryButton";
import { PostItem } from "@/components/PostItem";
import { CATEGORY_LABELS, VIBE_LABELS } from "@/constants/labels";
import { POST_DURATION_HOURS } from "@/constants/rules";
import { colors, fonts, heat, type } from "@/constants/theme";
import { formatActivity } from "@/lib/format";
import { DIRECTIONS_APP_LABELS, type DirectionsApp, getDirectionsUrl } from "@/lib/directions";
import { getBhWeekday, getOpeningStatus, getWeeklyHours } from "@/lib/hours";
import { averageVibe, getActivePosts, toVibeLevel } from "@/lib/posts";
import { fetchActivePosts } from "@/services/posts";
import { fetchVenueById } from "@/services/venues";
import type { Post, Venue } from "@/types/models";

// Os 3 "momentos" possíveis da tela. O TypeScript garante que, em "ready",
// venue e posts existem (sem precisar checar null em todo lugar).
type ScreenState =
  | { status: "loading" }
  | { status: "not-found" }
  | { status: "error" }
  | { status: "ready"; venue: Venue; activePosts: Post[]; loadedAt: Date };

export default function VenueScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [state, setState] = useState<ScreenState>({ status: "loading" });

  // Recarrega ao abrir e ao voltar da tela de postar.
  useFocusEffect(
    useCallback(() => {
      Promise.all([fetchVenueById(id), fetchActivePosts(id)])
        .then(([venue, posts]) => {
          if (venue === null) {
            setState({ status: "not-found" });
            return;
          }
          const loadedAt = new Date();
          setState({ status: "ready", venue, activePosts: getActivePosts(posts, loadedAt), loadedAt });
        })
        .catch(() => setState({ status: "error" }));
    }, [id]),
  );

  // "Como chegar": escolhe o app de mapa e abre a rota até o local.
  function openDirections(venue: Venue) {
    const open = (app: DirectionsApp) => Linking.openURL(getDirectionsUrl(app, venue));
    if (Platform.OS === "web") {
      open("google"); // no navegador não há menu de opções
      return;
    }
    const apps: DirectionsApp[] = Platform.OS === "ios" ? ["waze", "apple", "google"] : ["waze", "google"];
    Alert.alert("Como chegar", `Abrir a rota até ${venue.name} no:`, [
      ...apps.map((app) => ({ text: DIRECTIONS_APP_LABELS[app], onPress: () => open(app) })),
      { text: "Cancelar", style: "cancel" as const },
    ]);
  }

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  }

  if (state.status === "loading") {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.text} />
      </View>
    );
  }

  if (state.status === "error" || state.status === "not-found") {
    const isError = state.status === "error";
    return (
      <View style={styles.center}>
        <EmptyState
          icon={isError ? "offline" : "pin"}
          title={isError ? "Não deu para carregar" : "Local não encontrado"}
          message={isError ? "Confira sua internet e tente de novo." : "Esse local não existe ou saiu do ar."}
          actionLabel="Voltar"
          onAction={goBack}
        />
      </View>
    );
  }

  const { venue, activePosts, loadedAt } = state;
  const vibe = averageVibe(activePosts);
  const level = vibe === null ? 0 : toVibeLevel(vibe);
  const tint = level === 0 ? colors.lineStrong : heat[level];
  const opening = getOpeningStatus(venue.hours, loadedAt);
  const today = getBhWeekday(loadedAt);
  const weekdays = [1, 2, 3, 4, 5, 6, 0];

  return (
    <View style={styles.flex}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 110 }}>
        {/* Topo tingido pela cor do calor do local (como o Spotify faz com a capa do álbum). */}
        <LinearGradient
          colors={[`${tint}99`, `${tint}33`, `${tint}00`]}
          style={[styles.hero, { paddingTop: insets.top + 4 }]}
        >
          <Pressable onPress={goBack} accessibilityRole="button" accessibilityLabel="Voltar" hitSlop={10} style={styles.back}>
            <Icon name="back" size={24} />
          </Pressable>
          <Text style={styles.kicker}>{`${CATEGORY_LABELS[venue.category]} · ${venue.neighborhood}`.toUpperCase()}</Text>
          <Text style={styles.name}>{venue.name.toUpperCase()}</Text>
          <Text style={styles.address}>{venue.address}</Text>
          {opening && opening.state !== "closing-soon" ? (
            <OpeningStatusText hours={venue.hours} now={loadedAt} style={styles.opening} />
          ) : null}
        </LinearGradient>

        {opening?.state === "closing-soon" ? (
          <View style={styles.closing} accessibilityRole="alert">
            <Icon name="clock" size={22} color={colors.background} />
            <View style={styles.flexShrink}>
              <Text style={styles.closingTitle}>{opening.message.toUpperCase()}</Text>
              <Text style={styles.closingText}>Ainda dá tempo, mas corre.</Text>
            </View>
          </View>
        ) : null}

        <View style={styles.section}>
          <View style={styles.vibeRow}>
            <View style={styles.flexShrink}>
              <Text style={[styles.vibeLabel, { color: level === 0 ? colors.muted : heat[level] }]}>
                {level === 0 ? "PARADO" : VIBE_LABELS[level].toUpperCase()}
              </Text>
              <Text style={styles.vibeMeta}>{formatActivity(activePosts.length)}</Text>
            </View>
            <HeatBar level={level} width={30} height={10} />
          </View>

          <View style={styles.actions}>
            <View style={styles.action}>
              <PrimaryButton label="Como chegar" icon="directions" variant="paper" onPress={() => openDirections(venue)} />
            </View>
            {venue.instagram ? (
              <View style={styles.action}>
                <PrimaryButton
                  label="Instagram"
                  icon="camera"
                  variant="outline"
                  onPress={() => Linking.openURL(`https://www.instagram.com/${venue.instagram}/`)}
                />
              </View>
            ) : null}
          </View>

          {venue.hours && venue.hours.length > 0 ? (
            <>
              <Text style={[type.label, styles.sectionLabel]}>HORÁRIO</Text>
              {getWeeklyHours(venue.hours).map((day, index) => {
                const isToday = weekdays[index] === today;
                return (
                  <View key={day.label} style={styles.hoursRow}>
                    <Text style={[styles.hoursDay, isToday && styles.today]}>{isToday ? `${day.label} · hoje` : day.label}</Text>
                    <Text style={[styles.hoursText, day.text === "Fechado" && styles.hoursClosed, isToday && styles.today]}>
                      {day.text}
                    </Text>
                  </View>
                );
              })}
            </>
          ) : null}

          <Text style={[type.label, styles.sectionLabel]}>O QUE ESTÃO DIZENDO</Text>
          {activePosts.length === 0 ? (
            <Text style={styles.empty}>{`Ninguém postou aqui nas últimas ${POST_DURATION_HOURS} horas.`}</Text>
          ) : (
            activePosts.map((post) => <PostItem key={post.id} post={post} now={loadedAt} />)
          )}
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <PrimaryButton
          label="Tá rolando? Posta aí"
          big
          onPress={() => router.push({ pathname: "/postar/[venueId]", params: { venueId: venue.id } })}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  flexShrink: { flexShrink: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background },
  hero: { paddingHorizontal: 20, paddingBottom: 20 },
  back: { width: 44, height: 44, marginLeft: -10, justifyContent: "center", alignItems: "center" },
  kicker: { marginTop: 4, fontFamily: fonts.label, fontSize: 12, letterSpacing: 1.5, color: colors.text },
  name: { marginTop: 4, fontFamily: fonts.display, fontSize: 50, lineHeight: 54, color: colors.text },
  address: { marginTop: 6, fontFamily: fonts.body, fontSize: 14, color: colors.text },
  opening: { marginTop: 8, fontSize: 14, color: colors.text },
  closing: {
    marginHorizontal: 20,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: heat[2],
  },
  closingTitle: { fontFamily: fonts.display, fontSize: 22, lineHeight: 26, color: colors.background },
  closingText: { fontFamily: fonts.bold, fontSize: 13, color: colors.background },
  section: { paddingHorizontal: 20 },
  vibeRow: {
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  vibeLabel: { fontFamily: fonts.display, fontSize: 24, lineHeight: 28 },
  vibeMeta: { marginTop: 2, fontFamily: fonts.body, fontSize: 13, color: colors.muted },
  actions: { marginTop: 14, flexDirection: "row", gap: 8 },
  action: { flex: 1 },
  sectionLabel: { marginTop: 24, marginBottom: 6 },
  hoursRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  hoursDay: { fontFamily: fonts.body, fontSize: 14, color: colors.muted },
  hoursText: { fontFamily: fonts.body, fontSize: 14, color: colors.text },
  hoursClosed: { color: colors.muted },
  today: { fontFamily: fonts.label, color: colors.text },
  empty: { paddingVertical: 14, fontFamily: fonts.body, fontSize: 14, color: colors.muted },
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 20,
    paddingTop: 12,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
});
