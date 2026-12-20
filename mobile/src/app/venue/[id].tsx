import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Linking, Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { EmptyState } from "@/components/EmptyState";
import { OpeningStatusText } from "@/components/OpeningStatusText";
import { PrimaryButton } from "@/components/PrimaryButton";
import { PostItem } from "@/components/PostItem";
import { VibeIndicator } from "@/components/VibeIndicator";
import { CATEGORY_LABELS } from "@/constants/labels";
import { POST_DURATION_HOURS } from "@/constants/rules";
import { colors } from "@/constants/theme";
import { formatActivity } from "@/lib/format";
import { DIRECTIONS_APP_LABELS, type DirectionsApp, getDirectionsUrl } from "@/lib/directions";
import { getWeeklyHours } from "@/lib/hours";
import { averageVibe, getActivePosts } from "@/lib/posts";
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
        <Stack.Screen options={{ title: "Carregando..." }} />
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  if (state.status === "error") {
    return (
      <View style={styles.center}>
        <Stack.Screen options={{ title: "Erro" }} />
        <EmptyState
          emoji="📡"
          title="Não deu para carregar"
          message="Confira sua internet e tente de novo."
          actionLabel="Voltar"
          onAction={goBack}
        />
      </View>
    );
  }

  if (state.status === "not-found") {
    return (
      <View style={styles.center}>
        <Stack.Screen options={{ title: "Local não encontrado" }} />
        <EmptyState
          emoji="🤷"
          title="Local não encontrado"
          message="Esse local não existe ou saiu do ar."
          actionLabel="Voltar"
          onAction={goBack}
        />
      </View>
    );
  }

  const { venue, activePosts, loadedAt } = state;

  return (
    <>
      <Stack.Screen options={{ title: venue.name }} />
      <FlatList
        data={activePosts}
        keyExtractor={(post) => post.id}
        renderItem={({ item }) => <PostItem post={item} now={loadedAt} />}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.name}>{venue.name}</Text>
            <Text style={styles.meta}>{`${CATEGORY_LABELS[venue.category]} · ${venue.neighborhood}`}</Text>
            <Text style={styles.address}>{`📍 ${venue.address}`}</Text>
            <OpeningStatusText hours={venue.hours} now={loadedAt} style={styles.opening} />
            <View style={styles.linksRow}>
              <Pressable
                onPress={() => openDirections(venue)}
                accessibilityRole="button"
                accessibilityLabel={`Como chegar em ${venue.name}`}
                style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
              >
                <Text style={styles.chipText}>🧭 Como chegar</Text>
              </Pressable>
            </View>
            {venue.instagram ? (
              <Pressable
                onPress={() => Linking.openURL(`https://www.instagram.com/${venue.instagram}/`)}
                accessibilityRole="link"
                accessibilityLabel={`Abrir o Instagram de ${venue.name}`}
                style={({ pressed }) => [styles.instagram, pressed && styles.pressed]}
              >
                <Text style={styles.instagramText}>{`📸 @${venue.instagram} · ver no Instagram`}</Text>
              </Pressable>
            ) : null}
            {venue.hours && venue.hours.length > 0 ? (
              <View style={styles.hoursCard}>
                <Text style={styles.hoursTitle}>🕒 Horário de funcionamento</Text>
                {getWeeklyHours(venue.hours).map((day) => (
                  <View key={day.label} style={styles.hoursRow}>
                    <Text style={styles.hoursDay}>{day.label}</Text>
                    <Text style={[styles.hoursText, day.text === "Fechado" && styles.hoursClosed]}>{day.text}</Text>
                  </View>
                ))}
              </View>
            ) : null}
            <View style={styles.statsRow}>
              <Text style={styles.activity}>{formatActivity(activePosts.length)}</Text>
              <VibeIndicator vibe={averageVibe(activePosts)} />
            </View>
            <View style={styles.postButton}>
              <PrimaryButton
                label="🔥 Tá rolando? Conta aí"
                onPress={() => router.push({ pathname: "/postar/[venueId]", params: { venueId: venue.id } })}
              />
            </View>
            <Text style={styles.sectionTitle}>O que estão dizendo</Text>
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            emoji="😴"
            title="Nada rolando agora"
            message={`Ninguém postou aqui nas últimas ${POST_DURATION_HOURS} horas.`}
          />
        }
        contentContainerStyle={styles.content}
      />
    </>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  content: { padding: 16 },
  header: { marginBottom: 16 },
  name: { fontSize: 26, fontWeight: "bold", color: colors.text },
  meta: { marginTop: 4, fontSize: 14, color: colors.accent },
  address: { marginTop: 4, fontSize: 14, color: colors.muted },
  opening: { marginTop: 10, fontSize: 15 },
  linksRow: { marginTop: 12, flexDirection: "row", gap: 8 },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: colors.accent,
  },
  chipText: { fontSize: 14, fontWeight: "bold", color: colors.background },
  instagram: {
    marginTop: 12,
    alignSelf: "flex-start",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.accent,
  },
  instagramText: { fontSize: 14, color: colors.accent, fontWeight: "bold" },
  pressed: { opacity: 0.7 },
  hoursCard: { marginTop: 16, padding: 14, borderRadius: 12, backgroundColor: colors.surface },
  hoursTitle: { marginBottom: 8, fontSize: 15, fontWeight: "bold", color: colors.text },
  hoursRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 2 },
  hoursDay: { fontSize: 14, color: colors.muted },
  hoursText: { fontSize: 14, color: colors.text },
  hoursClosed: { color: colors.muted },
  statsRow: {
    marginTop: 16,
    padding: 14,
    borderRadius: 12,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  activity: { fontSize: 14, color: colors.highlight },
  postButton: { marginTop: 16 },
  sectionTitle: { marginTop: 24, fontSize: 18, fontWeight: "bold", color: colors.text },
  separator: { height: 10 },
});
