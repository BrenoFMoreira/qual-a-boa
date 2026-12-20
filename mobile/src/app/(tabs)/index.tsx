import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";

import { EmptyState } from "@/components/EmptyState";
import { VenueCard } from "@/components/VenueCard";
import { colors } from "@/constants/theme";
import { getVenueRanking, type VenueRanking } from "@/lib/ranking";
import { fetchPosts, fetchVenues } from "@/services/venues";

// Busca os dados (service) e calcula o ranking (lib). Fica fora do componente
// porque não depende de nada da tela.
async function loadRanking(): Promise<VenueRanking[]> {
  const [venues, posts] = await Promise.all([fetchVenues(), fetchPosts()]);
  return getVenueRanking(venues, posts, new Date());
}

export default function FeedScreen() {
  const router = useRouter();
  // ESTADO = memória da tela. Quando muda, a tela redesenha.
  const [ranking, setRanking] = useState<VenueRanking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Roda uma vez quando a tela aparece ([] = sem dependências).
  useEffect(() => {
    loadRanking().then((result) => {
      setRanking(result);
      setIsLoading(false);
    });
  }, []);

  // Puxar a lista para baixo → recarrega.
  async function handleRefresh() {
    setIsRefreshing(true);
    const result = await loadRanking();
    setRanking(result);
    setIsRefreshing(false);
  }

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.accent} />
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
