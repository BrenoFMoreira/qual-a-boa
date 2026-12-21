import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EmptyState } from "@/components/EmptyState";
import { HeatBar } from "@/components/HeatBar";
import { Icon } from "@/components/Icon";
import { OpeningStatusText } from "@/components/OpeningStatusText";
import { PrimaryButton } from "@/components/PrimaryButton";
import { PostItem } from "@/components/PostItem";
import { StoryStrip } from "@/components/StoryStrip";
import { VenueAvatar } from "@/components/VenueAvatar";
import { CATEGORY_LABELS, VIBE_LABELS } from "@/constants/labels";
import { POST_DURATION_HOURS } from "@/constants/rules";
import { colors, radius, type } from "@/constants/theme";
import { formatActivity } from "@/lib/format";
import { DIRECTIONS_APP_LABELS, type DirectionsApp, getDirectionsUrl } from "@/lib/directions";
import { getBhWeekday, getOpeningStatus, getWeeklyHours } from "@/lib/hours";
import { averageVibe, getActivePosts, toVibeLevel } from "@/lib/posts";
import { isVenueActive } from "@/lib/venue-status";
import { fetchActivePosts } from "@/services/posts";
import { fetchStories } from "@/services/stories";
import { isVenueAccount, managesVenue, pickVenuePhoto, removeVenuePhoto, saveVenuePhoto, type AdminResult } from "@/services/venue-admin";
import { fetchVenueById } from "@/services/venues";
import type { Post, Story, Venue } from "@/types/models";

// Os 3 "momentos" possíveis da tela. O TypeScript garante que, em "ready",
// venue e posts existem (sem precisar checar null em todo lugar).
type ScreenState =
  | { status: "loading" }
  | { status: "not-found" }
  | { status: "error" }
  | { status: "ready"; venue: Venue; activePosts: Post[]; stories: Story[]; loadedAt: Date; isManager: boolean; canPost: boolean };

