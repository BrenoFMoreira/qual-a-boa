import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EmptyState } from "@/components/EmptyState";
import { Icon } from "@/components/Icon";
import { PrimaryButton } from "@/components/PrimaryButton";
import { HOUSE_STORY_HOURS, MONTHLY_PRICE_BRL } from "@/constants/rules";
import { colors, radius, type } from "@/constants/theme";
import { formatBhDate } from "@/lib/hours";
import { isVenueActive } from "@/lib/venue-status";
import { fetchVenueById } from "@/services/venues";
import type { Venue } from "@/types/models";

const BENEFITS = [
  "Seu local no mapa e na lista",
  `Stories de ${HOUSE_STORY_HOURS} horas para chamar o pessoal`,
  "Foto e horário sempre atualizados por você",
];

// Situação da mensalidade. O pagamento pelo app ainda NÃO existe: a equipe
// libera cada local (private.extend_venue). Não prometer cobrança aqui.
export default function SubscriptionScreen() {
  const { venueId } = useLocalSearchParams<{ venueId: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [venue, setVenue] = useState<Venue | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [hasError, setHasError] = useState(false);

  const load = useCallback(async () => {
    setHasError(false);
    try {
      const loaded = await fetchVenueById(venueId);
      setNow(new Date());
      setVenue(loaded);
      if (loaded === null) setHasError(true);
    } catch {
      setHasError(true);
    }
  }, [venueId]);

  useEffect(() => {
    load();
  }, [load]);

  function close() {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  }

  if (venue === null) {
    return (
      <View style={styles.center}>
        {hasError ? (
          <>
            <EmptyState icon="offline" title="Não deu para carregar" message="Confira sua internet." actionLabel="Tentar de novo" onAction={load} />
            <Pressable onPress={close} accessibilityRole="button" hitSlop={12}>
              <Text style={styles.backText}>Voltar</Text>
            </Pressable>
          </>
        ) : (
          <ActivityIndicator size="large" color={colors.text} />
        )}
      </View>
    );
  }

  const isActive = isVenueActive(venue.activeUntil, now);

  return (
    <View style={styles.flex}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 6 }]}>
        <View style={styles.topRow}>
          <Text style={type.label}>{venue.name}</Text>
          <Pressable onPress={close} accessibilityRole="button" accessibilityLabel="Fechar" hitSlop={12} style={styles.close}>
            <Icon name="close" size={22} />
          </Pressable>
        </View>
        <Text style={type.title}>{isActive ? "Seu local está no mapa" : "Falta pouco para entrar no mapa"}</Text>
        <Text style={styles.intro}>
          {!isActive
            ? "O cadastro está salvo. O local aparece para todo mundo quando a mensalidade estiver em dia."
            : venue.activeUntil
              ? `Mensalidade em dia até ${formatBhDate(new Date(venue.activeUntil))}.`
              : "Este local não paga mensalidade."}
        </Text>

        <View style={styles.plan}>
          <Text style={styles.price}>
            {`R$ ${MONTHLY_PRICE_BRL}`}
            <Text style={type.meta}> por mês</Text>
          </Text>
          {BENEFITS.map((benefit) => (
            <View key={benefit} style={styles.benefit}>
              <Icon name="check" size={18} color={colors.accent} />
              <Text style={styles.benefitText}>{benefit}</Text>
            </View>
          ))}
        </View>

        {!isActive ? (
          <Text style={styles.soon}>
            O pagamento pelo app ainda não está disponível. Por enquanto, a equipe do Qual a Boa libera cada local.
          </Text>
        ) : null}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <PrimaryButton
          label="Ver meu local"
          onPress={() => router.replace({ pathname: "/venue/[id]", params: { id: venue.id } })}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background },
  backText: { padding: 12, fontSize: 15, fontWeight: "500", color: colors.muted },
  content: { paddingHorizontal: 20, paddingBottom: 24 },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  close: { width: 44, height: 44, alignItems: "flex-end", justifyContent: "center" },
  intro: { marginTop: 8, fontSize: 15, lineHeight: 21, color: colors.muted },
  plan: { marginTop: 24, padding: 18, gap: 12, borderRadius: radius.medium, backgroundColor: colors.surface },
  price: { marginBottom: 4, fontSize: 30, fontWeight: "700", color: colors.text },
  benefit: { flexDirection: "row", alignItems: "center", gap: 10 },
  benefitText: { flex: 1, fontSize: 15, color: colors.soft },
  soon: { marginTop: 18, fontSize: 14, lineHeight: 20, color: colors.muted },
  footer: { paddingHorizontal: 20, paddingTop: 12 },
});
