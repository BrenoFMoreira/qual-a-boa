import { StyleSheet, Text, View } from "react-native";

import { HeatBar } from "@/components/HeatBar";
import { VIBE_LABELS } from "@/constants/labels";
import { colors, fonts, heat, type } from "@/constants/theme";
import { formatTimeAgo, formatTimeLeft, getLifeLeft } from "@/lib/format";
import type { Post } from "@/types/models";

type PostItemProps = {
  post: Post;
  now: Date; // "agora" vem de fora → o componente continua puro
};

/** Um post: quem, quando, o calor, o comentário e quanto falta para sumir. */
export function PostItem({ post, now }: PostItemProps) {
  const lifeLeft = getLifeLeft(post.createdAt, post.expiresAt, now);
  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <Text style={styles.username}>@{post.username}</Text>
        <Text style={styles.time}>{formatTimeAgo(post.createdAt, now)}</Text>
      </View>
      <View style={styles.vibeRow}>
        <HeatBar level={post.vibe} width={16} height={5} />
        <Text style={[styles.vibe, { color: heat[post.vibe] }]}>{VIBE_LABELS[post.vibe].toUpperCase()}</Text>
      </View>
      {post.comment !== null && <Text style={styles.comment}>{post.comment}</Text>}
      <View style={styles.lifeRow}>
        <View style={styles.lifeTrack}>
          <View style={[styles.lifeFill, { width: `${Math.round(lifeLeft * 100)}%` }]} />
        </View>
        <Text style={styles.lifeText}>{formatTimeLeft(post.expiresAt, now).toUpperCase()}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.line },
  topRow: { flexDirection: "row", justifyContent: "space-between" },
  username: { fontFamily: fonts.label, fontSize: 13, color: colors.text },
  time: { fontFamily: fonts.body, fontSize: 13, color: colors.muted },
  vibeRow: { marginTop: 8, flexDirection: "row", alignItems: "center", gap: 8 },
  vibe: { fontFamily: fonts.label, fontSize: 11, letterSpacing: 1 },
  comment: { marginTop: 6, fontFamily: fonts.body, fontSize: 15, lineHeight: 21, color: colors.text },
  lifeRow: { marginTop: 10, flexDirection: "row", alignItems: "center", gap: 8 },
  lifeTrack: { flex: 1, height: 3, backgroundColor: colors.line },
  lifeFill: { height: 3, backgroundColor: colors.muted },
  lifeText: { ...type.label, fontSize: 11, letterSpacing: 1 },
});
