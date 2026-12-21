import { Link } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from "react-native";

import { EmptyState } from "@/components/EmptyState";
import { FormField } from "@/components/FormField";
import { PrimaryButton } from "@/components/PrimaryButton";
import { colors, fonts, heat } from "@/constants/theme";
import { validateEmail, validatePassword, validateUsername } from "@/lib/validation";
import { isUsernameAvailable, signUp } from "@/services/auth";

type Errors = { username?: string | null; email?: string | null; password?: string | null; form?: string | null };

export default function SignUpScreen() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmationSentTo, setConfirmationSentTo] = useState<string | null>(null);

  async function handleSubmit() {
    const found: Errors = {
      username: validateUsername(username),
      email: validateEmail(email),
      password: validatePassword(password),
    };
    setErrors(found);
    if (found.username || found.email || found.password) return;

    setIsSubmitting(true);
    try {
      if (!(await isUsernameAvailable(username))) {
        setErrors({ username: "Esse nome de usuário já existe. Escolha outro." });
        return;
      }
      const result = await signUp(email, password, username);
      if (!result.ok) setErrors({ form: result.error });
      else if (result.needsEmailConfirmation) setConfirmationSentTo(email.trim());
      // Sem confirmação: a sessão já existe e o layout leva para as abas.
    } catch {
      setErrors({ form: "Sem conexão. Confira sua internet." });
    } finally {
      setIsSubmitting(false);
    }
  }

  if (confirmationSentTo !== null) {
    return (
      <View style={styles.center}>
        <EmptyState
          icon="check"
          title="Confira seu e-mail"
          message={`Mandamos um link de confirmação para ${confirmationSentTo}. Depois de confirmar, é só entrar.`}
        />
        <Link href="/login" style={styles.link}>
          <Text style={styles.linkStrong}>Ir para o login</Text>
        </Link>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>CRIAR CONTA</Text>
        <Text style={styles.subtitle}>Seu nome de usuário aparece nos posts.</Text>

        <FormField label="Nome de usuário" value={username} onChangeText={setUsername} error={errors.username} placeholder="ex.: noturno.bh" maxLength={20} autoComplete="username-new" textContentType="username" />
        <FormField label="E-mail" value={email} onChangeText={setEmail} error={errors.email} keyboardType="email-address" autoComplete="email" textContentType="emailAddress" placeholder="voce@email.com" />
        <FormField label="Senha" value={password} onChangeText={setPassword} error={errors.password} secureTextEntry autoComplete="new-password" textContentType="newPassword" placeholder="Mínimo 8 caracteres" onSubmitEditing={handleSubmit} />

        {errors.form ? <Text style={styles.error} accessibilityRole="alert">{errors.form}</Text> : null}

        <PrimaryButton label="Criar conta" onPress={handleSubmit} loading={isSubmitting} />

        <Link href="/login" style={styles.link}>
          Já tem conta? <Text style={styles.linkStrong}>Entrar</Text>
        </Link>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, justifyContent: "center", padding: 24, backgroundColor: colors.background },
  content: { flexGrow: 1, justifyContent: "center", padding: 24 },
  title: { fontFamily: fonts.display, fontSize: 52, lineHeight: 56, color: colors.text },
  subtitle: { marginTop: 8, marginBottom: 28, fontFamily: fonts.body, fontSize: 16, color: colors.soft },
  error: { marginBottom: 14, fontFamily: fonts.medium, fontSize: 14, color: colors.danger },
  link: { marginTop: 24, fontFamily: fonts.body, fontSize: 15, color: colors.muted, textAlign: "center" },
  linkStrong: { fontFamily: fonts.label, color: colors.text },
});
