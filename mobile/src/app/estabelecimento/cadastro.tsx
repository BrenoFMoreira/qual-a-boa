import { useRouter } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FormField } from "@/components/FormField";
import { Icon } from "@/components/Icon";
import { PinMap } from "@/components/PinMap";
import { PrimaryButton } from "@/components/PrimaryButton";
import { CATEGORY_LABELS } from "@/constants/labels";
import { MONTHLY_PRICE_BRL } from "@/constants/rules";
import { colors, radius, type } from "@/constants/theme";
import { cleanCnpj, maskCnpj } from "@/lib/cnpj";
import { BH_REGION, type Region } from "@/lib/map";
import { cleanInstagram, EMPTY_VENUE_FORM, validateVenueForm, type VenueForm, type VenueFormErrors } from "@/lib/venue-form";
import { geocodeAddress, type Coordinates } from "@/services/location";
import { registerVenue } from "@/services/venue-admin";
import type { VenueCategory } from "@/types/models";

const CATEGORIES: VenueCategory[] = ["bar", "balada", "boteco", "pub", "show"];

/** Passo do mapa: onde ele abre e se o endereço foi encontrado. */
type MapStep = { region: Region; wasFound: boolean };

// Cadastro do estabelecimento em dois passos: os dados e o ponto no mapa.
// O ponto importa: é dele que o app mede os 100 m para as pessoas postarem.
export default function RegisterVenueScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [form, setForm] = useState<VenueForm>(EMPTY_VENUE_FORM);
  const [errors, setErrors] = useState<VenueFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [mapStep, setMapStep] = useState<MapStep | null>(null);
  const [coords, setCoords] = useState<Coordinates | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  function close() {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  }

  function change(patch: Partial<VenueForm>) {
    setForm((current) => ({ ...current, ...patch }));
    setErrors((current) => {
      const next = { ...current };
      for (const field of Object.keys(patch) as (keyof VenueForm)[]) delete next[field];
      return next;
    });
  }

  async function handleContinue() {
    const found = validateVenueForm(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setIsLoading(true);
    const point = await geocodeAddress(`${form.address.trim()}, ${form.neighborhood.trim()}, Belo Horizonte, MG, Brasil`);
    setIsLoading(false);
    setCoords(point); // null = o dono precisa mexer no mapa antes de cadastrar
    setSubmitError(null);
    setMapStep(
      point
        ? { region: { ...point, latitudeDelta: 0.004, longitudeDelta: 0.004 }, wasFound: true }
        : { region: BH_REGION, wasFound: false },
    );
  }

  async function handleRegister() {
    if (coords === null) return setSubmitError("Arraste o mapa até o pino ficar em cima do seu local.");
    if (form.category === null) return;
    setSubmitError(null);
    setIsLoading(true);
    const result = await registerVenue(
      { ...form, category: form.category, cnpj: cleanCnpj(form.cnpj), instagram: cleanInstagram(form.instagram) },
      coords,
    );
    setIsLoading(false);
    if (result.ok) router.replace({ pathname: "/estabelecimento/mensalidade/[venueId]", params: { venueId: result.venueId } });
    else setSubmitError(result.error);
  }

  if (mapStep !== null) {
    return (
      <View style={styles.flex}>
        <View style={[styles.mapHeader, { paddingTop: insets.top + 6 }]}>
          <Pressable onPress={() => setMapStep(null)} accessibilityRole="button" accessibilityLabel="Voltar para os dados" hitSlop={10} style={styles.back}>
            <Icon name="back" size={24} />
          </Pressable>
          <Text style={type.title}>É aqui mesmo?</Text>
          <Text style={styles.intro}>
            {mapStep.wasFound
              ? "Arraste o mapa até o pino ficar em cima da entrada do seu local."
              : "Não achamos esse endereço. Arraste o mapa até o pino ficar em cima do seu local."}
          </Text>
        </View>
        <PinMap
          initialRegion={mapStep.region}
          onChange={(point) => {
            // Ao abrir, o mapa avisa a posição inicial: sem endereço achado, isso não vale como escolha.
            const isStart = Math.abs(point.latitude - mapStep.region.latitude) < 0.0002 && Math.abs(point.longitude - mapStep.region.longitude) < 0.0002;
            if (mapStep.wasFound || !isStart) setCoords(point);
          }}
        />
        <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
          {submitError ? <Text style={styles.error} accessibilityRole="alert">{submitError}</Text> : null}
          <Text style={styles.note}>As pessoas só postam a até 100 m deste ponto.</Text>
          <PrimaryButton label="Cadastrar meu local" onPress={handleRegister} loading={isLoading} />
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 6 }]} keyboardShouldPersistTaps="handled">
        <View style={styles.topRow}>
          <Text style={type.title}>Seu estabelecimento</Text>
          <Pressable onPress={close} accessibilityRole="button" accessibilityLabel="Fechar" hitSlop={12} style={styles.close}>
            <Icon name="close" size={22} />
          </Pressable>
        </View>
        <Text style={[styles.intro, styles.formIntro]}>{`Ele aparece no mapa enquanto a mensalidade de R$ ${MONTHLY_PRICE_BRL} estiver em dia.`}</Text>

        <FormField label="Nome do local" value={form.name} onChangeText={(name) => change({ name })} error={errors.name} autoCapitalize="words" maxLength={80} />

        <Text style={styles.label}>Tipo</Text>
        <View style={styles.chips} accessibilityRole="radiogroup">
          {CATEGORIES.map((category) => {
            const isOn = form.category === category;
            return (
              <Pressable
                key={category}
                onPress={() => change({ category })}
                accessibilityRole="radio"
                accessibilityState={{ selected: isOn }}
                accessibilityLabel={CATEGORY_LABELS[category]}
                style={[styles.chip, isOn && styles.chipOn]}
              >
                <Text style={[styles.chipText, isOn && styles.chipTextOn]}>{CATEGORY_LABELS[category]}</Text>
              </Pressable>
            );
          })}
        </View>
        {errors.category ? <Text style={styles.fieldError}>{errors.category}</Text> : null}

        <View style={styles.afterChips}>
          <FormField label="Rua e número" value={form.address} onChangeText={(address) => change({ address })} error={errors.address} autoCapitalize="words" maxLength={160} placeholder="Rua, número" />
        </View>
        <FormField label="Bairro" value={form.neighborhood} onChangeText={(neighborhood) => change({ neighborhood })} error={errors.neighborhood} autoCapitalize="words" maxLength={60} />
        <FormField label="CNPJ" value={form.cnpj} onChangeText={(cnpj) => change({ cnpj: maskCnpj(cnpj) })} error={errors.cnpj} keyboardType="numbers-and-punctuation" autoCapitalize="characters" placeholder="00.000.000/0000-00" />
        <Text style={styles.cnpjHint}>Só você e a equipe do app veem o CNPJ.</Text>
        <FormField label="Instagram (opcional)" value={form.instagram} onChangeText={(instagram) => change({ instagram })} error={errors.instagram} placeholder="@seubar" />
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        {Object.keys(errors).length > 0 ? <Text style={styles.error} accessibilityRole="alert">Confira os campos marcados.</Text> : null}
        <PrimaryButton label="Continuar" onPress={handleContinue} loading={isLoading} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 20, paddingBottom: 24 },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  close: { width: 44, height: 44, alignItems: "flex-end", justifyContent: "center" },
  intro: { marginTop: 6, fontSize: 15, lineHeight: 21, color: colors.muted },
  formIntro: { marginBottom: 20 },
  label: { ...type.label, marginBottom: 8 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { height: 40, justifyContent: "center", paddingHorizontal: 16, borderRadius: radius.full, backgroundColor: colors.surface },
  chipOn: { backgroundColor: colors.text },
  chipText: { fontSize: 15, fontWeight: "500", color: colors.text },
  chipTextOn: { color: colors.background },
  afterChips: { marginTop: 16 },
  fieldError: { marginTop: 6, fontSize: 13, color: colors.danger },
  cnpjHint: { marginTop: -8, marginBottom: 16, fontSize: 13, color: colors.muted },
  mapHeader: { paddingHorizontal: 20, paddingBottom: 14 },
  back: { width: 44, height: 44, marginLeft: -12, justifyContent: "center", alignItems: "center" },
  footer: { paddingHorizontal: 20, paddingTop: 12, gap: 10, backgroundColor: colors.background },
  note: { fontSize: 13, color: colors.muted, textAlign: "center" },
  error: { fontSize: 14, color: colors.danger, textAlign: "center" },
});
