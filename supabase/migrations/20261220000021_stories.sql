-- Stories (pedido do usuário em 2026-12-20).
--  • Pessoa: foto junto do post "tá rolando". Mesmas regras (local aberto, 100 m) e some em 2 h.
--  • Estabelecimento: foto com legenda, some em 24 h, só com a mensalidade em dia.
--    Fica em outra tabela: é publicidade e não conta no medidor de movimento.

alter table public.posts
  add column photo_path text unique,
  add column is_hidden boolean not null default false;
revoke truncate, references, trigger on public.posts from anon, authenticated;

create table public.venue_stories (
  id         uuid primary key default gen_random_uuid(),
  venue_id   uuid not null references public.venues (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  photo_path text not null unique,
  caption    text check (caption is null or char_length(caption) between 1 and 140),
  is_hidden  boolean not null default false,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours'
);
create index venue_stories_venue_idx on public.venue_stories (venue_id, expires_at);
create index venue_stories_user_idx on public.venue_stories (user_id);

create table public.story_reports (
  id             uuid primary key default gen_random_uuid(),
  reporter_id    uuid not null references public.profiles (id) on delete cascade,
  post_id        uuid references public.posts (id) on delete cascade,
  venue_story_id uuid references public.venue_stories (id) on delete cascade,
  created_at     timestamptz not null default now(),
  check (num_nonnulls(post_id, venue_story_id) = 1),
  unique (post_id, reporter_id),
  unique (venue_story_id, reporter_id)
);
create index story_reports_reporter_idx on public.story_reports (reporter_id);

alter table public.venue_stories enable row level security;
alter table public.story_reports enable row level security;
revoke all on public.venue_stories, public.story_reports from anon, authenticated;
grant select on public.venue_stories to authenticated;
-- story_reports: ninguém do app lê. A equipe confere pelo painel.

drop policy "posts: leitura pública" on public.posts;
create policy "posts: leitura pública" on public.posts
  for select to anon, authenticated using (not is_hidden);

grant execute on function private.is_venue_active(uuid) to authenticated;
create policy "venue_stories: no ar" on public.venue_stories
  for select to authenticated
  using (not is_hidden and expires_at > now() and private.is_venue_active(venue_id));

---------------------------------------------------------------- arquivos
-- Bucket PRIVADO: a foto só abre enquanto o story está no ar.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('stories', 'stories', false, 1048576, array['image/jpeg']);

create function private.can_view_story_photo(p_path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.posts
                  where photo_path = p_path and not is_hidden and expires_at > now()
                    and private.is_venue_active(venue_id))
      or exists (select 1 from public.venue_stories
                  where photo_path = p_path and not is_hidden and expires_at > now()
                    and private.is_venue_active(venue_id));
$$;
revoke execute on function private.can_view_story_photo(text) from public, anon;
grant execute on function private.can_view_story_photo(text) to authenticated;

-- Freio contra encher o armazenamento: até 30 envios por dia por conta.
create function private.can_upload_story_photo()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select count(*) < 30 from storage.objects
   where bucket_id = 'stories'
     and name like (select auth.uid())::text || '/%'
     and created_at > now() - interval '24 hours';
$$;
revoke execute on function private.can_upload_story_photo() from public, anon;
grant execute on function private.can_upload_story_photo() to authenticated;

create policy "stories: envia na própria pasta" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'stories'
              and name ~ '^[0-9a-f-]{36}/[0-9]{1,16}\.jpg$'
              and (storage.foldername(name))[1] = (select auth.uid())::text
              and private.can_upload_story_photo());
create policy "stories: vê os que estão no ar e os seus" on storage.objects
  for select to authenticated
  using (bucket_id = 'stories'
         and ((storage.foldername(name))[1] = (select auth.uid())::text or private.can_view_story_photo(name)));
