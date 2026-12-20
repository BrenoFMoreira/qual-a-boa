-- Etapa 7: check-in com geolocalização.
-- create_post passa a receber a posição do celular e só aceita o post
-- a até 100 m do local. As coordenadas são usadas no cálculo e
-- DESCARTADAS: não existe coluna para guardá-las.

-- Conta de teste: pode postar de qualquer lugar (os locais de exemplo
-- são fictícios). Só o servidor liga isso; o app não consegue editar.
alter table public.profiles add column is_tester boolean not null default false;
comment on column public.profiles.is_tester is 'Pula a checagem de 100 m (desenvolvimento). Desligar antes de publicar.';

-- Distância em metros entre dois pontos (fórmula de haversine).
create function public.distance_meters(lat1 double precision, lon1 double precision,
                                       lat2 double precision, lon2 double precision)
returns double precision
language sql
immutable
set search_path = ''
as $$
  select 2 * 6371000 * asin(sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2)
    + cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lon2 - lon1) / 2), 2)
  ));
$$;

drop function public.create_post(uuid, smallint, text);

create function public.create_post(p_venue_id uuid, p_vibe smallint,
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

revoke execute on function public.create_post(uuid, smallint, double precision, double precision, text) from public, anon;
grant execute on function public.create_post(uuid, smallint, double precision, double precision, text) to authenticated;
