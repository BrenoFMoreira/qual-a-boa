-- Etapa 5: perfil público de cada usuário (1 linha por conta do Supabase Auth).
-- Criado automaticamente no cadastro por um trigger; pontos/nível/streak
-- só mudam pelo servidor (Etapas 8 e 9), nunca direto pelo app.

create table public.profiles (
  id                uuid primary key references auth.users (id) on delete cascade,
  username          text not null unique
                    check (username ~ '^[a-z0-9._]{3,20}$'),
  points            integer not null default 0 check (points >= 0),
  level             integer not null default 1 check (level >= 1),
  streak_weeks      integer not null default 0 check (streak_weeks >= 0),
  selected_title_id text,
  created_at        timestamptz not null default now()
);

comment on table public.profiles is 'Perfil público: nome de usuário e gamificação.';

alter table public.profiles enable row level security;

-- Nomes de usuário aparecem nos posts: qualquer um pode ler perfis.
create policy "profiles: leitura pública"
  on public.profiles for select
  to anon, authenticated
  using (true);

-- Cada um só edita o próprio perfil...
create policy "profiles: dono edita"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- ...e só estas colunas (pontos, nível e streak ficam com o servidor).
revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (username, selected_title_id) on public.profiles to authenticated;

-- Cria o perfil quando a conta nasce. O nome vem do cadastro
-- (options.data.username); se faltar ou for inválido, o cadastro falha.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, username)
  values (new.id, lower(new.raw_user_meta_data ->> 'username'));
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Tela de cadastro pergunta "esse nome está livre?" antes de enviar.
create function public.is_username_available(candidate text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (select 1 from public.profiles where username = lower(candidate));
$$;

revoke execute on function public.is_username_available(text) from public;
grant execute on function public.is_username_available(text) to anon, authenticated;
