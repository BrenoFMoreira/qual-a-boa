import { Link } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from "react-native";

import { FormField } from "@/components/FormField";
import { PrimaryButton } from "@/components/PrimaryButton";
import { colors } from "@/constants/theme";
import { validateEmail } from "@/lib/validation";
import { signIn } from "@/services/auth";

// Ao entrar, a sessão muda e o layout raiz troca sozinho para as abas.
export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit() {
    const emailError = validateEmail(email);
    if (emailError) return setError(emailError);
    if (password.length === 0) return setError("Digite sua senha.");
    setIsSubmitting(true);
    const result = await signIn(email, password);
    setIsSubmitting(false);
    if (!result.ok) setError(result.error);
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.logo}>Qual a Boa 🍻</Text>
        <Text style={styles.subtitle}>Entre para ver e contar onde a noite está rolando.</Text>

        <FormField label="E-mail" value={email} onChangeText={setEmail} keyboardType="email-address" autoComplete="email" textContentType="emailAddress" placeholder="voce@email.com" />
        <FormField label="Senha" value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" textContentType="password" placeholder="Sua senha" onSubmitEditing={handleSubmit} />

        {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}

        <PrimaryButton label="Entrar" onPress={handleSubmit} loading={isSubmitting} />

        <Link href="/cadastro" style={styles.link}>
          Ainda não tem conta? <Text style={styles.linkStrong}>Criar conta</Text>
        </Link>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { flexGrow: 1, justifyContent: "center", padding: 24 },
  logo: { fontSize: 36, fontWeight: "bold", color: colors.text, textAlign: "center" },
  subtitle: { marginTop: 8, marginBottom: 32, fontSize: 15, color: colors.accent, textAlign: "center" },
  error: { marginBottom: 14, fontSize: 14, color: colors.danger, textAlign: "center" },
  link: { marginTop: 24, fontSize: 15, color: colors.muted, textAlign: "center" },
  linkStrong: { color: colors.accent, fontWeight: "bold" },
});
