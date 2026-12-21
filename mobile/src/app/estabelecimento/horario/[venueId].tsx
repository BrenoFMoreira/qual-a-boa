import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EmptyState } from "@/components/EmptyState";
import { Icon } from "@/components/Icon";
import { PrimaryButton } from "@/components/PrimaryButton";
import { colors, radius, type } from "@/constants/theme";
import { WEEKDAY_LONG } from "@/lib/hours";
import { closesNextDay, copyToOpenDays, maskTime, toWeekForm, validateWeek, type DayForm } from "@/lib/hours-form";
import { saveVenueHours } from "@/services/venue-admin";
import { fetchVenueById } from "@/services/venues";

// Horário de funcionamento, editado por quem administra o local. É ele que
// decide quando dá para postar (o servidor confere a permissão e o formato).
export default function VenueHoursScreen() {
  const { venueId } = useLocalSearchParams<{ venueId: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [venueName, setVenueName] = useState("");
  const [week, setWeek] = useState<DayForm[] | null>(null);
  const [hasLoadError, setHasLoadError] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const load = useCallback(async () => {
    setHasLoadError(false);
    try {
      const venue = await fetchVenueById(venueId);
      if (venue === null) throw new Error("Local não encontrado");
      setVenueName(venue.name);
      setWeek(toWeekForm(venue.hours ?? []));
    } catch {
      setHasLoadError(true);
    }
  }, [venueId]);

  useEffect(() => {
    load();
  }, [load]);

  function close() {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  }

  function changeDay(weekday: number, change: Partial<DayForm>) {
    setError(null);
    setWeek((current) => current?.map((day) => (day.weekday === weekday ? { ...day, ...change } : day)) ?? null);
  }

  async function handleSave() {
    if (week === null) return;
    const checked = validateWeek(week);
    if (!checked.ok) return setError(checked.error);
    setError(null);
    setIsSaving(true);
    const result = await saveVenueHours(venueId, checked.hours);
    setIsSaving(false);
    if (result.ok) close();
    else setError(result.error);
  }

  const firstOpen = week?.find((day) => day.isOpen);

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 6 }]} keyboardShouldPersistTaps="handled">
        <View style={styles.topRow}>
          <Text style={type.label}>{venueName}</Text>
          <Pressable onPress={close} accessibilityRole="button" accessibilityLabel="Fechar" hitSlop={12} style={styles.close}>
            <Icon name="close" size={22} />
          </Pressable>
        </View>
        <Text style={type.title}>Horário</Text>
        <Text style={styles.intro}>As pessoas só conseguem postar quando o local está aberto.</Text>

        {hasLoadError ? (
          <EmptyState icon="offline" title="Não deu para carregar" message="Confira sua internet." actionLabel="Tentar de novo" onAction={load} />
        ) : week === null ? (
          <ActivityIndicator size="large" color={colors.text} style={styles.loading} />
        ) : (
          week.map((day) => {
            const name = WEEKDAY_LONG[day.weekday];
            return (
              <View key={day.weekday} style={styles.day}>
                <View style={styles.dayTop}>
                  <Text style={type.name}>{name}</Text>
                  <Switch
                    value={day.isOpen}
                    onValueChange={(isOpen) => changeDay(day.weekday, { isOpen })}
                    trackColor={{ false: colors.lineStrong, true: colors.accent }}
                    thumbColor={colors.text}
                    ios_backgroundColor={colors.lineStrong}
                    accessibilityLabel={`${name}: aberto`}
                  />
                </View>
                {day.isOpen ? (
                  <View style={styles.times}>
                    <TimeField label={`${name}: abre às`} value={day.opensAt} onChange={(opensAt) => changeDay(day.weekday, { opensAt })} />
                    <Text style={type.meta}>até</Text>
                    <TimeField label={`${name}: fecha às`} value={day.closesAt} onChange={(closesAt) => changeDay(day.weekday, { closesAt })} />
                    {closesNextDay(day) ? <Text style={type.label}>do dia seguinte</Text> : null}
                  </View>
                ) : (
                  <Text style={type.meta}>Fechado</Text>
                )}
                {day === firstOpen ? (
                  <Text style={styles.copy} accessibilityRole="button" onPress={() => setWeek(copyToOpenDays(week, day))}>
                    Usar este horário nos outros dias abertos
                  </Text>
                ) : null}
              </View>
            );
          })
        )}
      </ScrollView>

      {week !== null && !hasLoadError ? (
        <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
          {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
          <PrimaryButton label="Salvar horário" onPress={handleSave} loading={isSaving} />
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

function TimeField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <TextInput
      value={value}
      onChangeText={(text) => onChange(maskTime(text))}
      keyboardType="number-pad"
      maxLength={5}
      placeholder="00:00"
      placeholderTextColor={colors.faint}
      accessibilityLabel={label}
      selectTextOnFocus
      style={styles.time}
    />
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 20, paddingBottom: 24 },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  close: { width: 44, height: 44, alignItems: "flex-end", justifyContent: "center" },
  intro: { marginTop: 4, marginBottom: 16, fontSize: 15, lineHeight: 21, color: colors.muted },
  loading: { marginTop: 40 },
  day: { marginBottom: 10, padding: 14, gap: 8, borderRadius: radius.medium, backgroundColor: colors.surface },
  dayTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  times: { flexDirection: "row", alignItems: "center", gap: 10 },
  time: {
    width: 76,
    paddingVertical: 10,
    borderRadius: radius.small,
    backgroundColor: colors.surfaceHigh,
    color: colors.text,
    fontSize: 16,
    textAlign: "center",
  },
  copy: { paddingVertical: 4, fontSize: 14, fontWeight: "500", color: colors.accent },
  footer: { paddingHorizontal: 20, paddingTop: 12, gap: 10, backgroundColor: colors.background },
  error: { fontSize: 14, color: colors.danger, textAlign: "center" },
});
