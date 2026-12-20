import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from "react-native";

import { EmptyState } from "@/components/EmptyState";
import { PrimaryButton } from "@/components/PrimaryButton";
import { PostItem } from "@/components/PostItem";
import { VibeIndicator } from "@/components/VibeIndicator";
import { CATEGORY_LABELS } from "@/constants/labels";
import { POST_DURATION_HOURS } from "@/constants/rules";
import { colors } from "@/constants/theme";
import { formatActivity } from "@/lib/format";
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
