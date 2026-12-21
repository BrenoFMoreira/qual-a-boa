import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { useSafeAreaInsets } from "react-native-safe-area-context";

import { HeatBar } from "@/components/HeatBar";
import { Icon } from "@/components/Icon";
import { PhotoField } from "@/components/PhotoField";
import { PrimaryButton } from "@/components/PrimaryButton";
import { VIBE_LABELS } from "@/constants/labels";
import { CHECKIN_RADIUS_M, COMMENT_MAX_LENGTH, POST_DURATION_MS } from "@/constants/rules";
import { colors, radius, type } from "@/constants/theme";
import { formatBhClock } from "@/lib/hours";
import { getCurrentCoordinates, type LocationResult } from "@/services/location";
import type { Photo } from "@/services/photos";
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
  const insets = useSafeAreaInsets();
  const [venueName, setVenueName] = useState<string | null>(null);
  const [vibe, setVibe] = useState<VibeLevel | null>(null);
  const [comment, setComment] = useState("");
  const [photo, setPhoto] = useState<Photo | null>(null);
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
      const result = await createPost(venueId, vibe, comment, location.coords, photo);
      if (!result.ok) return setError(result.error);
    } finally {
      setIsSubmitting(false);
      setStep("idle");
    }
    close(); // a tela de onde veio (local ou mapa) recarrega sozinha ao voltar
  }

  function close() {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  }

  const expiresAt = formatBhClock(new Date(Date.now() + POST_DURATION_MS));

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 6 }]} keyboardShouldPersistTaps="handled">
        <View style={styles.topRow}>
          <Text style={type.label}>Postar em</Text>
          <Pressable onPress={close} accessibilityRole="button" accessibilityLabel="Fechar" hitSlop={12} style={styles.close}>
            <Icon name="close" size={22} />
          </Pressable>
        </View>
        <Text style={styles.venue}>{venueName ?? " "}</Text>

        <Text style={[type.heading, styles.question]}>Como tá aí?</Text>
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
                <HeatBar level={level} />
                <Text style={[styles.vibeLabel, isSelected && styles.vibeLabelSelected]}>
                  {VIBE_LABELS[level]}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[type.heading, styles.question]}>Mostra como tá <Text style={type.meta}>(opcional)</Text></Text>
        <PhotoField photo={photo} onChange={setPhoto} disabled={isSubmitting} />
        <Text style={styles.photoHint}>A foto vira um story na página do local e some junto com o post.</Text>

        <Text style={[type.heading, styles.question]}>Conta mais <Text style={type.meta}>(opcional)</Text></Text>
        <TextInput
          value={comment}
          onChangeText={setComment}
          maxLength={COMMENT_MAX_LENGTH}
          multiline
          placeholder="Pista cheia, fila andando, chope gelado…"
          placeholderTextColor={colors.muted}
          accessibilityLabel="Comentário"
          style={styles.input}
        />
        <Text style={styles.counter}>{`${comment.length} / ${COMMENT_MAX_LENGTH}`}</Text>

        {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}

        {permissionDenied ? (
          <Text style={styles.settingsLink} onPress={() => Linking.openSettings()} accessibilityRole="link">
            Abrir os Ajustes para liberar a localização
          </Text>
        ) : null}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <View style={styles.footerNote}>
          <Icon name="clock" size={15} color={colors.muted} />
          <Text style={styles.footerText}>
            {step === "locating"
              ? "Conferindo se você está no local…"
              : step === "posting"
                ? "Postando…"
                : `Seu post some às ${expiresAt} · precisa estar a até ${CHECKIN_RADIUS_M} m`}
          </Text>
        </View>
        <PrimaryButton label="Postar" onPress={handleSubmit} loading={isSubmitting} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 20, paddingBottom: 24 },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  close: { width: 44, height: 44, alignItems: "flex-end", justifyContent: "center" },
  venue: { ...type.title },
  question: { marginTop: 28, marginBottom: 12 },
  vibes: { flexDirection: "row", gap: 10 },
  vibe: {
    flex: 1,
    alignItems: "center",
    gap: 10,
    paddingVertical: 18,
    borderWidth: 1.5,
    borderColor: colors.surface,
    borderRadius: radius.medium,
    backgroundColor: colors.surface,
  },
  vibeSelected: { borderColor: colors.accent, backgroundColor: colors.surfaceHigh },
  vibeLabel: { fontSize: 15, fontWeight: "500", color: colors.soft },
  vibeLabelSelected: { color: colors.text },
  photoHint: { marginTop: 8, fontSize: 13, color: colors.muted },
  input: {
    minHeight: 100,
    padding: 14,
    borderRadius: radius.medium,
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: 16,
    textAlignVertical: "top",
  },
  counter: { marginTop: 6, fontSize: 13, color: colors.muted, textAlign: "right" },
  error: { marginTop: 14, fontSize: 14, color: colors.danger, textAlign: "center" },
  settingsLink: { marginTop: 10, fontSize: 14, fontWeight: "600", color: colors.text, textAlign: "center", textDecorationLine: "underline" },
  footer: { paddingHorizontal: 20, paddingTop: 12, gap: 12 },
  footerNote: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
  footerText: { fontSize: 13, color: colors.muted },
});
