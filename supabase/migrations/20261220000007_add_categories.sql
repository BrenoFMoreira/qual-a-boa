-- Novas categorias pedidas pelo usuário (2026-12-20): pub/cervejaria e casa de shows.
alter type public.venue_category add value if not exists 'pub';
alter type public.venue_category add value if not exists 'show';
