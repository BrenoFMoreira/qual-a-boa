import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { colors } from "@/constants/theme";
import { AuthProvider, useSession } from "@/contexts/AuthContext";

// Layout raiz: o AuthProvider "abraça" o app todo para qualquer tela
// saber quem está logado.
export default function RootLayout() {
  return (
    <AuthProvider>
      <RootStack />
      <StatusBar style="light" />
    </AuthProvider>
  );
}

// Rotas PROTEGIDAS: com sessão, só abas e locais; sem sessão, só login/cadastro.
// Quando a sessão muda (entrou/saiu), o expo-router redireciona sozinho.
function RootStack() {
  const { session, isLoading } = useSession();

  if (isLoading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  const isLoggedIn = session !== null;

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        headerShadowVisible: false,
        headerBackTitle: "Voltar",
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Protected guard={isLoggedIn}>
        {/* As abas já têm cabeçalho próprio, então escondemos o do Stack */}
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="venue/[id]" options={{ title: "Local" }} />
        <Stack.Screen name="postar/[venueId]" options={{ presentation: "modal", title: "Tá rolando?" }} />
      </Stack.Protected>
      <Stack.Protected guard={!isLoggedIn}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="cadastro" options={{ title: "" }} />
      </Stack.Protected>
    </Stack>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background },
});
