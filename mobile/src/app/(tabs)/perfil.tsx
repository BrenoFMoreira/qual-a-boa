import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EmptyState } from "@/components/EmptyState";
import { Icon } from "@/components/Icon";
import { PrimaryButton } from "@/components/PrimaryButton";
import { colors, radius, type } from "@/constants/theme";
import { signOut } from "@/services/auth";
import { getLevelProgress } from "@/lib/levels";
import { fetchLevels, fetchMyProfile, fetchTitles, selectTitle } from "@/services/profile";
import { fetchMyVenues, type MyVenue } from "@/services/venue-admin";
import type { LevelInfo, Profile, Title } from "@/types/models";

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [myVenues, setMyVenues] = useState<MyVenue[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [titles, setTitles] = useState<Title[]>([]);
  const [levels, setLevels] = useState<LevelInfo[]>([]);
  const [selectedTitleId, setSelectedTitleId] = useState<string | null>(null);
  const [hasError, setHasError] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [titleError, setTitleError] = useState<string | null>(null);

  // Toca no título: passa a exibir; toca de novo no que está exibindo: tira.
  // Atualiza a tela na hora e desfaz se o servidor recusar.
  async function handleSelectTitle(titleId: string) {
    const previous = selectedTitleId;
    const next = previous === titleId ? null : titleId;
    setSelectedTitleId(next);
    setTitleError(null);
    const result = await selectTitle(next);
    if (!result.ok) {
      setSelectedTitleId(previous);
      setTitleError(result.error);
    }
  }

  async function load() {
    try {
      const [loadedProfile, loadedTitles, loadedLevels, loadedVenues] = await Promise.all([
        fetchMyProfile(),
        fetchTitles(),
        fetchLevels(),
        fetchMyVenues(),
      ]);
      setMyVenues(loadedVenues);
      setProfile(loadedProfile);
      setLevels(loadedLevels);
      setTitles(loadedTitles);
      setSelectedTitleId(loadedProfile.selectedTitleId);
      setHasError(false);
    } catch {
      setHasError(true);
    }
  }

  // Recarrega sempre que a aba aparece (pontos mudam depois de postar).
  useFocusEffect(
    useCallback(() => {
      load();
    }, []),
  );

  // Sair: a sessão some e o layout raiz leva para o login sozinho.
  async function handleSignOut() {
    setIsSigningOut(true);
    await signOut();
  }

  if (hasError) {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <EmptyState icon="offline" title="Não deu para carregar o perfil" message="Confira sua internet." actionLabel="Tentar de novo" onAction={load} />
        <View style={styles.signOutAlone}>
          <PrimaryButton label="Sair da conta" variant="secondary" onPress={handleSignOut} loading={isSigningOut} />
        </View>
      </View>
    );
  }

  if (profile === null) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.text} />
      </View>
    );
  }

  const selectedTitle = titles.find((title) => title.id === selectedTitleId);
  const levelProgress = getLevelProgress(profile.points, levels);
  const percent = Math.round(levelProgress.progress * 100);
  const visibleTitles = titles.filter((title) => !title.secret || profile.unlockedTitleIds.includes(title.id));
  const hiddenSecrets = titles.length - visibleTitles.length;

  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 16 }]}>
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{profile.username.charAt(0).toUpperCase()}</Text>
        </View>
        <Text style={styles.username} numberOfLines={1}>{`@${profile.username}`}</Text>
      </View>
      {selectedTitle ? (
        <View style={styles.stamp}>
          <Text style={styles.stampText}>{selectedTitle.name}</Text>
        </View>
      ) : (
        <Text style={styles.noTitle}>{profile.accountType === "venue" ? "Conta de estabelecimento" : "Sem título escolhido"}</Text>
      )}

      {profile.accountType === "venue" ? (
        <View style={styles.venues}>
          <Text style={type.name}>Seu estabelecimento</Text>
          {myVenues.map((venue) => (
            <Pressable
              key={`${venue.status}-${venue.id}`}
              onPress={() => router.push({ pathname: "/venue/[id]", params: { id: venue.id } })}
              accessibilityRole="button"
              accessibilityLabel={`Abrir ${venue.name}`}
              style={({ pressed }) => [styles.venueRow, pressed && styles.pressed]}
            >
              <View style={styles.titleTexts}>
                <Text style={type.body}>{venue.name}</Text>
                <Text style={type.meta}>{venue.status === "manager" ? "Mudar foto e horário" : "Pedido em análise"}</Text>
              </View>
              <Icon name="forward" size={16} color={colors.faint} />
            </Pressable>
          ))}
          {myVenues.length === 0 ? (
            <>
              <Text style={styles.venuesHint}>Diga qual é o seu local para administrar a foto e o horário.</Text>
              <PrimaryButton label="Encontrar meu local" onPress={() => router.push("/estabelecimento")} />
            </>
          ) : null}
        </View>
      ) : null}

      {/* Estabelecimento não posta como pessoa, então não tem pontos nem títulos. */}
      {profile.accountType === "person" ? (
        <>
          <View style={styles.stats}>
            <StatBox label="Pontos" value={String(profile.points)} />
            <StatBox label="Nível" value={String(levelProgress.current.level)} />
            <StatBox
              label={profile.streakWeeks === 1 ? "Semana seguida" : "Semanas seguidas"}
              value={String(profile.streakWeeks)}
            />
          </View>

          <View style={styles.level}>
            <View style={styles.levelTop}>
              <Text style={styles.levelName}>{levelProgress.current.name}</Text>
              {levelProgress.next ? (
                <Text style={type.label}>{`${profile.points} / ${levelProgress.next.minPoints}`}</Text>
              ) : null}
            </View>
            <View
              style={styles.progressTrack}
              accessibilityRole="progressbar"
              accessibilityLabel="Progresso até o próximo nível"
              accessibilityValue={{ min: 0, max: 100, now: percent }}
            >
              <View style={[styles.progressFill, { width: `${percent}%` }]} />
            </View>
            <Text style={styles.levelHint}>
              {levelProgress.next
                ? `Faltam ${levelProgress.pointsToNext} pontos para ${levelProgress.next.name}`
                : "Nível máximo. Você é uma lenda da noite."}
            </Text>
          </View>

          <Text style={[type.heading, styles.sectionLabel]}>Seus títulos</Text>
          <Text style={[type.meta, styles.sectionHint]}>Toque em um para exibir no perfil</Text>
          {titleError ? <Text style={styles.titleError} accessibilityRole="alert">{titleError}</Text> : null}

          {visibleTitles.map((title) => {
            const isUnlocked = profile.unlockedTitleIds.includes(title.id);
            const isSelected = title.id === selectedTitleId;
            return (
              <Pressable
                key={title.id}
                disabled={!isUnlocked}
                onPress={() => handleSelectTitle(title.id)}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected, disabled: !isUnlocked }}
                style={({ pressed }) => [styles.titleRow, pressed && styles.pressed]}
              >
                <Icon
                  name={isUnlocked ? "check" : "lock"}
                  size={20}
                  color={isSelected ? colors.accent : isUnlocked ? colors.text : colors.faint}
                />
                <View style={styles.titleTexts}>
                  <Text style={[styles.titleName, !isUnlocked && styles.locked]}>{title.name}</Text>
                  <Text style={[styles.titleDescription, !isUnlocked && styles.locked]}>{title.description}</Text>
                </View>
                {isSelected ? <Text style={styles.showing}>Exibindo</Text> : null}
              </Pressable>
            );
          })}

          {hiddenSecrets > 0 ? (
            <View style={styles.titleRow}>
              <Icon name="secret" size={20} color={colors.faint} />
              <View style={styles.titleTexts}>
                <Text style={[styles.titleName, styles.locked]}>
                  {hiddenSecrets === 1 ? "1 título secreto" : `${hiddenSecrets} títulos secretos`}
                </Text>
                <Text style={[styles.titleDescription, styles.locked]}>Continue explorando a noite para descobrir.</Text>
              </View>
            </View>
          ) : null}
        </>
      ) : null}

      <View style={styles.signOut}>
        <PrimaryButton label="Sair da conta" variant="secondary" onPress={handleSignOut} loading={isSigningOut} />
      </View>
    </ScrollView>
  );
}

