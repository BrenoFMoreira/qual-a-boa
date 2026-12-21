import * as ImagePicker from "expo-image-picker";

import { supabase } from "@/lib/supabase";
import { isVenueActive } from "@/lib/venue-status";
import type { Coordinates } from "@/services/location";
import { shrinkPhoto, toBytes } from "@/services/photos";
import type { VenueCategory, VenueHours } from "@/types/models";

// Conta de estabelecimento: cadastrar o local e cuidar da foto e do horário.
// Quem decide o que cada pessoa pode fazer é o servidor (RLS + funções).

const BUCKET = "venue-photos";
const PHOTO_SIZE_PX = 512;

export type AdminResult = { ok: true } | { ok: false; error: string };

/** Esta conta administra este local? */
export async function managesVenue(venueId: string): Promise<boolean> {
  const { data, error } = await supabase.from("venue_managers").select("venue_id").eq("venue_id", venueId);
  if (error) throw new Error("Erro ao conferir a conta do estabelecimento.");
  return data.length > 0;
}

/** Esta conta é de estabelecimento? (Ela não posta como pessoa.) */
export async function isVenueAccount(): Promise<boolean> {
  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData.session?.user.id;
  if (!userId) return false;
  const { data } = await supabase.from("profiles").select("account_type").eq("id", userId).maybeSingle();
  return data?.account_type === "venue";
}

export type MyVenue = { id: string; name: string; isActive: boolean };

/** Locais que esta conta administra. */
export async function fetchMyVenues(): Promise<MyVenue[]> {
  const { data, error } = await supabase.from("venue_managers").select("venues(id, name, active_until)");
  if (error) throw new Error("Erro ao carregar seu estabelecimento.");
  const rows = data as unknown as { venues: { id: string; name: string; active_until: string | null } }[];
  return rows.map(({ venues }) => ({ id: venues.id, name: venues.name, isActive: isVenueActive(venues.active_until, new Date()) }));
}

/** Conta de estabelecimento que ainda não cadastrou o local. */
export async function needsVenueRegistration(): Promise<boolean> {
  return (await isVenueAccount()) && (await fetchMyVenues()).length === 0;
}

export type NewVenue = {
  name: string;
  category: VenueCategory;
  address: string;
  neighborhood: string;
  cnpj: string;
  instagram: string;
};

export type RegisterResult = { ok: true; venueId: string } | { ok: false; error: string };

/** Cadastra o estabelecimento. Ele só aparece no mapa com a mensalidade em dia. */
export async function registerVenue(venue: NewVenue, coords: Coordinates): Promise<RegisterResult> {
  const { data, error } = await supabase.rpc("register_venue", {
    p_name: venue.name,
    p_category: venue.category,
    p_address: venue.address,
    p_neighborhood: venue.neighborhood,
    p_latitude: coords.latitude,
    p_longitude: coords.longitude,
    p_cnpj: venue.cnpj,
    p_instagram: venue.instagram.trim() === "" ? null : venue.instagram.trim(),
  });
  return error ? { ok: false, error: translateAdminError(error.message) } : { ok: true, venueId: data as string };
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
  if (message.includes("NOT_VENUE_ACCOUNT")) return "Só uma conta de estabelecimento pode cadastrar um local.";
  if (message.includes("INVALID_CNPJ")) return "Confira o CNPJ.";
  if (message.includes("CNPJ_IN_USE")) return "Esse CNPJ já tem um local cadastrado.";
  if (message.includes("VENUE_EXISTS")) return "Já existe um local com esse nome e endereço.";
  if (message.includes("ALREADY_HAS_VENUE")) return "Sua conta já tem um estabelecimento.";
  if (message.includes("INVALID_VENUE")) return "Confira os dados do local.";
  if (message.includes("INVALID_HOURS")) return "Confira os horários. Use o formato 18:00.";
  if (message.toLowerCase().includes("fetch") || message.toLowerCase().includes("network")) return "Sem conexão. Confira sua internet.";
  return "Não deu certo. Tente de novo.";
}

/** Abre a galeria e devolve a foto quadrada e leve, em base64. null = a pessoa desistiu. */
export async function pickVenuePhoto(): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 1 });
  if (result.canceled) return null;
  return (await shrinkPhoto(result.assets[0].uri, PHOTO_SIZE_PX)).base64;
}

/** Envia a foto nova, aponta o local para ela e apaga as antigas. */
export async function saveVenuePhoto(venueId: string, base64: string): Promise<AdminResult> {
  // Nome novo a cada troca: assim ninguém continua vendo a foto antiga guardada no aparelho.
  const path = `${venueId}/${Date.now()}.jpg`;
  const upload = await supabase.storage.from(BUCKET).upload(path, toBytes(base64), { contentType: "image/jpeg" });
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
