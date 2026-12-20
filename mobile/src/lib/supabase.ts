import { createClient } from "@supabase/supabase-js";

// Cliente único do Supabase. URL e chave PÚBLICA vêm do .env
// (prefixo EXPO_PUBLIC_ = o Expo embute no app; nunca pôr chave secreta aqui).
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!url || !key) {
  throw new Error("Faltam EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY no mobile/.env");
}

export const supabase = createClient(url, key, {
  auth: { persistSession: false }, // login entra na Etapa 5
});
