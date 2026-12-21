/** Minúsculas e sem acento: "Galpão" → "galpao". */
function simplify(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

/** O texto contém todas as palavras buscadas, em qualquer ordem? Busca vazia = sim. */
export function matchesSearch(text: string, search: string): boolean {
  const target = simplify(text);
  return simplify(search).split(/\s+/).every((word) => target.includes(word));
}
