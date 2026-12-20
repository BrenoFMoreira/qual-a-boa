import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { PrimaryButton } from "@/components/PrimaryButton";
import { VIBE_LABELS } from "@/constants/labels";
import { COMMENT_MAX_LENGTH, POST_DURATION_HOURS } from "@/constants/rules";
import { colors } from "@/constants/theme";
import { getCurrentCoordinates, type LocationResult } from "@/services/location";
import { createPost } from "@/services/posts";
import { fetchVenueById } from "@/services/venues";
import type { VibeLevel } from "@/types/models";

const VIBES: VibeLevel[] = [1, 2, 3];

/** Localização buscada ao abrir a tela vale por até 2 minutos. */
const PREFETCH_MAX_AGE_MS = 2 * 60_000;

// Tela "Tá rolando?": escolhe o nível de animação + comentário opcional.
// Quem valida as regras de verdade é o servidor (create_post).
export default function CreatePostScreen() {
  const { venueId } = useLocalSearchParams<{ venueId: string }>();
  const router = useRouter();
  const [venueName, setVenueName] = useState<string | null>(null);
  const [vibe, setVibe] = useState<VibeLevel | null>(null);
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [step, setStep] = useState<"idle" | "locating" | "posting">("idle");
  const [permissionDenied, setPermissionDenied] = useState(false);

  // Começa a buscar a localização ao abrir a tela, enquanto a pessoa escolhe
  // o clima e escreve: no "Postar" ela normalmente já está pronta.
  const prefetch = useRef<{ promise: Promise<LocationResult>; startedAt: number } | null>(null);
  useEffect(() => {
    prefetch.current = { promise: getCurrentCoordinates(), startedAt: Date.now() };
  }, []);

  async function getLocationForPost(): Promise<LocationResult> {
    const pending = prefetch.current;
    prefetch.current = null; // usa uma vez só
    if (pending && Date.now() - pending.startedAt <= PREFETCH_MAX_AGE_MS) {
      const result = await pending.promise;
      if (result.ok) return result;
    }
    return getCurrentCoordinates(); // velha ou falhou → lê de novo agora
  }

  useEffect(() => {
    fetchVenueById(venueId)
      .then((venue) => setVenueName(venue?.name ?? null))
      .catch(() => setVenueName(null));
  }, [venueId]);

  async function handleSubmit() {
    if (vibe === null) return setError("Escolha como está o clima.");
    setError(null);
    setPermissionDenied(false);
    setIsSubmitting(true);
    try {
      // 1) Localização desta postagem. 2) O servidor confere os 100 m.
      setStep("locating");
      const location = await getLocationForPost();
      if (!location.ok) {
        if (location.reason === "denied") {
          setPermissionDenied(true);
          return setError("Para postar, o app precisa ver sua localização (só neste momento; ela não é salva).");
        }
        return setError("Não deu para pegar sua localização. Confira se o GPS está ligado.");
      }
      setStep("posting");
      const result = await createPost(venueId, vibe, comment, location.coords);
      if (!result.ok) return setError(result.error);
    } finally {
      setIsSubmitting(false);
      setStep("idle");
    }
    router.back(); // a tela do local recarrega sozinha ao voltar
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Stack.Screen options={{ title: "Tá rolando?" }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.venue}>{venueName ?? " "}</Text>
        <Text style={styles.question}>Como está agora?</Text>

        <View style={styles.vibes} accessibilityRole="radiogroup">
          {VIBES.map((level) => {
            const isSelected = vibe === level;
            return (
              <Pressable
                key={level}
                onPress={() => {
                  setVibe(level);
                  setError(null);
                }}
                accessibilityRole="radio"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={VIBE_LABELS[level]}
                style={[styles.vibe, isSelected && styles.vibeSelected]}
              >
                <Text style={styles.vibeEmoji}>{"🔥".repeat(level)}</Text>
                <Text style={[styles.vibeLabel, isSelected && styles.vibeLabelSelected]}>{VIBE_LABELS[level]}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.label}>Comentário (opcional)</Text>
        <TextInput
          value={comment}
          onChangeText={setComment}
          maxLength={COMMENT_MAX_LENGTH}
          multiline
          placeholder="Ex.: pista lotada, fila andando rápido…"
          placeholderTextColor={colors.muted}
          accessibilityLabel="Comentário"
          style={styles.input}
        />
        <Text style={styles.counter}>{`${comment.length}/${COMMENT_MAX_LENGTH}`}</Text>

        {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}

        {permissionDenied ? (
          <Text style={styles.settingsLink} onPress={() => Linking.openSettings()} accessibilityRole="link">
            Abrir os Ajustes para liberar a localização
          </Text>
        ) : null}

        <PrimaryButton label="Postar" onPress={handleSubmit} loading={isSubmitting} />
        <Text style={styles.hint}>
          {step === "locating"
            ? "Conferindo se você está no local…"
            : step === "posting"
              ? "Postando…"
              : `Você precisa estar a até 100 m do local. Seu post some sozinho em ${POST_DURATION_HOURS} horas.`}
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20 },
  venue: { fontSize: 24, fontWeight: "bold", color: colors.text },
  question: { marginTop: 4, marginBottom: 16, fontSize: 16, color: colors.accent },
  vibes: { flexDirection: "row", gap: 10 },
  vibe: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  vibeSelected: { borderColor: colors.accent, borderWidth: 2 },
  vibeEmoji: { fontSize: 20 },
  vibeLabel: { marginTop: 6, fontSize: 14, color: colors.muted },
  vibeLabelSelected: { color: colors.text, fontWeight: "bold" },
  label: { marginTop: 24, marginBottom: 6, fontSize: 14, fontWeight: "600", color: colors.accent },
  input: {
    minHeight: 90,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: 16,
    textAlignVertical: "top",
  },
  counter: { marginTop: 4, marginBottom: 16, fontSize: 12, color: colors.muted, textAlign: "right" },
  error: { marginBottom: 14, fontSize: 14, color: colors.danger, textAlign: "center" },
  settingsLink: { marginBottom: 14, fontSize: 14, color: colors.accent, textAlign: "center", textDecorationLine: "underline" },
  hint: { marginTop: 12, fontSize: 13, color: colors.muted, textAlign: "center" },
});
