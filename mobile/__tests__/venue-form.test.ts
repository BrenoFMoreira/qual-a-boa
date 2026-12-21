import { cleanInstagram, EMPTY_VENUE_FORM, validateVenueForm } from "@/lib/venue-form";

// CNPJ de exemplo com os dígitos certos (não é de uma empresa escolhida).
const valid = { name: "Bar X", category: "bar" as const, address: "Rua A, 10", neighborhood: "Centro", cnpj: "11.222.333/0001-81", instagram: "" };

describe("cadastro do estabelecimento", () => {
  it("aceita o formulário completo, com ou sem Instagram", () => {
    expect(validateVenueForm(valid)).toEqual({});
    expect(validateVenueForm({ ...valid, instagram: "@bar.x" })).toEqual({});
  });

  it("aponta cada campo que falta", () => {
    expect(Object.keys(validateVenueForm(EMPTY_VENUE_FORM)).sort()).toEqual(["address", "category", "cnpj", "name", "neighborhood"]);
  });

  it("recusa CNPJ e Instagram errados", () => {
    expect(validateVenueForm({ ...valid, cnpj: "11.222.333/0001-82" }).cnpj).toBeDefined();
    expect(validateVenueForm({ ...valid, instagram: "bar do zé" }).instagram).toBeDefined();
  });

  it("entende @, nome puro e link do Instagram", () => {
    for (const raw of ["@bar.x", " bar.x ", "https://www.instagram.com/bar.x/", "instagram.com/bar.x?igsh=1"]) {
      expect(cleanInstagram(raw)).toBe("bar.x");
    }
  });
});
