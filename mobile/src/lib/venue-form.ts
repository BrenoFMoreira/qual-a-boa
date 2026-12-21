import { isValidCnpj } from "@/lib/cnpj";
import type { VenueCategory } from "@/types/models";

// Regras do cadastro do estabelecimento (as mesmas do servidor, para avisar antes de enviar).

export type VenueForm = {
  name: string;
  category: VenueCategory | null;
  address: string;
  neighborhood: string;
  cnpj: string;
  instagram: string;
};

export const EMPTY_VENUE_FORM: VenueForm = { name: "", category: null, address: "", neighborhood: "", cnpj: "", instagram: "" };

export type VenueFormErrors = Partial<Record<keyof VenueForm, string>>;

/** Aceita "@bar", "bar" ou o link do perfil; devolve só o nome. */
export function cleanInstagram(raw: string): string {
  return raw
    .trim()
    .replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, "")
    .replace(/^@/, "")
    .replace(/[/?].*$/, "");
}

const hasLength = (text: string, min: number, max: number) => text.trim().length >= min && text.trim().length <= max;

export function validateVenueForm(form: VenueForm): VenueFormErrors {
  const errors: VenueFormErrors = {};
  if (!hasLength(form.name, 2, 80)) errors.name = "Escreva o nome do local.";
  if (form.category === null) errors.category = "Escolha o tipo do local.";
  if (!hasLength(form.address, 5, 160)) errors.address = "Escreva a rua e o número.";
  if (!hasLength(form.neighborhood, 2, 60)) errors.neighborhood = "Escreva o bairro.";
  if (!isValidCnpj(form.cnpj)) errors.cnpj = "Confira o CNPJ.";
  const instagram = cleanInstagram(form.instagram);
  if (instagram !== "" && !/^[A-Za-z0-9._]{1,30}$/.test(instagram)) errors.instagram = "Confira o @ do Instagram.";
  return errors;
}
