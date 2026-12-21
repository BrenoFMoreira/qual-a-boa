import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/components/Icon";
import { PhotoField } from "@/components/PhotoField";
import { PrimaryButton } from "@/components/PrimaryButton";
import { COMMENT_MAX_LENGTH, HOUSE_STORY_HOURS } from "@/constants/rules";
import { colors, radius, type } from "@/constants/theme";
import type { Photo } from "@/services/photos";
import { publishHouseStory } from "@/services/stories";

// Story do estabelecimento: vale com o local fechado (para chamar o pessoal
// mais cedo) e sai marcado como publicidade. O servidor confere a mensalidade.
export default function HouseStoryScreen() {
  const { venueId } = useLocalSearchParams<{ venueId: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [caption, setCaption] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function close() {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  }

  async function handlePublish() {
    if (photo === null) return setError("Escolha uma foto.");
    setError(null);
    setIsSubmitting(true);
    const result = await publishHouseStory(venueId, photo, caption);
    setIsSubmitting(false);
    if (result.ok) close();
    else setError(result.error);
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 6 }]} keyboardShouldPersistTaps="handled">
        <View style={styles.topRow}>
          <Text style={type.title}>Novo story</Text>
          <Pressable onPress={close} accessibilityRole="button" accessibilityLabel="Fechar" hitSlop={12} style={styles.close}>
            <Icon name="close" size={22} />
          </Pressable>
        </View>
        <Text style={styles.intro}>Banda hoje, promoção, casa cheia: mostre o que está rolando no seu local.</Text>

        <PhotoField
          photo={photo}
          onChange={(next) => {
            setPhoto(next);
            setError(null);
          }}
          allowGallery
          disabled={isSubmitting}
        />

        <Text style={[type.heading, styles.label]}>Legenda <Text style={type.meta}>(opcional)</Text></Text>
        <TextInput
          value={caption}
          onChangeText={setCaption}
          maxLength={COMMENT_MAX_LENGTH}
          multiline
          placeholder="Hoje tem banda ao vivo às 21h"
          placeholderTextColor={colors.muted}
          accessibilityLabel="Legenda"
          style={styles.input}
        />
        <Text style={styles.counter}>{`${caption.length} / ${COMMENT_MAX_LENGTH}`}</Text>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
        <Text style={styles.note}>{`Fica ${HOUSE_STORY_HOURS} horas no ar, com o aviso "Publicidade".`}</Text>
        <PrimaryButton label="Publicar story" onPress={handlePublish} loading={isSubmitting} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 20, paddingBottom: 24 },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  close: { width: 44, height: 44, alignItems: "flex-end", justifyContent: "center" },
  intro: { marginTop: 6, marginBottom: 20, fontSize: 15, lineHeight: 21, color: colors.muted },
  label: { marginTop: 28, marginBottom: 12 },
  input: { minHeight: 90, padding: 14, borderRadius: radius.medium, backgroundColor: colors.surface, color: colors.text, fontSize: 16, textAlignVertical: "top" },
  counter: { marginTop: 6, fontSize: 13, color: colors.muted, textAlign: "right" },
  footer: { paddingHorizontal: 20, paddingTop: 12, gap: 10 },
  note: { fontSize: 13, color: colors.muted, textAlign: "center" },
  error: { fontSize: 14, color: colors.danger, textAlign: "center" },
});
