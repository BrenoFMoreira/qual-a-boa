// Identidade visual "pôster + mapa vivo" (aprovada em 2026-12-20).
// Regra: o app é preto e papel; a ÚNICA cor é o calor (amarelo → laranja → vermelho).
// Mudou aqui → muda em todas as telas.

export const colors = {
  background: "#0C0B0A", // noite: fundo
  surface: "#141210", // campos de texto e áreas levemente destacadas
  line: "#2A2724", // filetes que separam as listas
  lineStrong: "#3A3631", // contornos de botões e campos
  text: "#F3EEE3", // papel: texto principal
  soft: "#B8B1A5", // texto de apoio mais claro
  muted: "#8F897F", // fumaça: rótulos e textos secundários
  faint: "#5E5952", // itens bloqueados
  danger: "#FF2D3A", // erros usam o vermelho do calor
} as const;

/** Escala de calor: 1 = de boa, 2 = animado, 3 = bombando. */
export const heat = {
  1: "#FFD23F",
  2: "#FF9A1F",
  3: "#FF2D3A",
} as const;

/** Fontes carregadas no layout raiz (Google Fonts, licença OFL). */
export const fonts = {
  display: "Anton_400Regular", // títulos, nomes de lugar e números, sempre em caixa alta
  body: "Archivo_400Regular",
  medium: "Archivo_500Medium",
  bold: "Archivo_700Bold",
  label: "Archivo_800ExtraBold", // RÓTULOS espaçados
} as const;

/** Estilos de texto que se repetem. */
export const type = {
  label: { fontFamily: fonts.label, fontSize: 12, letterSpacing: 1.5, color: colors.muted },
  body: { fontFamily: fonts.body, fontSize: 15, color: colors.text },
} as const;
