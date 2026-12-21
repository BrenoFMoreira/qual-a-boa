import { useRouter } from "expo-router";
import { Tabs } from "expo-router/js-tabs";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Icon, type IconName } from "@/components/Icon";
import { colors, fonts, heat } from "@/constants/theme";

function tabIcon(name: IconName) {
  return ({ color }: { color: unknown }) => <Icon name={name} size={24} color={String(color)} />;
}

// Abas: MAPA · POSTAR · PERFIL. O centro é o lugar nobre da barra (como o "+"
// do Instagram): postar é o que alimenta o app. "index" → index.tsx (mapa),
// "novo-post" → botão que abre a tela de postar, "perfil" → perfil.tsx.
export default function TabsLayout() {
  const router = useRouter();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: colors.background, borderTopColor: colors.line, height: 84 },
        tabBarActiveTintColor: colors.text,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontFamily: fonts.label, fontSize: 11, letterSpacing: 1.2 },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "MAPA", tabBarIcon: tabIcon("map") }} />
      <Tabs.Screen
        name="novo-post"
        options={{
          title: "POSTAR",
          tabBarButton: () => (
            <Pressable
              onPress={() => router.push("/postar")}
              accessibilityRole="button"
              accessibilityLabel="Postar: contar como está o rolê onde você está"
              style={styles.postButton}
            >
              <View style={styles.postSquare}>
                <Icon name="plus" size={28} color={colors.background} />
              </View>
              <Text style={styles.postLabel}>POSTAR</Text>
            </Pressable>
          ),
        }}
      />
      <Tabs.Screen name="perfil" options={{ title: "PERFIL", tabBarIcon: tabIcon("person") }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  postButton: { flex: 1, alignItems: "center", marginTop: -26 },
  postSquare: {
    width: 60,
    height: 60,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: heat[3],
    borderWidth: 4,
    borderColor: colors.background,
  },
  postLabel: { marginTop: 2, fontFamily: fonts.label, fontSize: 11, letterSpacing: 1.2, color: colors.text },
});
