import { Link } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { EmptyState } from "@/components/EmptyState";
import { FormField } from "@/components/FormField";
import { PrimaryButton } from "@/components/PrimaryButton";
import { colors, radius, type } from "@/constants/theme";
import { validateEmail, validatePassword, validateUsername } from "@/lib/validation";
import { isUsernameAvailable, signUp } from "@/services/auth";
import type { AccountType } from "@/types/models";

type Errors = { username?: string | null; email?: string | null; password?: string | null; form?: string | null };

const ACCOUNT_TYPES: { value: AccountType; label: string }[] = [
  { value: "person", label: "Quero sair" },
  { value: "venue", label: "Tenho um local" },
];

export default function SignUpScreen() {
  const [accountType, setAccountType] = useState<AccountType>("person");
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
      const result = await signUp(email, password, username, accountType);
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
        <Text style={styles.title}>Criar conta</Text>
        <View style={styles.types} accessibilityRole="radiogroup">
          {ACCOUNT_TYPES.map(({ value, label }) => {
            const isOn = value === accountType;
            return (
              <Pressable
                key={value}
                onPress={() => setAccountType(value)}
                accessibilityRole="radio"
                accessibilityState={{ selected: isOn }}
                accessibilityLabel={label}
                style={[styles.type, isOn && styles.typeOn]}
              >
                <Text style={[styles.typeText, isOn && styles.typeTextOn]}>{label}</Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={styles.subtitle}>
          {accountType === "person"
            ? "Seu nome de usuário aparece nos posts."
            : "Conta de estabelecimento: administre a foto e o horário do seu local. O tipo da conta não muda depois."}
        </Text>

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
  title: { ...type.title, fontSize: 32 },
  types: { marginTop: 20, padding: 4, flexDirection: "row", borderRadius: radius.medium, backgroundColor: colors.surface },
  type: { flex: 1, alignItems: "center", paddingVertical: 11, borderRadius: radius.small },
  typeOn: { backgroundColor: colors.text },
  typeText: { fontSize: 15, fontWeight: "600", color: colors.muted },
  typeTextOn: { color: colors.background },
  subtitle: { marginTop: 14, marginBottom: 24, fontSize: 15, lineHeight: 21, color: colors.muted },
  error: { marginBottom: 14, fontSize: 14, color: colors.danger },
  link: { marginTop: 24, fontSize: 15, color: colors.muted, textAlign: "center" },
  linkStrong: { fontWeight: "600", color: colors.text },
});
