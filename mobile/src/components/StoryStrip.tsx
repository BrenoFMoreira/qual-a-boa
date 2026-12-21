import { Image } from "expo-image";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { colors, radius } from "@/constants/theme";
import { formatTimeAgo } from "@/lib/format";
import type { Story } from "@/types/models";

type StoryStripProps = { stories: Story[]; now: Date; onOpen: (storyId: string) => void };

/** Faixa de fotos da página do local. Story da casa sempre leva o aviso "Publicidade". */
export function StoryStrip({ stories, now, onOpen }: StoryStripProps) {
  if (stories.length === 0) return null;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.content}>
      {stories.map((story) => {
        const who = story.kind === "house" ? "Publicidade" : (story.author ?? "alguém");
        const when = formatTimeAgo(story.createdAt, now);
        return (
          <Pressable
            key={story.id}
            onPress={() => onOpen(story.id)}
            accessibilityRole="button"
            accessibilityLabel={story.kind === "house" ? `Ver story do local, publicidade, ${when}` : `Ver story de ${who}, ${when}`}
            style={({ pressed }) => pressed && styles.pressed}
          >
            <Image source={{ uri: story.photoUrl }} style={styles.photo} contentFit="cover" />
            <View style={styles.texts}>
              <Text style={styles.who} numberOfLines={1}>{who}</Text>
              <Text style={styles.when}>{when}</Text>
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { gap: 10, paddingHorizontal: 20 },
  photo: { width: 104, height: 140, borderRadius: radius.medium, backgroundColor: colors.surface },
  texts: { width: 104, marginTop: 6 },
  who: { fontSize: 13, fontWeight: "600", color: colors.text },
  when: { fontSize: 13, color: colors.muted },
  pressed: { opacity: 0.6 },
});
