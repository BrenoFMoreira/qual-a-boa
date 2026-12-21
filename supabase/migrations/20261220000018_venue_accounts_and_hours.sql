-- Conta de estabelecimento separada da conta de pessoa (pedido do usuário em 2026-12-20).
-- O tipo é escolhido no cadastro e o app não consegue mudar depois (não há
-- permissão de update nesta coluna). Escolher "venue" sozinho não dá poder
-- nenhum: para administrar um local ainda é preciso a aprovação da equipe.
alter table public.profiles
  add column account_type text not null default 'person' check (account_type in ('person', 'venue'));

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, username, account_type)
  values (
    new.id,
    lower(new.raw_user_meta_data ->> 'username'),
    case when new.raw_user_meta_data ->> 'account_type' = 'venue' then 'venue' else 'person' end
  );
  return new;
end;
$$;

-- Só conta de estabelecimento pede um local.
create or replace function public.request_venue(p_venue_id uuid, p_message text)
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
  if not exists (select 1 from public.profiles where id = v_user_id and account_type = 'venue') then
    raise exception 'NOT_VENUE_ACCOUNT' using errcode = 'P0001';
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

-- Troca a semana inteira de uma vez. p_hours = [{"weekday":5,"opens_at":"18:00","closes_at":"01:00"}, ...];
-- dia que não vem na lista = fechado. Exige pelo menos um dia: a lista vazia
-- significaria "sem horário informado", que desliga o bloqueio de posts.
create function public.set_venue_hours(p_venue_id uuid, p_hours jsonb)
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
  if p_hours is null or jsonb_typeof(p_hours) <> 'array' then
    raise exception 'INVALID_HOURS' using errcode = '22023';
  end if;
  if jsonb_array_length(p_hours) not between 1 and 7
     or exists (
       select 1 from jsonb_array_elements(p_hours) as d
        where coalesce(d ->> 'weekday', '') !~ '^[0-6]$'
           or coalesce(d ->> 'opens_at', '') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
           or coalesce(d ->> 'closes_at', '') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$')
     or (select count(distinct d ->> 'weekday') from jsonb_array_elements(p_hours) as d) <> jsonb_array_length(p_hours) then
    raise exception 'INVALID_HOURS' using errcode = '22023';
  end if;

  -- Dois salvamentos ao mesmo tempo no mesmo local: um espera o outro.
  perform pg_advisory_xact_lock(hashtextextended('hours:' || p_venue_id::text, 0));
  delete from public.venue_hours where venue_id = p_venue_id;
  insert into public.venue_hours (venue_id, weekday, opens_at, closes_at)
  select p_venue_id, (d ->> 'weekday')::smallint, (d ->> 'opens_at')::time, (d ->> 'closes_at')::time
    from jsonb_array_elements(p_hours) as d;
end;
$$;
revoke execute on function public.set_venue_hours(uuid, jsonb) from public, anon;
grant execute on function public.set_venue_hours(uuid, jsonb) to authenticated;
