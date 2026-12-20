import type { Session } from "@supabase/supabase-js";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { supabase } from "@/lib/supabase";

// CONTEXTO = um "quadro de avisos" que qualquer tela pode ler.
// Aqui fica a sessão (quem está logado) e se ela ainda está carregando.
type AuthState = { session: Session | null; isLoading: boolean };

const AuthContext = createContext<AuthState>({ session: null, isLoading: true });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ session: null, isLoading: true });

  useEffect(() => {
    // 1) Lê a sessão salva no aparelho (login de antes).
    supabase.auth.getSession().then(({ data }) => setState({ session: data.session, isLoading: false }));
    // 2) Fica ouvindo: entrou, saiu, renovou token...
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setState({ session, isLoading: false });
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export function useSession(): AuthState {
  return useContext(AuthContext);
}
