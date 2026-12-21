import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EmptyState } from "@/components/EmptyState";
import { Icon } from "@/components/Icon";
import { VenueAvatar } from "@/components/VenueAvatar";
import { CATEGORY_LABELS } from "@/constants/labels";
import { colors, radius, type } from "@/constants/theme";
import { matchesSearch } from "@/lib/search";
import { fetchVenues } from "@/services/venues";
import type { Venue } from "@/types/models";

// Conta de estabelecimento: "qual é o seu local?". Escolher leva ao pedido,
// que a equipe confere antes de liberar.
export default function FindMyVenueScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [venues, setVenues] = useState<Venue[] | null>(null);
  const [hasError, setHasError] = useState(false);
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    setHasError(false);
    try {
      setVenues(await fetchVenues());
    } catch {
      setHasError(true);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function close() {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top + 6 }]}>
      <View style={styles.topRow}>
        <Text style={type.title}>Qual é o seu local?</Text>
        <Pressable onPress={close} accessibilityRole="button" accessibilityLabel="Fechar" hitSlop={12} style={styles.close}>
          <Icon name="close" size={22} />
        </Pressable>
      </View>
      <TextInput
        value={search}
        onChangeText={setSearch}
        placeholder="Buscar pelo nome ou bairro"
        placeholderTextColor={colors.muted}
        accessibilityLabel="Buscar local"
        autoCorrect={false}
        style={styles.search}
      />
      {hasError ? (
        <EmptyState icon="offline" title="Não deu para carregar" message="Confira sua internet." actionLabel="Tentar de novo" onAction={load} />
      ) : venues === null ? (
        <ActivityIndicator size="large" color={colors.text} style={styles.loading} />
      ) : (
        <FlatList
          data={venues.filter((venue) => matchesSearch(`${venue.name} ${venue.neighborhood}`, search))}
          keyExtractor={(venue) => venue.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
          ListEmptyComponent={<EmptyState icon="pin" title="Nenhum local encontrado" message="Seu local ainda não está no app." />}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => router.replace({ pathname: "/estabelecimento/[venueId]", params: { venueId: item.id } })}
              accessibilityRole="button"
              accessibilityLabel={`Este é o meu local: ${item.name}`}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            >
              <VenueAvatar venue={item} level={0} />
              <View style={styles.rowText}>
                <Text style={type.name} numberOfLines={1}>{item.name}</Text>
                <Text style={type.meta} numberOfLines={1}>{`${CATEGORY_LABELS[item.category]} · ${item.neighborhood}`}</Text>
              </View>
              <Icon name="forward" size={16} color={colors.faint} />
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 20, backgroundColor: colors.background },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  close: { width: 44, height: 44, alignItems: "flex-end", justifyContent: "center" },
  search: {
    marginTop: 10,
    marginBottom: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: radius.medium,
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: 16,
  },
  loading: { marginTop: 40 },
  row: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 11, borderRadius: radius.medium },
  pressed: { backgroundColor: colors.surface },
  rowText: { flex: 1, gap: 2 },
});
