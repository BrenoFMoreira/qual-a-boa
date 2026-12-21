// CNPJ: aceita o formato antigo (só números) e o novo, que pode ter letras.

/** Tira pontuação e deixa maiúsculo: "11.222.333/0001-81" → "11222333000181". */
export function cleanCnpj(raw: string): string {
  return raw.toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, 14);
}

/** Vai pontuando enquanto a pessoa digita. */
export function maskCnpj(raw: string): string {
  const cnpj = cleanCnpj(raw);
  const parts = [cnpj.slice(0, 2), cnpj.slice(2, 5), cnpj.slice(5, 8), cnpj.slice(8, 12), cnpj.slice(12)];
  const separators = ["", ".", ".", "/", "-"];
  return parts.reduce((text, part, index) => (part === "" ? text : text + separators[index] + part), "");
}

/** Confere os dois números finais, calculados a partir dos 12 primeiros. */
export function isValidCnpj(raw: string): boolean {
  const cnpj = cleanCnpj(raw);
  if (!/^[0-9A-Z]{12}[0-9]{2}$/.test(cnpj) || /^(.)\1{13}$/.test(cnpj)) return false;
  const digit = (length: number) => {
    let sum = 0;
    for (let i = 0; i < length; i++) {
      const weight = ((length - 1 - i) % 8) + 2; // de trás para a frente: 2 a 9, repetindo
      sum += (cnpj.charCodeAt(i) - 48) * weight;
    }
    return sum % 11 < 2 ? 0 : 11 - (sum % 11);
  };
  return digit(12) === Number(cnpj[12]) && digit(13) === Number(cnpj[13]);
}
