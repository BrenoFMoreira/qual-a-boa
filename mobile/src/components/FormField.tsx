import { StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";

import { colors, fonts, type } from "@/constants/theme";

type FormFieldProps = TextInputProps & { label: string; error?: string | null };

/** Campo de formulário com rótulo e mensagem de erro embaixo. */
export function FormField({ label, error, style, ...inputProps }: FormFieldProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label.toUpperCase()}</Text>
      <TextInput
        placeholderTextColor={colors.muted}
        autoCapitalize="none"
        autoCorrect={false}
        accessibilityLabel={label}
        style={[styles.input, error ? styles.inputError : null, style]}
        {...inputProps}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: 16 },
  label: { ...type.label, marginBottom: 8 },
  input: {
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.surface,
    color: colors.text,
    fontFamily: fonts.body,
    fontSize: 16,
  },
  inputError: { borderColor: colors.danger },
  error: { marginTop: 6, fontFamily: fonts.medium, fontSize: 13, color: colors.danger },
});
