-- Conta de estabelecimento: uma conta normal do app que ADMINISTRA um local.
-- Fluxo: a pessoa pede no app (request_venue) → a equipe confere e aprova no
-- SQL Editor (private.approve_venue_claim) → ela passa a trocar a foto do local.

---------------------------------------------------------------- quem administra
create table public.venue_managers (
  venue_id   uuid not null references public.venues (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (venue_id, user_id)
);
create index venue_managers_user_idx on public.venue_managers (user_id);

create table public.venue_claims (
  id         uuid primary key default gen_random_uuid(),
  venue_id   uuid not null references public.venues (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  message    text not null constraint venue_claims_message_check check (char_length(message) between 10 and 300),
  status     text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);
create unique index venue_claims_one_pending_idx on public.venue_claims (user_id, venue_id) where status = 'pending';
create index venue_claims_venue_idx on public.venue_claims (venue_id);

alter table public.venue_managers enable row level security;
alter table public.venue_claims enable row level security;

-- Cada um só enxerga o que é seu; escrever, só pelas funções abaixo.
create policy "venue_managers: só os próprios" on public.venue_managers
  for select to authenticated using (user_id = (select auth.uid()));
create policy "venue_claims: só os próprios" on public.venue_claims
  for select to authenticated using (user_id = (select auth.uid()));

revoke all on public.venue_managers, public.venue_claims from anon, authenticated;
grant select on public.venue_managers, public.venue_claims to authenticated;

---------------------------------------------------------------- pedir e aprovar
create function public.request_venue(p_venue_id uuid, p_message text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'NOT_AUTHENTICATED' using errcode = '28000';
  end if;
  if not exists (select 1 from public.venues where id = p_venue_id) then
    raise exception 'VENUE_NOT_FOUND' using errcode = 'P0002';
  end if;
  if exists (select 1 from public.venue_managers where venue_id = p_venue_id and user_id = v_user_id) then
    raise exception 'ALREADY_MANAGER' using errcode = 'P0001';
  end if;
  -- Um pedido por vez de cada pessoa, para o limite valer mesmo com toques repetidos.
  perform pg_advisory_xact_lock(hashtextextended('claim:' || v_user_id::text, 0));
  if (select count(*) from public.venue_claims where user_id = v_user_id and status = 'pending') >= 3 then
    raise exception 'TOO_MANY_CLAIMS' using errcode = 'P0001';
  end if;
  insert into public.venue_claims (venue_id, user_id, message)
  values (p_venue_id, v_user_id, btrim(p_message))
  on conflict (user_id, venue_id) where status = 'pending' do nothing;
end;
$$;
revoke execute on function public.request_venue(uuid, text) from public, anon;
grant execute on function public.request_venue(uuid, text) to authenticated;

-- Só a equipe (SQL Editor). Nenhum papel do app pode executar.
create function private.approve_venue_claim(p_claim_id uuid)
returns text
language plpgsql
set search_path = ''
as $$
declare
  v_claim public.venue_claims;
begin
  update public.venue_claims set status = 'approved'
   where id = p_claim_id and status = 'pending'
  returning * into v_claim;
  if not found then
    raise exception 'CLAIM_NOT_PENDING' using errcode = 'P0002';
  end if;
  insert into public.venue_managers (venue_id, user_id)
  values (v_claim.venue_id, v_claim.user_id)
  on conflict do nothing;
  return 'aprovado';
end;
$$;
revoke execute on function private.approve_venue_claim(uuid) from public, anon, authenticated;

---------------------------------------------------------------- foto do local
alter table public.venues add column photo_path text;
comment on column public.venues.photo_path is 'Arquivo no bucket venue-photos ("<id do local>/<número>.jpg"). null = usa o ícone da categoria.';

create function private.manages_venue(p_venue_id text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.venue_managers
     where venue_id::text = p_venue_id and user_id = (select auth.uid())
  );
$$;
revoke execute on function private.manages_venue(text) from public, anon;
grant execute on function private.manages_venue(text) to authenticated;

-- Público só para VER pelo link; enviar e apagar exige administrar o local.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('venue-photos', 'venue-photos', true, 1048576, array['image/jpeg']);

create policy "venue-photos: administrador envia" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'venue-photos'
              and name ~ '^[0-9a-f-]{36}/[0-9]{1,16}\.jpg$'
              and private.manages_venue((storage.foldername(name))[1]));
create policy "venue-photos: administrador lista" on storage.objects
  for select to authenticated
  using (bucket_id = 'venue-photos' and private.manages_venue((storage.foldername(name))[1]));
create policy "venue-photos: administrador apaga" on storage.objects
  for delete to authenticated
  using (bucket_id = 'venue-photos' and private.manages_venue((storage.foldername(name))[1]));

-- Aponta o local para uma foto já enviada (null = volta ao ícone).
create function public.set_venue_photo(p_venue_id uuid, p_photo_path text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'NOT_AUTHENTICATED' using errcode = '28000';
  end if;
  if not private.manages_venue(p_venue_id::text) then
    raise exception 'NOT_VENUE_MANAGER' using errcode = '42501';
  end if;
  if p_photo_path is not null and (
       split_part(p_photo_path, '/', 1) <> p_venue_id::text
       or not exists (select 1 from storage.objects where bucket_id = 'venue-photos' and name = p_photo_path)) then
    raise exception 'INVALID_PHOTO' using errcode = '22023';
  end if;
  update public.venues set photo_path = p_photo_path where id = p_venue_id;
end;
$$;
revoke execute on function public.set_venue_photo(uuid, text) from public, anon;
grant execute on function public.set_venue_photo(uuid, text) to authenticated;
