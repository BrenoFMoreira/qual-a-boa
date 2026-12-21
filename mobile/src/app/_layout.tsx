import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { colors } from "@/constants/theme";
import { AuthProvider, useSession } from "@/contexts/AuthContext";

// Layout raiz: o AuthProvider "abraça" o app todo para qualquer tela saber
// quem está logado. A fonte é a do próprio celular, então não há o que carregar.
export default function RootLayout() {
  return (
    <AuthProvider>
      <RootStack />
      <StatusBar style="light" />
    </AuthProvider>
  );
}

// Rotas PROTEGIDAS: com sessão, só abas, locais e postar; sem sessão, só login/cadastro.
// Quando a sessão muda (entrou/saiu), o expo-router redireciona sozinho.
function RootStack() {
  const { session, isLoading } = useSession();

  if (isLoading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colors.text} />
      </View>
    );
  }

  const isLoggedIn = session !== null;

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Protected guard={isLoggedIn}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="venue/[id]" />
        <Stack.Screen name="estabelecimento/horario/[venueId]" options={{ presentation: "modal" }} />
        <Stack.Screen name="estabelecimento/cadastro" options={{ presentation: "fullScreenModal" }} />
        <Stack.Screen name="estabelecimento/story/[venueId]" options={{ presentation: "modal" }} />
        <Stack.Screen name="estabelecimento/mensalidade/[venueId]" options={{ presentation: "modal" }} />
        <Stack.Screen name="story/[venueId]" options={{ presentation: "fullScreenModal", animation: "fade" }} />
        <Stack.Screen name="postar/index" options={{ presentation: "modal" }} />
        <Stack.Screen name="postar/[venueId]" options={{ presentation: "modal" }} />
      </Stack.Protected>
      <Stack.Protected guard={!isLoggedIn}>
        <Stack.Screen name="login" />
        <Stack.Screen name="cadastro" />
      </Stack.Protected>
    </Stack>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background },
});
