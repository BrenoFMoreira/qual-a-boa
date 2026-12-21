import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EmptyState } from "@/components/EmptyState";
import { Icon } from "@/components/Icon";
import { PrimaryButton } from "@/components/PrimaryButton";
import { colors, fonts, heat, type } from "@/constants/theme";
import { signOut } from "@/services/auth";
import { getLevelProgress } from "@/lib/levels";
import { fetchLevels, fetchMyProfile, fetchTitles, selectTitle } from "@/services/profile";
import type { LevelInfo, Profile, Title } from "@/types/models";

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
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
      const [loadedProfile, loadedTitles, loadedLevels] = await Promise.all([
        fetchMyProfile(),
        fetchTitles(),
        fetchLevels(),
      ]);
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
          <PrimaryButton label="Sair da conta" variant="outline" onPress={handleSignOut} loading={isSigningOut} />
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
        <Text style={styles.username} numberOfLines={1}>{`@${profile.username}`.toUpperCase()}</Text>
      </View>
      {selectedTitle ? (
        <View style={styles.stamp}>
          <Text style={styles.stampText}>{selectedTitle.name.toUpperCase()}</Text>
        </View>
      ) : (
        <Text style={styles.noTitle}>Sem título escolhido</Text>
      )}

      <View style={styles.stats}>
        <StatBox label="PONTOS" value={String(profile.points)} />
        <StatBox label="NÍVEL" value={String(levelProgress.current.level).padStart(2, "0")} divider />
        <StatBox
          label={profile.streakWeeks === 1 ? "SEMANA SEGUIDA" : "SEMANAS SEGUIDAS"}
          value={String(profile.streakWeeks)}
          color={profile.streakWeeks > 0 ? heat[2] : colors.text}
          divider
        />
      </View>

      <View style={styles.level}>
        <View style={styles.levelTop}>
          <Text style={styles.levelName}>{levelProgress.current.name.toUpperCase()}</Text>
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

      <Text style={[type.label, styles.sectionLabel]}>SEUS TÍTULOS · TOQUE PARA EXIBIR</Text>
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
              color={isSelected ? heat[3] : isUnlocked ? colors.text : colors.faint}
            />
            <View style={styles.titleTexts}>
              <Text style={[styles.titleName, !isUnlocked && styles.locked]}>{title.name.toUpperCase()}</Text>
              <Text style={[styles.titleDescription, !isUnlocked && styles.locked]}>{title.description}</Text>
            </View>
            {isSelected ? <Text style={styles.showing}>EXIBINDO</Text> : null}
          </Pressable>
        );
      })}

      {hiddenSecrets > 0 ? (
        <View style={styles.titleRow}>
          <Icon name="secret" size={20} color={colors.faint} />
          <View style={styles.titleTexts}>
            <Text style={[styles.titleName, styles.locked]}>
              {hiddenSecrets === 1 ? "1 TÍTULO SECRETO" : `${hiddenSecrets} TÍTULOS SECRETOS`}
            </Text>
            <Text style={[styles.titleDescription, styles.locked]}>Continue explorando a noite para descobrir.</Text>
          </View>
        </View>
      ) : null}

      <View style={styles.signOut}>
        <PrimaryButton label="Sair da conta" variant="outline" onPress={handleSignOut} loading={isSigningOut} />
      </View>
    </ScrollView>
  );
}

// Componente pequeno, usado só aqui → pode morar no mesmo arquivo.
function StatBox({ label, value, color = colors.text, divider = false }: { label: string; value: string; color?: string; divider?: boolean }) {
  return (
    <View style={[styles.statBox, divider && styles.statDivider]}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={[type.label, styles.statLabel]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, backgroundColor: colors.background },
  content: { paddingHorizontal: 20, paddingBottom: 40 },
  header: { flexDirection: "row", alignItems: "center", gap: 14 },
  avatar: { width: 56, height: 56, alignItems: "center", justifyContent: "center", backgroundColor: colors.text },
  avatarText: { fontFamily: fonts.display, fontSize: 30, color: colors.background },
  username: { flexShrink: 1, fontFamily: fonts.display, fontSize: 36, lineHeight: 42, color: colors.text },
  stamp: {
    marginTop: 14,
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 2,
    borderColor: heat[3],
    transform: [{ rotate: "-2deg" }],
  },
  stampText: { fontFamily: fonts.display, fontSize: 18, letterSpacing: 1, color: heat[3] },
  noTitle: { marginTop: 12, fontFamily: fonts.body, fontSize: 14, color: colors.muted },
  stats: { marginTop: 20, flexDirection: "row", borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.line },
  statBox: { flex: 1, paddingVertical: 12 },
  statDivider: { paddingLeft: 14, borderLeftWidth: 1, borderLeftColor: colors.line },
  statValue: { fontFamily: fonts.display, fontSize: 44, lineHeight: 50 },
  statLabel: { marginTop: 2, fontSize: 11 },
  level: { marginTop: 18 },
  levelTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
  levelName: { flexShrink: 1, fontFamily: fonts.display, fontSize: 26, lineHeight: 30, color: colors.text },
  progressTrack: { marginTop: 10, height: 12, backgroundColor: "#1F1D1A" },
  progressFill: { height: 12, backgroundColor: heat[2] },
  levelHint: { marginTop: 8, fontFamily: fonts.body, fontSize: 13, color: colors.soft },
  sectionLabel: { marginTop: 28, marginBottom: 4 },
  titleError: { marginVertical: 6, fontFamily: fonts.medium, fontSize: 14, color: colors.danger },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  pressed: { backgroundColor: colors.surface },
  titleTexts: { flex: 1 },
  titleName: { fontFamily: fonts.display, fontSize: 20, lineHeight: 24, color: colors.text },
  titleDescription: { fontFamily: fonts.body, fontSize: 13, color: colors.muted },
  locked: { color: colors.faint },
  showing: { fontFamily: fonts.label, fontSize: 11, letterSpacing: 1, color: heat[3] },
  signOut: { marginTop: 32 },
  signOutAlone: { alignSelf: "stretch", marginTop: 8 },
});
