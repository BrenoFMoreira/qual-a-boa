-- O dono cadastra o próprio estabelecimento (pedido do usuário em 2026-12-20).
-- O local só aparece no mapa com a mensalidade em dia. Substitui o fluxo
-- "pedir para administrar um local", que não chegou a ter nenhum pedido.

drop function public.request_venue(uuid, text);
drop function private.approve_venue_claim(uuid);
drop table public.venue_claims;

---------------------------------------------------------------- mensalidade
alter table public.venues add column active_until timestamptz;
comment on column public.venues.active_until is
  'Aparece no app até esta data (mensalidade). null = local da equipe, sem mensalidade.';

create function private.is_venue_active(p_venue_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.venues
     where id = p_venue_id and (active_until is null or active_until > now())
  );
$$;
revoke execute on function private.is_venue_active(uuid) from public, anon, authenticated;

-- Todo mundo vê os locais em dia; o dono também vê o dele atrasado.
drop policy "venues: leitura pública" on public.venues;
create policy "venues: em dia" on public.venues
  for select to anon, authenticated
  using (active_until is null or active_until > now());
create policy "venues: dono vê o seu" on public.venues
  for select to authenticated
  using (private.manages_venue(id::text));

---------------------------------------------------------------- CNPJ
-- Vale também para o CNPJ novo, com letras (cada caractere vale código ASCII - 48).
create function private.is_valid_cnpj(p_cnpj text)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_weights integer[] := array[6,5,4,3,2,9,8,7,6,5,4,3,2];
  v_sum integer;
  v_digit integer;
begin
  if p_cnpj is null or p_cnpj !~ '^[0-9A-Z]{12}[0-9]{2}$' or p_cnpj ~ '^(.)\1{13}$' then
    return false;
  end if;
  for v_check in 0..1 loop
    v_sum := 0;
    for i in 1..(12 + v_check) loop
      v_sum := v_sum + (ascii(substr(p_cnpj, i, 1)) - 48) * v_weights[i + 1 - v_check];
    end loop;
    v_digit := case when v_sum % 11 < 2 then 0 else 11 - v_sum % 11 end;
    if v_digit <> substr(p_cnpj, 13 + v_check, 1)::integer then
      return false;
    end if;
  end loop;
  return true;
end;
$$;
revoke execute on function private.is_valid_cnpj(text) from public, anon, authenticated;

-- CNPJ fica fora de "venues", que é pública. Só o dono lê o seu.
create table public.venue_registrations (
  venue_id   uuid primary key references public.venues (id) on delete cascade,
  user_id    uuid not null unique references public.profiles (id) on delete cascade,
  cnpj       text not null unique,
  created_at timestamptz not null default now()
);
alter table public.venue_registrations enable row level security;
create policy "venue_registrations: só o próprio" on public.venue_registrations
  for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.venue_registrations from anon, authenticated;
grant select on public.venue_registrations to authenticated;

---------------------------------------------------------------- cadastrar
-- Um estabelecimento por conta. Nasce fora do mapa (active_until = agora).
create function public.register_venue(
  p_name text, p_category text, p_address text, p_neighborhood text,
  p_latitude double precision, p_longitude double precision,
  p_cnpj text, p_instagram text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id   uuid := auth.uid();
  v_cnpj      text := upper(regexp_replace(coalesce(p_cnpj, ''), '[^0-9A-Za-z]', '', 'g'));
  v_instagram text := nullif(ltrim(btrim(coalesce(p_instagram, '')), '@'), '');
  v_name      text := btrim(coalesce(p_name, ''));
  v_address   text := btrim(coalesce(p_address, ''));
  v_district  text := btrim(coalesce(p_neighborhood, ''));
  v_venue_id  uuid;
begin
  if v_user_id is null then
    raise exception 'NOT_AUTHENTICATED' using errcode = '28000';
  end if;
  if not exists (select 1 from public.profiles where id = v_user_id and account_type = 'venue') then
    raise exception 'NOT_VENUE_ACCOUNT' using errcode = 'P0001';
  end if;
  if char_length(v_name) not between 2 and 80
     or char_length(v_address) not between 5 and 160
     or char_length(v_district) not between 2 and 60
     or p_category is null or p_category not in ('bar', 'balada', 'boteco', 'pub', 'show')
     or (v_instagram is not null and v_instagram !~ '^[A-Za-z0-9._]{1,30}$') then
    raise exception 'INVALID_VENUE' using errcode = '22023';
  end if;
  if p_latitude is null or p_longitude is null
     or p_latitude not between -90 and 90 or p_longitude not between -180 and 180 then
    raise exception 'INVALID_LOCATION' using errcode = '22023';
  end if;
  if not private.is_valid_cnpj(v_cnpj) then
    raise exception 'INVALID_CNPJ' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('register:' || v_user_id::text, 0));
  if exists (select 1 from public.venue_managers where user_id = v_user_id) then
    raise exception 'ALREADY_HAS_VENUE' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.venue_registrations where cnpj = v_cnpj) then
    raise exception 'CNPJ_IN_USE' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.venues where name = v_name and address = v_address) then
    raise exception 'VENUE_EXISTS' using errcode = 'P0001';
  end if;

  insert into public.venues (name, category, address, neighborhood, latitude, longitude, instagram, active_until)
  values (v_name, p_category::public.venue_category, v_address, v_district, p_latitude, p_longitude, v_instagram, now())
  returning id into v_venue_id;
  insert into public.venue_registrations (venue_id, user_id, cnpj) values (v_venue_id, v_user_id, v_cnpj);
  insert into public.venue_managers (venue_id, user_id) values (v_venue_id, v_user_id);
  return v_venue_id;
end;
$$;
revoke execute on function public.register_venue(text, text, text, text, double precision, double precision, text, text) from public, anon;
grant execute on function public.register_venue(text, text, text, text, double precision, double precision, text, text) to authenticated;

-- Só a equipe (SQL Editor), enquanto o pagamento não está ligado. Soma dias
-- ao que ainda resta. Depois, quem chama é a confirmação do pagamento.
create function private.extend_venue(p_venue_id uuid, p_days integer default 30)
returns timestamptz
language sql
set search_path = ''
as $$
  update public.venues
     set active_until = greatest(active_until, now()) + make_interval(days => p_days)
   where id = p_venue_id and active_until is not null
  returning active_until;
$$;
revoke execute on function private.extend_venue(uuid, integer) from public, anon, authenticated;

---------------------------------------------------------------- cadastro só com e-mail e senha
-- Sem nome escolhido, o banco cria um ("rolezeiro_1a2b3c4d"). Dá para trocar no perfil.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_type text := case when new.raw_user_meta_data ->> 'account_type' = 'venue' then 'venue' else 'person' end;
begin
  insert into public.profiles (id, username, account_type)
  values (
    new.id,
    coalesce(
      nullif(lower(btrim(new.raw_user_meta_data ->> 'username')), ''),
      case v_type when 'venue' then 'local_' else 'rolezeiro_' end || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)
    ),
    v_type
  );
  return new;
end;
$$;
