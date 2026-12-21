import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";

import { supabase } from "@/lib/supabase";

// Tudo que o app faz com fotos: abrir câmera/galeria, encolher e enviar.

const STORY_BUCKET = "stories";
const STORY_WIDTH_PX = 1080;

/** Foto pronta para enviar: `uri` para mostrar na tela, `base64` para subir. */
export type Photo = { uri: string; base64: string };

export type PhotoResult = { status: "ok"; photo: Photo } | { status: "canceled" } | { status: "denied" };

/**
 * Regrava a foto menor, em JPEG. Isso também apaga os dados escondidos nela
 * (como o lugar onde foi tirada).
 */
export async function shrinkPhoto(uri: string, width: number): Promise<Photo> {
  const image = await ImageManipulator.manipulate(uri).resize({ width }).renderAsync();
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.7, base64: true });
  if (!saved.base64) throw new Error("A foto não pôde ser lida.");
  return { uri: saved.uri, base64: saved.base64 };
}

/** Foto na hora, pela câmera: é o que mostra que o rolê está acontecendo mesmo. */
export async function takeStoryPhoto(): Promise<PhotoResult> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) return { status: "denied" };
  return toStoryPhoto(await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 1 }));
}

/** Da galeria: só para o estabelecimento (ex.: o cartaz da banda). */
export async function pickStoryPhoto(): Promise<PhotoResult> {
  return toStoryPhoto(await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 1 }));
}

async function toStoryPhoto(result: ImagePicker.ImagePickerResult): Promise<PhotoResult> {
  if (result.canceled) return { status: "canceled" };
  return { status: "ok", photo: await shrinkPhoto(result.assets[0].uri, STORY_WIDTH_PX) };
}

export function toBytes(base64: string): ArrayBuffer {
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0)).buffer;
}

/** Sobe a foto para a pasta de quem está logado e devolve o caminho dela. */
export async function uploadStoryPhoto(photo: Photo): Promise<string> {
  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData.session?.user.id;
  if (!userId) throw new Error("NOT_AUTHENTICATED");
  const path = `${userId}/${Date.now()}.jpg`;
  const { error } = await supabase.storage.from(STORY_BUCKET).upload(path, toBytes(photo.base64), { contentType: "image/jpeg" });
  if (error) throw new Error(error.message);
  return path;
}

/** Apaga uma foto que subiu mas não foi publicada. Se falhar, ela só fica guardada e invisível. */
export async function discardStoryPhoto(path: string): Promise<void> {
  await supabase.storage.from(STORY_BUCKET).remove([path]);
}

/** Links temporários (1 hora) das fotos. O servidor só entrega as que estão no ar. */
export async function getStoryPhotoUrls(paths: string[]): Promise<Map<string, string>> {
  if (paths.length === 0) return new Map();
  const { data, error } = await supabase.storage.from(STORY_BUCKET).createSignedUrls(paths, 3600);
  if (error) throw new Error(`Erro ao carregar as fotos: ${error.message}`);
  const found = new Map<string, string>();
  for (const item of data) if (item.path && item.signedUrl) found.set(item.path, item.signedUrl);
  return found;
}
