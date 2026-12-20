import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { EmptyState } from "@/components/EmptyState";
import { PrimaryButton } from "@/components/PrimaryButton";
import { colors } from "@/constants/theme";
import { signOut } from "@/services/auth";
import { fetchMyProfile, fetchTitles } from "@/services/profile";
import type { Profile, Title } from "@/types/models";

export default function ProfileScreen() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [titles, setTitles] = useState<Title[]>([]);
  // Título escolhido: só na memória por enquanto (salvar no banco = Etapa 9).
  const [selectedTitleId, setSelectedTitleId] = useState<string | null>(null);
  const [hasError, setHasError] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function load() {
    try {
      const [loadedProfile, loadedTitles] = await Promise.all([fetchMyProfile(), fetchTitles()]);
      setProfile(loadedProfile);
      setTitles(loadedTitles);
      setSelectedTitleId(loadedProfile.selectedTitleId);
      setHasError(false);
    } catch {
      setHasError(true);
    }
  }

  useEffect(() => {
    load();
  }, []);

  // Sair: a sessão some e o layout raiz leva para o login sozinho.
  async function handleSignOut() {
    setIsSigningOut(true);
    await signOut();
  }

  if (hasError) {
    return (
      <View style={styles.center}>
        <EmptyState emoji="📡" title="Não deu para carregar o perfil" message="Confira sua internet." actionLabel="Tentar de novo" onAction={load} />
        <PrimaryButton label="Sair da conta" variant="outline" onPress={handleSignOut} loading={isSigningOut} />
      </View>
    );
  }

  if (profile === null) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  const selectedTitle = titles.find((title) => title.id === selectedTitleId);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.avatar}>🦉</Text>
        <Text style={styles.username}>@{profile.username}</Text>
        <Text style={styles.selectedTitle}>
          {selectedTitle ? `👑 ${selectedTitle.name}` : "Sem título escolhido"}
        </Text>
      </View>

      <View style={styles.statsRow}>
        <StatBox label="Pontos" value={String(profile.points)} />
        <StatBox label="Nível" value={String(profile.level)} />
        <StatBox label="Streak" value={`${profile.streakWeeks} sem. 🔥`} />
      </View>

      <Text style={styles.sectionTitle}>Seus títulos</Text>
      <Text style={styles.sectionHint}>Toque num título desbloqueado para exibi-lo no perfil.</Text>

      {titles.map((title) => {
        const isUnlocked = profile.unlockedTitleIds.includes(title.id);
        const isSelected = title.id === selectedTitleId;
        const isHiddenSecret = title.secret && !isUnlocked;

        let status = "🔒 Bloqueado";
        if (isSelected) status = "✅ Exibindo";
        else if (isUnlocked) status = "Desbloqueado";

        return (
          <Pressable
            key={title.id}
            disabled={!isUnlocked}
            onPress={() => setSelectedTitleId(title.id)}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected, disabled: !isUnlocked }}
            style={[styles.titleRow, isSelected && styles.titleRowSelected, !isUnlocked && styles.titleRowLocked]}
          >
            <Text style={styles.titleName}>{isHiddenSecret ? "??? (título secreto)" : title.name}</Text>
            <Text style={styles.titleDescription}>
              {isHiddenSecret ? "Continue explorando a noite para descobrir." : title.description}
            </Text>
            <Text style={styles.titleStatus}>{status}</Text>
          </Pressable>
        );
      })}

      <View style={styles.signOut}>
        <PrimaryButton label="Sair da conta" variant="outline" onPress={handleSignOut} loading={isSigningOut} />
      </View>
    </ScrollView>
  );
}

// Componente pequeno, usado só aqui → pode morar no mesmo arquivo.
function StatBox({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.statBox}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  signOut: { marginTop: 24 },
  content: { padding: 16, paddingBottom: 32 },
  header: { alignItems: "center", marginBottom: 20 },
  avatar: { fontSize: 56 },
  username: { marginTop: 8, fontSize: 22, fontWeight: "bold", color: colors.text },
  selectedTitle: { marginTop: 4, fontSize: 15, color: colors.accent },
  statsRow: { flexDirection: "row", gap: 10 },
  statBox: {
    flex: 1,
    alignItems: "center",
    padding: 14,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statValue: { fontSize: 20, fontWeight: "bold", color: colors.text },
  statLabel: { marginTop: 2, fontSize: 12, color: colors.muted },
  sectionTitle: { marginTop: 28, fontSize: 18, fontWeight: "bold", color: colors.text },
  sectionHint: { marginTop: 4, marginBottom: 12, fontSize: 13, color: colors.muted },
  titleRow: {
    padding: 14,
    marginBottom: 10,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  titleRowSelected: { borderColor: colors.accent, borderWidth: 2 },
  titleRowLocked: { opacity: 0.5 },
  titleName: { fontSize: 16, fontWeight: "bold", color: colors.text },
  titleDescription: { marginTop: 2, fontSize: 13, color: colors.muted },
  titleStatus: { marginTop: 6, fontSize: 12, color: colors.accent },
});
