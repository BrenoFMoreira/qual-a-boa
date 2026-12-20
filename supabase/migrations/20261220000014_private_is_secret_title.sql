-- Limpeza (advisor): is_secret_title só serve à política de user_titles,
-- então sai do esquema "public" (exposto pela API) para "private".
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated;

create function private.is_secret_title(p_title_id text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select secret from public.titles where id = p_title_id), false);
$$;

revoke execute on function private.is_secret_title(text) from public;
grant execute on function private.is_secret_title(text) to anon, authenticated;

drop policy "user_titles: próprios ou não secretos" on public.user_titles;
create policy "user_titles: próprios ou não secretos"
  on public.user_titles for select
  to anon, authenticated
  using (
    user_id = (select auth.uid())
    or not private.is_secret_title(title_id)
  );

drop function public.is_secret_title(text);
