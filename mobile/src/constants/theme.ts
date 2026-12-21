// Identidade visual minimalista (2026-12-20, 2ª versão, a pedido do usuário).
// Regra: preto neutro, branco e cinza. A ÚNICA cor é um verde suave, que
// significa "está rolando agora". Fonte do próprio celular (San Francisco no
// iPhone), sem caixa alta e com cantos arredondados.
// Mudou aqui → muda em todas as telas.

export const colors = {
  background: "#0B0B0C", // fundo
  surface: "#18181A", // campos, botões secundários e cartões
  surfaceHigh: "#242427", // item pressionado, avatar
  line: "#222225", // linhas finas entre itens
  lineStrong: "#3D3D42", // barrinhas apagadas e contornos
  text: "#F5F5F6",
  soft: "#C6C6CB", // texto de apoio mais claro
  muted: "#98989F", // textos secundários
  faint: "#6E6E75", // itens bloqueados
  accent: "#9FDCC2", // a única cor: está rolando agora
  danger: "#E9958E", // erros
} as const;

/** O mesmo verde em três forças: 1 = de boa, 2 = animado, 3 = bombando. */
export const heat = {
  1: "#567A6C",
  2: "#7AAE99",
  3: colors.accent,
} as const;

export const radius = { small: 10, medium: 14, large: 24, full: 999 } as const;

/** Estilos de texto que se repetem. Sem lineHeight menor que a letra (cortava o topo). */
export const type = {
  title: { fontSize: 28, fontWeight: "700", letterSpacing: -0.4, color: colors.text },
  heading: { fontSize: 18, fontWeight: "600", letterSpacing: -0.2, color: colors.text },
  name: { fontSize: 16, fontWeight: "600", color: colors.text },
  body: { fontSize: 15, color: colors.text },
  meta: { fontSize: 14, color: colors.muted },
  label: { fontSize: 13, fontWeight: "500", color: colors.muted },
} as const;
