import { useRouter } from "expo-router";
import { Tabs } from "expo-router/js-tabs";
import { useEffect } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon, type IconName } from "@/components/Icon";
import { colors, radius } from "@/constants/theme";
import { needsVenueRegistration } from "@/services/venue-admin";

function tabIcon(name: IconName) {
  return ({ color }: { color: unknown }) => <Icon name={name} size={24} color={String(color)} />;
}

// Abas: Mapa · Postar · Perfil. O centro é o lugar nobre da barra: postar é o
// que alimenta o app. "index" → index.tsx (mapa), "novo-post" → botão que abre
// a tela de postar, "perfil" → perfil.tsx.
export default function TabsLayout() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  // Conta de estabelecimento sem local (acabou de ser criada): abre direto o cadastro.
  useEffect(() => {
    let isCurrent = true;
    needsVenueRegistration()
      .then((needs) => {
        if (needs && isCurrent) router.push("/estabelecimento/cadastro");
      })
      .catch(() => undefined); // sem internet: o botão do perfil leva ao mesmo lugar
    return () => {
      isCurrent = false;
    };
  }, [router]);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          height: 62 + insets.bottom,
          paddingTop: 6,
          backgroundColor: colors.background,
          borderTopWidth: 0,
          elevation: 0,
        },
        tabBarActiveTintColor: colors.text,
        tabBarInactiveTintColor: colors.faint,
        tabBarLabelStyle: { fontSize: 11, fontWeight: "500" },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Mapa", tabBarIcon: tabIcon("map") }} />
      <Tabs.Screen
        name="novo-post"
        options={{
          title: "Postar",
          tabBarButton: () => (
            <Pressable
              onPress={() => router.push("/postar")}
              accessibilityRole="button"
              accessibilityLabel="Postar: contar como está o rolê onde você está"
              style={styles.postArea}
            >
              <View style={styles.postButton}>
                <Icon name="plus" size={22} color={colors.background} />
              </View>
            </Pressable>
          ),
        }}
      />
      <Tabs.Screen name="perfil" options={{ title: "Perfil", tabBarIcon: tabIcon("person") }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  postArea: { flex: 1, alignItems: "center", justifyContent: "center" },
  postButton: {
    width: 56,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.medium,
    backgroundColor: colors.text,
  },
});
