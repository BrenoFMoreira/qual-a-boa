-- Correção do /security-review da Etapa 9: quem desbloqueou um título
-- SECRETO não pode aparecer para os outros (o id do título entregaria a surpresa).
-- Cada um vê todos os seus próprios desbloqueios; dos outros, só os não secretos.

create function public.is_secret_title(p_title_id text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select secret from public.titles where id = p_title_id), false);
$$;

revoke execute on function public.is_secret_title(text) from public, anon, authenticated;
grant execute on function public.is_secret_title(text) to anon, authenticated;

drop policy "user_titles: leitura pública" on public.user_titles;

create policy "user_titles: próprios ou não secretos"
  on public.user_titles for select
  to anon, authenticated
  using (
    user_id = (select auth.uid())
    or not public.is_secret_title(title_id)
  );

-- Higiene (nota LOW da revisão): só leitura nas tabelas de gamificação.
revoke all on public.titles, public.user_titles, public.levels, public.game_settings from anon, authenticated;
grant select on public.titles, public.user_titles, public.levels, public.game_settings to anon, authenticated;
