// Regras de negócio aprovadas (ver PROGRESSO.md). Mudar aqui muda o app todo.

/** Um post "tá rolando" vale por 2 horas. */
export const POST_DURATION_HOURS = 2;
export const POST_DURATION_MS = POST_DURATION_HOURS * 60 * 60 * 1000;

/** Comentário do post: até 140 caracteres (igual ao banco). */
export const COMMENT_MAX_LENGTH = 140;

/** Anti-spam: no máximo 2 posts por local a cada 2 horas (garantido no banco). */
export const MAX_POSTS_PER_VENUE_WINDOW = 2;

/** Check-in só vale a até 100 m do local (o servidor confere de verdade). */
export const CHECKIN_RADIUS_M = 100;

/** Mensalidade do estabelecimento, em reais. */
export const MONTHLY_PRICE_BRL = 20;

/** O story do estabelecimento fica 24 horas no ar. */
export const HOUSE_STORY_HOURS = 24;
