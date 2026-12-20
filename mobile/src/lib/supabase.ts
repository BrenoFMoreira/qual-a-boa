import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import { AppState, Platform } from "react-native";

// Cliente único do Supabase. URL e chave PÚBLICA vêm do .env
// (prefixo EXPO_PUBLIC_ = o Expo embute no app; nunca pôr chave secreta aqui).
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!url || !key) {
  throw new Error("Faltam EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY no mobile/.env");
}

// Na versão web, o Expo também gera as páginas no servidor (sem `window`):
// lá não há onde guardar sessão.
const isServer = Platform.OS === "web" && typeof window === "undefined";

export const supabase = createClient(url, key, {
  auth: {
    storage: isServer ? undefined : AsyncStorage, // sessão fica salva no aparelho
    persistSession: !isServer,
    autoRefreshToken: !isServer,
    detectSessionInUrl: false,
  },
});

// Renova o login automaticamente só com o app aberto (recomendação do Supabase).
if (!isServer) {
  AppState.addEventListener("change", (state) => {
    if (state === "active") supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