// Componente pequeno, usado só aqui → pode morar no mesmo arquivo.
function StatBox({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.statBox}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={type.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, backgroundColor: colors.background },
  content: { paddingHorizontal: 20, paddingBottom: 40 },
  header: { alignItems: "center", gap: 12 },
  avatar: { width: 84, height: 84, borderRadius: 42, alignItems: "center", justifyContent: "center", backgroundColor: colors.surfaceHigh },
  avatarText: { fontSize: 34, fontWeight: "600", color: colors.text },
  username: { ...type.title, fontSize: 24 },
  stamp: {
    marginTop: 8,
    alignSelf: "center",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
  },
  stampText: { fontSize: 14, fontWeight: "500", color: colors.accent },
  noTitle: { marginTop: 8, fontSize: 14, color: colors.muted, textAlign: "center" },
  venues: { marginTop: 24, padding: 16, borderRadius: radius.medium, backgroundColor: colors.surface },
  venueRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingTop: 12 },
  venuesHint: { marginTop: 4, marginBottom: 14, fontSize: 14, lineHeight: 20, color: colors.muted },
  stats: { marginTop: 24, flexDirection: "row" },
  statBox: { flex: 1, alignItems: "center", gap: 2 },
  statValue: { fontSize: 22, fontWeight: "700", color: colors.text },
  level: { marginTop: 24, padding: 16, borderRadius: radius.medium, backgroundColor: colors.surface },
  levelTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  levelName: { ...type.name, flexShrink: 1 },
  progressTrack: { marginTop: 12, height: 6, borderRadius: 3, overflow: "hidden", backgroundColor: colors.lineStrong },
  progressFill: { height: 6, borderRadius: 3, backgroundColor: colors.accent },
  levelHint: { marginTop: 10, fontSize: 14, color: colors.muted },
  sectionLabel: { marginTop: 32 },
  sectionHint: { marginTop: 2, marginBottom: 8 },
  titleError: { marginVertical: 6, fontSize: 14, color: colors.danger },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 12 },
  pressed: { opacity: 0.6 },
  titleTexts: { flex: 1, gap: 2 },
  titleName: { ...type.name },
  titleDescription: { fontSize: 14, color: colors.muted },
  locked: { color: colors.faint },
  showing: { fontSize: 13, fontWeight: "500", color: colors.accent },
  signOut: { marginTop: 32 },
  signOutAlone: { alignSelf: "stretch", marginTop: 8 },
});
