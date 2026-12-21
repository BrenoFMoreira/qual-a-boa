import { Image } from "expo-image";
import { useState } from "react";
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from "react-native";

import { Icon, type IconName } from "@/components/Icon";
import { colors, radius } from "@/constants/theme";
import { pickStoryPhoto, takeStoryPhoto, type Photo, type PhotoResult } from "@/services/photos";

type PhotoFieldProps = {
  photo: Photo | null;
  onChange: (photo: Photo | null) => void;
  /** Só o estabelecimento escolhe da galeria. Pessoa usa a câmera, para a foto ser de agora. */
  allowGallery?: boolean;
  disabled?: boolean;
};

/** Tirar (ou escolher) a foto do story e ver como ficou antes de publicar. */
export function PhotoField({ photo, onChange, allowGallery = false, disabled = false }: PhotoFieldProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDenied, setIsDenied] = useState(false);

  async function run(action: () => Promise<PhotoResult>) {
    setError(null);
    setIsDenied(false);
    setIsLoading(true);
    try {
      const result = await action();
      if (result.status === "ok") onChange(result.photo);
      else if (result.status === "denied") {
        setIsDenied(true);
        setError("O app precisa da câmera para tirar a foto.");
      }
    } catch {
      setError("Não deu para usar essa foto. Tente outra.");
    } finally {
      setIsLoading(false);
    }
  }

  const isDisabled = disabled || isLoading;

  return (
    <View>
      {photo ? (
        <View style={styles.preview}>
          <Image source={{ uri: photo.uri }} style={styles.image} contentFit="cover" accessibilityLabel="Sua foto" />
          <Pressable
            onPress={() => onChange(null)}
            disabled={isDisabled}
            accessibilityRole="button"
            accessibilityLabel="Remover foto"
            hitSlop={8}
            style={styles.remove}
          >
            <Icon name="close" size={16} />
          </Pressable>
        </View>
      ) : (
        <View style={styles.options}>
          <Option icon="camera" label="Tirar foto" onPress={() => run(takeStoryPhoto)} disabled={isDisabled} isLoading={isLoading && !allowGallery} />
          {allowGallery ? <Option icon="photo" label="Da galeria" onPress={() => run(pickStoryPhoto)} disabled={isDisabled} isLoading={isLoading} /> : null}
        </View>
      )}
      {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
      {isDenied ? (
        <Text style={styles.settings} onPress={() => Linking.openSettings()} accessibilityRole="link">
          Abrir os Ajustes para liberar a câmera
        </Text>
      ) : null}
    </View>
  );
}

type OptionProps = { icon: IconName; label: string; onPress: () => void; disabled: boolean; isLoading: boolean };

function Option({ icon, label, onPress, disabled, isLoading }: OptionProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.option, (pressed || disabled) && styles.pressed]}
    >
      {isLoading ? <ActivityIndicator color={colors.text} /> : <Icon name={icon} size={24} color={colors.soft} />}
      <Text style={styles.optionText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  options: { flexDirection: "row", gap: 10 },
  option: { flex: 1, minHeight: 92, alignItems: "center", justifyContent: "center", gap: 8, borderRadius: radius.medium, backgroundColor: colors.surface },
  optionText: { fontSize: 15, fontWeight: "500", color: colors.soft },
  pressed: { opacity: 0.6 },
  preview: { width: 150, height: 200, borderRadius: radius.medium, overflow: "hidden", backgroundColor: colors.surface },
  image: { width: "100%", height: "100%" },
  remove: { position: "absolute", top: 8, right: 8, width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(11, 11, 12, 0.7)" },
  error: { marginTop: 10, fontSize: 14, color: colors.danger },
  settings: { marginTop: 8, fontSize: 14, fontWeight: "600", color: colors.text, textDecorationLine: "underline" },
});
