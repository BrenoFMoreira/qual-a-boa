import type { Venue } from "@/types/models";

// Locais FICTÍCIOS em bairros reais de BH (nomes inventados para não
// sugerir parceria com bares de verdade; endereços aproximados).
export const MOCK_VENUES: Venue[] = [
  { id: "v1", name: "Lua Roxa Club", category: "balada", neighborhood: "Savassi", address: "Rua Pernambuco, 1200", latitude: -19.9389, longitude: -43.9346 },
  { id: "v2", name: "Boteco do Mineirinho", category: "boteco", neighborhood: "Santa Tereza", address: "Rua Mármore, 350", latitude: -19.9175, longitude: -43.919 },
  { id: "v3", name: "Sereno Bar", category: "bar", neighborhood: "Lourdes", address: "Rua Curitiba, 2000", latitude: -19.9335, longitude: -43.9455 },
  { id: "v4", name: "Varanda Funcionários", category: "bar", neighborhood: "Funcionários", address: "Rua Alagoas, 800", latitude: -19.933, longitude: -43.931 },
  { id: "v5", name: "Porão 31", category: "balada", neighborhood: "Centro", address: "Rua da Bahia, 900", latitude: -19.923, longitude: -43.937 },
  { id: "v6", name: "Pé de Serra", category: "boteco", neighborhood: "Santa Tereza", address: "Rua Salinas, 1500", latitude: -19.9155, longitude: -43.916 },
  { id: "v7", name: "Esquina de Lourdes", category: "bar", neighborhood: "Lourdes", address: "Rua Marília de Dirceu, 150", latitude: -19.932, longitude: -43.943 },
  { id: "v8", name: "Galpão Noturno", category: "balada", neighborhood: "Centro", address: "Avenida Afonso Pena, 700", latitude: -19.92, longitude: -43.938 },
];
