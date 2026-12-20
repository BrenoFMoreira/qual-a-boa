import { StyleSheet, Text, View } from "react-native";

import { VIBE_LABELS } from "@/constants/labels";
import { colors } from "@/constants/theme";
import { formatTimeAgo } from "@/lib/format";
import type { Post } from "@/types/models";

type PostItemProps = {
  post: Post;
  now: Date; // "agora" vem de fora → o componente continua puro
};

export function PostItem({ post, now }: PostItemProps) {
  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <Text style={styles.username}>@{post.username}</Text>
        <Text style={styles.time}>{formatTimeAgo(post.createdAt, now)}</Text>
      </View>
      <Text style={styles.vibe}>{`${"🔥".repeat(post.vibe)} ${VIBE_LABELS[post.vibe]}`}</Text>
      {post.comment !== null && <Text style={styles.comment}>{post.comment}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 14, borderRadius: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  topRow: { flexDirection: "row", justifyContent: "space-between" },
  username: { fontSize: 14, fontWeight: "bold", color: colors.text },
  time: { fontSize: 12, color: colors.muted },
  vibe: { marginTop: 6, fontSize: 14, color: colors.accent },
  comment: { marginTop: 6, fontSize: 14, color: colors.text },
});
