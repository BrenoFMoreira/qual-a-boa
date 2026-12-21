import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EmptyState } from "@/components/EmptyState";
import { Icon } from "@/components/Icon";
import { PrimaryButton } from "@/components/PrimaryButton";
import { CLAIM_MAX_LENGTH, CLAIM_MIN_LENGTH } from "@/constants/rules";
import { colors, radius, type } from "@/constants/theme";
import { requestVenue } from "@/services/venue-admin";
import { fetchVenueById } from "@/services/venues";

// "Este local é seu?": o dono pede para administrar o local. A equipe confere
// o contato e aprova; só depois disso a conta consegue trocar a foto.
export default function ClaimVenueScreen() {
  const { venueId } = useLocalSearchParams<{ venueId: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [venueName, setVenueName] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSent, setIsSent] = useState(false);

  useEffect(() => {
    fetchVenueById(venueId)
      .then((venue) => setVenueName(venue?.name ?? null))
      .catch(() => setVenueName(null));
  }, [venueId]);

  function close() {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  }

  async function handleSubmit() {
    if (message.trim().length < CLAIM_MIN_LENGTH) return setError("Conte quem você é e deixe um contato do local.");
    setError(null);
    setIsSubmitting(true);
    const result = await requestVenue(venueId, message);
    setIsSubmitting(false);
    if (result.ok) setIsSent(true);
    else setError(result.error);
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 6 }]} keyboardShouldPersistTaps="handled">
        <View style={styles.topRow}>
          <Text style={type.label}>{venueName ?? " "}</Text>
          <Pressable onPress={close} accessibilityRole="button" accessibilityLabel="Fechar" hitSlop={12} style={styles.close}>
            <Icon name="close" size={22} />
          </Pressable>
        </View>
        {isSent ? (
          <EmptyState
            icon="check"
            title="Pedido enviado"
            message="Vamos conferir e liberar sua conta. Depois disso, você troca a foto na página do local."
            actionLabel="Voltar"
            onAction={close}
          />
        ) : (
          <>
            <Text style={type.title}>Este local é seu?</Text>
            <Text style={styles.intro}>Peça para administrar a página e escolher a foto do local.</Text>
            <TextInput
              value={message}
              onChangeText={setMessage}
              maxLength={CLAIM_MAX_LENGTH}
              multiline
              placeholder="Seu nome, sua função e o telefone ou Instagram do local"
              placeholderTextColor={colors.muted}
              accessibilityLabel="Quem é você e como falar com o local"
              style={styles.input}
            />
            <Text style={styles.privacy}>Só a equipe do Qual a Boa vê essa mensagem.</Text>
            {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
            <PrimaryButton label="Enviar pedido" onPress={handleSubmit} loading={isSubmitting} />
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 20, paddingBottom: 24 },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  close: { width: 44, height: 44, alignItems: "flex-end", justifyContent: "center" },
  intro: { marginTop: 8, fontSize: 16, lineHeight: 23, color: colors.muted },
  input: {
    marginTop: 24,
    minHeight: 120,
    padding: 14,
    borderRadius: radius.medium,
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: 16,
    textAlignVertical: "top",
  },
  privacy: { marginTop: 8, marginBottom: 24, fontSize: 13, color: colors.muted },
  error: { marginBottom: 14, fontSize: 14, color: colors.danger },
});
