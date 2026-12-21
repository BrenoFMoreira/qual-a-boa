import { Link } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from "react-native";

import { FormField } from "@/components/FormField";
import { PrimaryButton } from "@/components/PrimaryButton";
import { colors, fonts, heat } from "@/constants/theme";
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
        <Text style={styles.logo}>{"QUAL\nA BOA"}</Text>
        <View style={styles.heatLine}>
          <View style={[styles.heatPart, { backgroundColor: heat[1] }]} />
          <View style={[styles.heatPart, { backgroundColor: heat[2] }]} />
          <View style={[styles.heatPart, { backgroundColor: heat[3] }]} />
        </View>
        <Text style={styles.subtitle}>Onde a noite de BH está rolando agora. Entre para ver e contar.</Text>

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
  flex: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, justifyContent: "center", padding: 24 },
  logo: { fontFamily: fonts.display, fontSize: 72, lineHeight: 72, color: colors.text },
  heatLine: { marginTop: 14, flexDirection: "row", height: 6, width: 120 },
  heatPart: { flex: 1 },
  subtitle: { marginTop: 16, marginBottom: 32, fontFamily: fonts.body, fontSize: 16, lineHeight: 22, color: colors.soft },
  error: { marginBottom: 14, fontFamily: fonts.medium, fontSize: 14, color: colors.danger },
  link: { marginTop: 24, fontFamily: fonts.body, fontSize: 15, color: colors.muted, textAlign: "center" },
  linkStrong: { fontFamily: fonts.label, color: colors.text },
});