export default function VenueScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [state, setState] = useState<ScreenState>({ status: "loading" });

  const [isSavingPhoto, setIsSavingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [venue, posts, isManager, isVenue, stories] = await Promise.all([
        fetchVenueById(id),
        fetchActivePosts(id),
        managesVenue(id).catch(() => false), // se falhar, a página abre do mesmo jeito
        isVenueAccount().catch(() => false),
        fetchStories(id).catch(() => []),
      ]);
      if (venue === null) {
        setState({ status: "not-found" });
        return;
      }
      const loadedAt = new Date();
      setState({ status: "ready", venue, activePosts: getActivePosts(posts, loadedAt), stories, loadedAt, isManager, canPost: !isVenue });
    } catch {
      setState({ status: "error" });
    }
  }, [id]);

  // Recarrega ao abrir e ao voltar da tela de postar.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  // Só quem administra o local vê os botões que chamam isto (e o servidor confere).
  async function updatePhoto(action: () => Promise<AdminResult | null>) {
    setPhotoError(null);
    setIsSavingPhoto(true);
    try {
      const result = await action();
      if (result === null) return; // desistiu de escolher
      if (result.ok) await load();
      else setPhotoError(result.error);
    } catch {
      setPhotoError("Não deu para usar essa foto. Tente outra.");
    } finally {
      setIsSavingPhoto(false);
    }
  }

  function changePhoto() {
    updatePhoto(async () => {
      const photo = await pickVenuePhoto();
      return photo === null ? null : saveVenuePhoto(id, photo);
    });
  }

  // "Como chegar": escolhe o app de mapa e abre a rota até o local.
  function openDirections(venue: Venue) {
    const open = (app: DirectionsApp) => Linking.openURL(getDirectionsUrl(app, venue));
    if (Platform.OS === "web") {
      open("google"); // no navegador não há menu de opções
      return;
    }
    const apps: DirectionsApp[] = Platform.OS === "ios" ? ["waze", "apple", "google"] : ["waze", "google"];
    Alert.alert("Como chegar", `Abrir a rota até ${venue.name} no:`, [
      ...apps.map((app) => ({ text: DIRECTIONS_APP_LABELS[app], onPress: () => open(app) })),
      { text: "Cancelar", style: "cancel" as const },
    ]);
  }

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  }

  if (state.status === "loading") {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.text} />
      </View>
    );
  }

  if (state.status === "error" || state.status === "not-found") {
    const isError = state.status === "error";
    return (
      <View style={styles.center}>
        <EmptyState
          icon={isError ? "offline" : "pin"}
          title={isError ? "Não deu para carregar" : "Local não encontrado"}
          message={isError ? "Confira sua internet e tente de novo." : "Esse local não existe ou saiu do ar."}
          actionLabel="Voltar"
          onAction={goBack}
        />
      </View>
    );
  }

  const { venue, activePosts, stories, loadedAt, isManager, canPost } = state;
  const isActive = isVenueActive(venue.activeUntil, loadedAt);
  const hasHouseStory = stories.some((story) => story.kind === "house");
  const vibe = averageVibe(activePosts);
  const level = vibe === null ? 0 : toVibeLevel(vibe);
  const opening = getOpeningStatus(venue.hours, loadedAt);
  const isClosed = opening?.state === "closed";
  const today = getBhWeekday(loadedAt);
  const weekdays = [1, 2, 3, 4, 5, 6, 0];

  return (
    <View style={styles.flex}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 110 }}>
        <View style={[styles.hero, { paddingTop: insets.top + 4 }]}>
          <Pressable onPress={goBack} accessibilityRole="button" accessibilityLabel="Voltar" hitSlop={10} style={styles.back}>
            <Icon name="back" size={24} />
          </Pressable>
          <View style={styles.identity}>
            <VenueAvatar venue={venue} level={level} size={64} hasStory={hasHouseStory} />
            <View style={styles.identityText}>
              <Text style={type.title}>{venue.name}</Text>
              <Text style={type.meta}>{`${CATEGORY_LABELS[venue.category]} · ${venue.neighborhood}`}</Text>
            </View>
          </View>
          <Text style={styles.address}>{venue.address}</Text>
          {opening && opening.state !== "closing-soon" ? (
            <OpeningStatusText hours={venue.hours} now={loadedAt} style={styles.opening} />
          ) : null}
        </View>

        {isManager ? (
          <View style={styles.manager}>
            <Text style={type.name}>Você administra este local</Text>
            <Text style={type.meta}>
              {isActive
                ? "O story aparece aqui e destaca seu local no mapa por 24 horas."
                : "Seu local ainda não aparece no mapa. Ele entra quando a mensalidade estiver em dia."}
            </Text>
            <View style={styles.managerMain}>
              {isActive ? (
                <PrimaryButton
                  label="Postar story"
                  icon="plus"
                  onPress={() => router.push({ pathname: "/estabelecimento/story/[venueId]", params: { venueId: venue.id } })}
                />
              ) : (
                <PrimaryButton
                  label="Ver mensalidade"
                  onPress={() => router.push({ pathname: "/estabelecimento/mensalidade/[venueId]", params: { venueId: venue.id } })}
                />
              )}
            </View>
            {photoError ? <Text style={styles.photoError} accessibilityRole="alert">{photoError}</Text> : null}
            <View style={styles.managerActions}>
              <View style={styles.action}>
                <PrimaryButton
                  label={venue.photoUrl ? "Trocar foto" : "Escolher foto"}
                  icon="camera"
                  variant="secondary"
                  loading={isSavingPhoto}
                  onPress={changePhoto}
                />
              </View>
              {venue.photoUrl ? (
                <View style={styles.action}>
                  <PrimaryButton label="Remover" variant="secondary" disabled={isSavingPhoto} onPress={() => updatePhoto(() => removeVenuePhoto(id))} />
                </View>
              ) : null}
            </View>
            <View style={styles.managerHours}>
              <PrimaryButton
                label="Mudar horário"
                icon="clock"
                variant="secondary"
                onPress={() => router.push({ pathname: "/estabelecimento/horario/[venueId]", params: { venueId: venue.id } })}
              />
            </View>
          </View>
        ) : null}

        {opening?.state === "closing-soon" ? (
          <View style={styles.closing} accessibilityRole="alert">
            <Icon name="clock" size={20} color={colors.text} />
            <View style={styles.flexShrink}>
              <Text style={styles.closingTitle}>{opening.message}</Text>
              <Text style={styles.closingText}>Ainda dá tempo, mas corre.</Text>
            </View>
          </View>
        ) : null}

        {stories.length > 0 ? (
          <View style={styles.stories}>
            <StoryStrip
              stories={stories}
              now={loadedAt}
              onOpen={(start) => router.push({ pathname: "/story/[venueId]", params: { venueId: venue.id, start } })}
            />
          </View>
        ) : null}

        <View style={styles.section}>
          <View style={styles.vibeRow}>
            <View style={styles.flexShrink}>
              <Text style={type.name}>
                {level === 0 ? "Parado" : VIBE_LABELS[level]}
              </Text>
              {level > 0 ? <Text style={type.meta}>{formatActivity(activePosts.length)}</Text> : null}
            </View>
            <HeatBar level={level} />
          </View>

          <View style={styles.actions}>
            <View style={styles.action}>
              <PrimaryButton label="Como chegar" icon="directions" variant="secondary" onPress={() => openDirections(venue)} />
            </View>
            {venue.instagram ? (
              <View style={styles.action}>
                <PrimaryButton
                  label="Instagram"
                  icon="camera"
                  variant="secondary"
                  onPress={() => Linking.openURL(`https://www.instagram.com/${venue.instagram}/`)}
                />
              </View>
            ) : null}
          </View>

          {venue.hours && venue.hours.length > 0 ? (
            <>
              <Text style={[type.heading, styles.sectionLabel]}>Horário</Text>
              {getWeeklyHours(venue.hours).map((day, index) => {
                const isToday = weekdays[index] === today;
                return (
                  <View key={day.label} style={styles.hoursRow}>
                    <Text style={[styles.hoursDay, isToday && styles.today]}>{isToday ? `${day.label} · hoje` : day.label}</Text>
                    <Text style={[styles.hoursText, day.text === "Fechado" && styles.hoursClosed, isToday && styles.today]}>
                      {day.text}
                    </Text>
                  </View>
                );
              })}
            </>
          ) : null}

          <Text style={[type.heading, styles.sectionLabel]}>O que estão dizendo</Text>
          {activePosts.length === 0 ? (
            <Text style={styles.empty}>{`Ninguém postou aqui nas últimas ${POST_DURATION_HOURS} horas.`}</Text>
          ) : (
            activePosts.map((post) => <PostItem key={post.id} post={post} now={loadedAt} />)
          )}
        </View>
      </ScrollView>

      {canPost ? (
        <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
          <PrimaryButton
            label={isClosed ? "Posts só com o local aberto" : "Tá rolando? Posta aí"}
            disabled={isClosed}
            onPress={() => router.push({ pathname: "/postar/[venueId]", params: { venueId: venue.id } })}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  flexShrink: { flexShrink: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background },
  hero: { paddingHorizontal: 20, paddingBottom: 16 },
  back: { width: 44, height: 44, marginLeft: -12, justifyContent: "center", alignItems: "center" },
  identity: { marginTop: 4, flexDirection: "row", alignItems: "center", gap: 16 },
  identityText: { flex: 1, gap: 2 },
  address: { marginTop: 14, fontSize: 15, color: colors.soft },
  opening: { marginTop: 4, fontSize: 15 },
  closing: {
    marginHorizontal: 20,
    marginBottom: 12,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: radius.medium,
    backgroundColor: colors.surface,
  },
  closingTitle: { fontSize: 15, fontWeight: "600", color: colors.text },
  closingText: { marginTop: 2, fontSize: 14, color: colors.muted },
  manager: { marginHorizontal: 20, marginBottom: 10, padding: 16, gap: 4, borderRadius: radius.medium, backgroundColor: colors.surface },
  managerActions: { marginTop: 10, flexDirection: "row", gap: 10 },
  managerMain: { marginTop: 10 },
  stories: { marginTop: 4, marginBottom: 16 },
  managerHours: { marginTop: 6 },
  photoError: { marginTop: 6, fontSize: 14, color: colors.danger },
  section: { paddingHorizontal: 20 },
  vibeRow: {
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: radius.medium,
    backgroundColor: colors.surface,
  },
  actions: { marginTop: 10, flexDirection: "row", gap: 10 },
  action: { flex: 1 },
  sectionLabel: { marginTop: 28, marginBottom: 8 },
  hoursRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 6 },
  hoursDay: { fontSize: 15, color: colors.muted },
  hoursText: { fontSize: 15, color: colors.soft },
  hoursClosed: { color: colors.muted },
  today: { fontWeight: "600", color: colors.text },
  empty: { paddingVertical: 8, fontSize: 15, color: colors.muted },
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 20,
    paddingTop: 12,
    backgroundColor: colors.background,
  },
});
