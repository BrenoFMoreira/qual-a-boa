// Simula a demora de uma requisição de rede, para vermos o "carregando".
// Sai na Etapa 4, quando os dados vierem do Supabase de verdade.
export const MOCK_DELAY_MS = 400;

export function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