create policy "stories: apaga os seus" on storage.objects
  for delete to authenticated
  using (bucket_id = 'stories' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- A foto existe e foi enviada por quem está publicando?
create function private.owns_story_photo(p_user_id uuid, p_path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select split_part(p_path, '/', 1) = p_user_id::text
     and exists (select 1 from storage.objects where bucket_id = 'stories' and name = p_path);
$$;
revoke execute on function private.owns_story_photo(uuid, text) from public, anon, authenticated;

---------------------------------------------------------------- post da pessoa, agora com foto
drop function public.create_post(uuid, smallint, double precision, double precision, text);

create function public.create_post(p_venue_id uuid, p_vibe smallint,
                                   p_latitude double precision, p_longitude double precision,
                                   p_comment text default null, p_photo_path text default null)
returns public.posts
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id   uuid := auth.uid();
  v_comment   text := nullif(btrim(p_comment), '');
  v_venue     public.venues;
  v_is_tester boolean;
  v_distance  double precision;
  v_recent    integer;
  v_post      public.posts;
begin
  if v_user_id is null then
    raise exception 'NOT_AUTHENTICATED' using errcode = '28000';
  end if;

  if p_latitude is null or p_longitude is null
     or p_latitude not between -90 and 90 or p_longitude not between -180 and 180 then
    raise exception 'INVALID_LOCATION' using errcode = '22023';
  end if;

  select * into v_venue from public.venues where id = p_venue_id;
  if not found or not private.is_venue_active(p_venue_id) then
    raise exception 'VENUE_NOT_FOUND' using errcode = 'P0002';
  end if;

  if not private.is_venue_open(p_venue_id, now()) then
    raise exception 'VENUE_CLOSED' using errcode = 'P0001';
  end if;

  select is_tester into v_is_tester from public.profiles where id = v_user_id;

  v_distance := public.distance_meters(p_latitude, p_longitude, v_venue.latitude, v_venue.longitude);
  if v_distance > 100 and not coalesce(v_is_tester, false) then
    -- Devolve a distância arredondada para o app mostrar "você está a X m".
    raise exception 'TOO_FAR:%', round(v_distance)::bigint using errcode = 'P0001';
  end if;

  if p_photo_path is not null and not private.owns_story_photo(v_user_id, p_photo_path) then
    raise exception 'INVALID_PHOTO' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_user_id::text || ':' || p_venue_id::text, 0));

  select count(*) into v_recent
  from public.posts
  where user_id = v_user_id
    and venue_id = p_venue_id
    and created_at > now() - interval '2 hours';

  if v_recent >= 2 then
    raise exception 'POST_LIMIT_REACHED' using errcode = 'P0001';
  end if;

  insert into public.posts (venue_id, user_id, vibe, comment, photo_path, created_at, expires_at)
  values (p_venue_id, v_user_id, p_vibe, v_comment, p_photo_path, now(), now() + interval '2 hours')
  returning * into v_post;

  return v_post;
end;
$$;
revoke execute on function public.create_post(uuid, smallint, double precision, double precision, text, text) from public, anon;
grant execute on function public.create_post(uuid, smallint, double precision, double precision, text, text) to authenticated;

---------------------------------------------------------------- story do estabelecimento
create function public.create_venue_story(p_venue_id uuid, p_photo_path text, p_caption text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_id      uuid;
begin
  if v_user_id is null then
    raise exception 'NOT_AUTHENTICATED' using errcode = '28000';
  end if;
  if not private.manages_venue(p_venue_id::text) then
    raise exception 'NOT_VENUE_MANAGER' using errcode = '42501';
  end if;
  if not private.is_venue_active(p_venue_id) then
    raise exception 'VENUE_NOT_ACTIVE' using errcode = 'P0001';
  end if;
  if p_photo_path is null or not private.owns_story_photo(v_user_id, p_photo_path) then
    raise exception 'INVALID_PHOTO' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('venue-story:' || p_venue_id::text, 0));
  if (select count(*) from public.venue_stories
       where venue_id = p_venue_id and created_at > now() - interval '24 hours') >= 10 then
    raise exception 'STORY_LIMIT_REACHED' using errcode = 'P0001';
  end if;
  insert into public.venue_stories (venue_id, user_id, photo_path, caption)
  values (p_venue_id, v_user_id, p_photo_path, nullif(btrim(p_caption), ''))
  returning id into v_id;
  return v_id;
end;
$$;
revoke execute on function public.create_venue_story(uuid, text, text) from public, anon;
grant execute on function public.create_venue_story(uuid, text, text) to authenticated;

---------------------------------------------------------------- apagar e denunciar
-- Exatamente um dos dois ids: post de pessoa ou story de estabelecimento.
-- Apagar o story da pessoa tira só a foto: o post continua contando no
-- movimento e no limite de 2 (senão, apagar e postar de novo burlaria o limite).
create function public.delete_story(p_post_id uuid default null, p_venue_story_id uuid default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'NOT_AUTHENTICATED' using errcode = '28000';
  end if;
  update public.posts set photo_path = null where id = p_post_id and user_id = auth.uid();
  update public.venue_stories set expires_at = now()
   where id = p_venue_story_id and expires_at > now() and private.manages_venue(venue_id::text);
end;
$$;
revoke execute on function public.delete_story(uuid, uuid) from public, anon;
grant execute on function public.delete_story(uuid, uuid) to authenticated;

-- 3 pessoas diferentes denunciaram → sai do ar até a equipe conferir.
create function public.report_story(p_post_id uuid default null, p_venue_story_id uuid default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'NOT_AUTHENTICATED' using errcode = '28000';
  end if;
  if num_nonnulls(p_post_id, p_venue_story_id) <> 1
     or not (exists (select 1 from public.posts where id = p_post_id)
             or exists (select 1 from public.venue_stories where id = p_venue_story_id)) then
    raise exception 'STORY_NOT_FOUND' using errcode = 'P0002';
  end if;
  insert into public.story_reports (reporter_id, post_id, venue_story_id)
  values (auth.uid(), p_post_id, p_venue_story_id)
  on conflict do nothing;
  update public.posts set is_hidden = true
   where id = p_post_id and (select count(*) from public.story_reports where post_id = p_post_id) >= 3;
  update public.venue_stories set is_hidden = true
   where id = p_venue_story_id and (select count(*) from public.story_reports where venue_story_id = p_venue_story_id) >= 3;
end;
$$;
revoke execute on function public.report_story(uuid, uuid) from public, anon;
grant execute on function public.report_story(uuid, uuid) to authenticated;
