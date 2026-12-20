-- Perfis já são de leitura pública: a checagem de nome livre não precisa
-- de privilégio elevado (aviso do advisor de segurança do Supabase).
alter function public.is_username_available(text) security invoker;
