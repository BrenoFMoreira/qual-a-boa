-- Só dá para postar com o local ABERTO (pedido do usuário em 2026-12-20).
-- Vale para todo mundo, inclusive a conta de teste (is_tester só pula os 100 m).

-- O local está aberto neste momento? Sem nenhum horário cadastrado = não
-- sabemos, então não bloqueia. Fecha "antes ou igual" a que abre = vira a madrugada.
create function private.is_venue_open(p_venue_id uuid, p_at timestamptz)
returns boolean
language sql
stable
set search_path = ''
as $$
  with agora as (
    select extract(dow from p_at at time zone 'America/Sao_Paulo')::integer as dia,
           (p_at at time zone 'America/Sao_Paulo')::time as hora
  )
  select not exists (select 1 from public.venue_hours where venue_id = p_venue_id)
      or exists (
        select 1
          from public.venue_hours h, agora a
         where h.venue_id = p_venue_id
           and (
             -- abriu hoje
             (h.weekday = a.dia and a.hora >= h.opens_at
              and (h.closes_at <= h.opens_at or a.hora < h.closes_at))
             -- abriu ontem e ainda não fechou
             or (h.weekday = (a.dia + 6) % 7 and h.closes_at <= h.opens_at and a.hora < h.closes_at)
           )
      );
$$;

revoke execute on function private.is_venue_open(uuid, timestamptz) from public, anon, authenticated;

create or replace function public.create_post(p_venue_id uuid, p_vibe smallint,
                                   p_latitude double precision, p_longitude double precision,
                                   p_comment text default null)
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
  if not found then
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
