-- Etapa 6: posts "tá rolando".
-- Regras de negócio (garantidas AQUI, no servidor, não no app):
--   * o post expira 2 horas depois de criado;
--   * no máximo 2 posts por local a cada 2 horas, por usuário.
-- O app NÃO insere direto na tabela: chama a função create_post.
-- (Etapa 7 vai acrescentar a checagem de distância nessa mesma função.)

create table public.posts (
  id         uuid primary key default gen_random_uuid(),
  venue_id   uuid not null references public.venues (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  vibe       smallint not null check (vibe between 1 and 3),
  comment    text check (comment is null or char_length(comment) between 1 and 140),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

comment on table public.posts is 'Posts "tá rolando": expiram em 2h; criados só via create_post().';

create index posts_venue_expires_idx on public.posts (venue_id, expires_at desc);
create index posts_expires_idx on public.posts (expires_at desc);
create index posts_user_venue_created_idx on public.posts (user_id, venue_id, created_at desc);

alter table public.posts enable row level security;

-- Leitura pública (o feed mostra posts de todo mundo).
create policy "posts: leitura pública"
  on public.posts for select
  to anon, authenticated
  using (true);

-- Ninguém do app insere/edita/apaga direto: só pela função abaixo.
revoke insert, update, delete on public.posts from anon, authenticated;

create function public.create_post(p_venue_id uuid, p_vibe smallint, p_comment text default null)
returns public.posts
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_comment text := nullif(btrim(p_comment), '');
  v_recent  integer;
  v_post    public.posts;
begin
  if v_user_id is null then
    raise exception 'NOT_AUTHENTICATED' using errcode = '28000';
  end if;

  if not exists (select 1 from public.venues where id = p_venue_id) then
    raise exception 'VENUE_NOT_FOUND' using errcode = 'P0002';
  end if;

  -- Trava por (usuário, local) para dois toques rápidos não furarem o limite.
  perform pg_advisory_xact_lock(hashtextextended(v_user_id::text || ':' || p_venue_id::text, 0));

  select count(*) into v_recent
  from public.posts
  where user_id = v_user_id
    and venue_id = p_venue_id
    and created_at > now() - interval '2 hours';

  if v_recent >= 2 then
    raise exception 'POST_LIMIT_REACHED' using errcode = 'P0001';
  end if;

  insert into public.posts (venue_id, user_id, vibe, comment, created_at, expires_at)
  values (p_venue_id, v_user_id, p_vibe, v_comment, now(), now() + interval '2 hours')
  returning * into v_post;

  return v_post;
end;
$$;

revoke execute on function public.create_post(uuid, smallint, text) from public, anon;
grant execute on function public.create_post(uuid, smallint, text) to authenticated;
