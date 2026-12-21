import { StyleSheet, Text, View } from "react-native";

import { HeatBar } from "@/components/HeatBar";
import { VIBE_LABELS } from "@/constants/labels";
import { colors, type } from "@/constants/theme";
import { formatTimeAgo, formatTimeLeft } from "@/lib/format";
import type { Post } from "@/types/models";

type PostItemProps = {
  post: Post;
  now: Date; // "agora" vem de fora → o componente continua puro
};

/** Um post: quem, quando, como está, o comentário e quanto falta para sumir. */
export function PostItem({ post, now }: PostItemProps) {
  return (
    <View style={styles.container}>
      <View style={styles.avatar}>
        <Text style={styles.initial}>{post.username.charAt(0).toUpperCase()}</Text>
      </View>
      <View style={styles.body}>
        <View style={styles.row}>
          <Text style={styles.username} numberOfLines={1}>{post.username}</Text>
          <Text style={type.label}>{formatTimeAgo(post.createdAt, now)}</Text>
        </View>
        <View style={styles.row}>
          <HeatBar level={post.vibe} />
          <Text style={styles.vibe}>{VIBE_LABELS[post.vibe]}</Text>
        </View>
        {post.comment !== null && <Text style={styles.comment}>{post.comment}</Text>}
        <Text style={styles.left}>{formatTimeLeft(post.expiresAt, now)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: "row", gap: 12, paddingVertical: 12 },
  avatar: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center", backgroundColor: colors.surfaceHigh },
  initial: { fontSize: 16, fontWeight: "600", color: colors.soft },
  body: { flex: 1, gap: 4 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  username: { flexShrink: 1, fontSize: 15, fontWeight: "600", color: colors.text },
  vibe: { fontSize: 14, color: colors.soft },
  comment: { fontSize: 15, lineHeight: 21, color: colors.text },
  left: { fontSize: 13, color: colors.muted },
});
