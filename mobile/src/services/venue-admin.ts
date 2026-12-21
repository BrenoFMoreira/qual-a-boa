import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";

import { supabase } from "@/lib/supabase";
import type { VenueHours } from "@/types/models";

// Conta de estabelecimento: pedir para administrar um local e trocar a foto dele.
// Quem decide o que cada pessoa pode fazer é o servidor (RLS + funções).

const BUCKET = "venue-photos";
const PHOTO_SIZE_PX = 512;

/** manager = administra o local; pending = pedido em análise; candidate = conta de estabelecimento que pode pedir; none = pessoa comum. */
export type VenueRole = "manager" | "pending" | "candidate" | "none";

export type AdminResult = { ok: true } | { ok: false; error: string };

export async function fetchVenueRole(venueId: string): Promise<VenueRole> {
  const [managers, claims] = await Promise.all([
    supabase.from("venue_managers").select("venue_id").eq("venue_id", venueId),
    supabase.from("venue_claims").select("id").eq("venue_id", venueId).eq("status", "pending"),
  ]);
  if (managers.error || claims.error) throw new Error("Erro ao conferir a conta do estabelecimento.");
  if (managers.data.length > 0) return "manager";
  if (claims.data.length > 0) return "pending";
  return (await isVenueAccount()) ? "candidate" : "none";
}

/** Esta conta é de estabelecimento? (Ela não posta como pessoa.) */
export async function isVenueAccount(): Promise<boolean> {
  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData.session?.user.id;
  if (!userId) return false;
  const { data } = await supabase.from("profiles").select("account_type").eq("id", userId).maybeSingle();
  return data?.account_type === "venue";
}

export type MyVenue = { id: string; name: string; status: "manager" | "pending" };

/** Locais que esta conta administra ou pediu para administrar. */
export async function fetchMyVenues(): Promise<MyVenue[]> {
  const [managers, claims] = await Promise.all([
    supabase.from("venue_managers").select("venues(id, name)"),
    supabase.from("venue_claims").select("venues(id, name)").eq("status", "pending"),
  ]);
  if (managers.error || claims.error) throw new Error("Erro ao carregar seus locais.");
  type Row = { venues: { id: string; name: string } };
  const toMine = (rows: unknown, status: MyVenue["status"]) => (rows as Row[]).map(({ venues }): MyVenue => ({ ...venues, status }));
  return [...toMine(managers.data, "manager"), ...toMine(claims.data, "pending")];
}

/** Troca o horário da semana inteira (dia fora da lista = fechado). */
export async function saveVenueHours(venueId: string, hours: VenueHours[]): Promise<AdminResult> {
  const { error } = await supabase.rpc("set_venue_hours", {
    p_venue_id: venueId,
    p_hours: hours.map((day) => ({ weekday: day.weekday, opens_at: day.opensAt, closes_at: day.closesAt })),
  });
  return error ? { ok: false, error: translateAdminError(error.message) } : { ok: true };
}

/** Traduz os erros do servidor para português. */
export function translateAdminError(message: string): string {
  if (message.includes("NOT_AUTHENTICATED")) return "Sua sessão expirou. Entre de novo.";
  if (message.includes("NOT_VENUE_MANAGER") || message.includes("row-level security")) return "Sua conta não administra este local.";
  if (message.includes("NOT_VENUE_ACCOUNT")) return "Só uma conta de estabelecimento pode administrar um local.";
  if (message.includes("INVALID_HOURS")) return "Confira os horários. Use o formato 18:00.";
  if (message.includes("ALREADY_MANAGER")) return "Você já administra este local.";
  if (message.includes("TOO_MANY_CLAIMS")) return "Você já tem 3 pedidos em análise. Aguarde a resposta.";
  if (message.includes("message_check")) return "Escreva entre 10 e 300 caracteres.";
  if (message.toLowerCase().includes("fetch") || message.toLowerCase().includes("network")) return "Sem conexão. Confira sua internet.";
  return "Não deu certo. Tente de novo.";
}

/** Pede para administrar o local. A equipe confere e aprova fora do app. */
export async function requestVenue(venueId: string, message: string): Promise<AdminResult> {
  const { error } = await supabase.rpc("request_venue", { p_venue_id: venueId, p_message: message.trim() });
  return error ? { ok: false, error: translateAdminError(error.message) } : { ok: true };
}

/** Abre a galeria e devolve a foto quadrada e leve, em base64. null = a pessoa desistiu. */
export async function pickVenuePhoto(): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 1 });
  if (result.canceled) return null;
  // Gravar de novo em tamanho pequeno também apaga os dados da foto (como o lugar onde foi tirada).
  const image = await ImageManipulator.manipulate(result.assets[0].uri).resize({ width: PHOTO_SIZE_PX }).renderAsync();
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.8, base64: true });
  if (!saved.base64) throw new Error("A foto não pôde ser lida.");
  return saved.base64;
}

/** Envia a foto nova, aponta o local para ela e apaga as antigas. */
export async function saveVenuePhoto(venueId: string, base64: string): Promise<AdminResult> {
  const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
  // Nome novo a cada troca: assim ninguém continua vendo a foto antiga guardada no aparelho.
  const path = `${venueId}/${Date.now()}.jpg`;
  const upload = await supabase.storage.from(BUCKET).upload(path, bytes.buffer, { contentType: "image/jpeg" });
  if (upload.error) return { ok: false, error: translateAdminError(upload.error.message) };
  return setPhoto(venueId, path);
}

/** Volta para o ícone da categoria. */
export async function removeVenuePhoto(venueId: string): Promise<AdminResult> {
  return setPhoto(venueId, null);
}

async function setPhoto(venueId: string, path: string | null): Promise<AdminResult> {
  const { error } = await supabase.rpc("set_venue_photo", { p_venue_id: venueId, p_photo_path: path });
  if (error) return { ok: false, error: translateAdminError(error.message) };
  await deleteOldPhotos(venueId, path);
  return { ok: true };
}

/** Limpeza: se falhar, a foto certa já está valendo, então não vira erro para a pessoa. */
async function deleteOldPhotos(venueId: string, keepPath: string | null): Promise<void> {
  const { data } = await supabase.storage.from(BUCKET).list(venueId);
  const old = (data ?? []).map((file) => `${venueId}/${file.name}`).filter((path) => path !== keepPath);
  if (old.length > 0) await supabase.storage.from(BUCKET).remove(old);
}
