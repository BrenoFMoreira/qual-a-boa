import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";

import { EmptyState } from "@/components/EmptyState";
import { VenueCard } from "@/components/VenueCard";
import { colors } from "@/constants/theme";
import { getVenueRanking, type VenueRanking } from "@/lib/ranking";
import { fetchActivePosts } from "@/services/posts";
import { fetchVenues } from "@/services/venues";

// Busca os dados (service) e calcula o ranking (lib). Fica fora do componente
// porque não depende de nada da tela.
async function loadRanking(): Promise<VenueRanking[]> {
  const [venues, posts] = await Promise.all([fetchVenues(), fetchActivePosts()]);
  return getVenueRanking(venues, posts, new Date());
}

export default function FeedScreen() {
  const router = useRouter();
  // ESTADO = memória da tela. Quando muda, a tela redesenha.
  const [ranking, setRanking] = useState<VenueRanking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [hasError, setHasError] = useState(false);

  // Busca os dados; se a internet/banco falhar, mostra a tela de erro
  // em vez de ficar carregando para sempre.
  async function load() {
    try {
      setRanking(await loadRanking());
      setHasError(false);
    } catch {
      setHasError(true);
    }
  }

  // Recarrega toda vez que a tela volta a aparecer (ex.: depois de postar).
  useFocusEffect(
    useCallback(() => {
      load().finally(() => setIsLoading(false));
    }, []),
  );

  // Puxar a lista para baixo → recarrega.
  async function handleRefresh() {
    setIsRefreshing(true);
    await load();
    setIsRefreshing(false);
  }

  async function handleRetry() {
    setIsLoading(true);
    await load();
    setIsLoading(false);
  }

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  if (hasError) {
    return (
      <View style={styles.center}>
        <EmptyState
          emoji="📡"
          title="Não deu para carregar"
          message="Confira sua internet e tente de novo."
          actionLabel="Tentar de novo"
          onAction={handleRetry}
        />
      </View>
    );
  }

  return (
    <FlatList
      data={ranking}
      keyExtractor={(item) => item.venue.id}
      renderItem={({ item, index }) => (
        <VenueCard
          venue={item.venue}
          position={index + 1}
          activePostCount={item.activePostCount}
          averageVibe={item.averageVibe}
          onPress={() => router.push({ pathname: "/venue/[id]", params: { id: item.venue.id } })}
        />
      )}
      ItemSeparatorComponent={() => <View style={styles.separator} />}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={styles.subtitle}>Descubra onde a noite está rolando em BH</Text>
          <Text style={styles.hint}>Os rolês mais quentes da região</Text>
        </View>
      }
      ListEmptyComponent={<EmptyState title="Nenhum local cadastrado" message="Volte mais tarde!" />}
      refreshControl={
        <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={colors.accent} />
      }
      contentContainerStyle={styles.listContent}
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  listContent: { padding: 16 },
  header: { marginBottom: 16 },
  subtitle: { fontSize: 16, color: colors.accent },
  hint: { marginTop: 4, fontSize: 14, color: colors.highlight },
  separator: { height: 12 },
});
