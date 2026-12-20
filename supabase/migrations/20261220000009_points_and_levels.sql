-- Etapa 8: pontos por check-in e níveis.
-- Tudo CONFIGURÁVEL por tabela (o usuário vai ajustar os números depois):
--   * game_settings.points_per_checkin = pontos por post válido;
--   * levels = a partir de quantos pontos cada nível começa (e o nome).
-- Os pontos são dados pelo servidor (gatilho em posts); o app só lê.

create table public.game_settings (
  key         text primary key,
  value       integer not null,
  description text not null
);

insert into public.game_settings (key, value, description) values
  ('points_per_checkin', 10, 'Pontos ganhos a cada post "tá rolando" válido');

create table public.levels (
  level      integer primary key check (level >= 1),
  min_points integer not null unique check (min_points >= 0),
  name       text not null
);

-- Valores provisórios (o usuário vai rever).
insert into public.levels (level, min_points, name) values
  (1,    0, 'Novato da noite'),
  (2,   50, 'Rolezeiro'),
  (3,  150, 'Figurinha carimbada'),
  (4,  300, 'Dono do rolê'),
  (5,  500, 'Lenda da noite'),
  (6,  800, 'Inimigo do fim'),
  (7, 1200, 'Patrimônio de BH');

alter table public.game_settings enable row level security;
alter table public.levels enable row level security;
create policy "game_settings: leitura pública" on public.game_settings for select to anon, authenticated using (true);
create policy "levels: leitura pública" on public.levels for select to anon, authenticated using (true);
revoke insert, update, delete on public.game_settings, public.levels from anon, authenticated;

-- Nível de quem tem X pontos = maior nível cujo mínimo já foi alcançado.
create function public.level_for_points(p_points integer)
returns integer
language sql
stable
set search_path = ''
as $$
  select coalesce(max(level), 1) from public.levels where min_points <= p_points;
$$;

-- A cada post criado, soma os pontos e recalcula o nível do autor.
create function public.award_checkin_points()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_points integer;
begin
  select value into v_points from public.game_settings where key = 'points_per_checkin';
  update public.profiles
     set points = points + coalesce(v_points, 0),
         level  = public.level_for_points(points + coalesce(v_points, 0))
   where id = new.user_id;
  return new;
end;
$$;

revoke execute on function public.award_checkin_points() from public, anon, authenticated;

create trigger on_post_created_award_points
  after insert on public.posts
  for each row execute function public.award_checkin_points();

-- Recalcula quem já tinha posts antes desta etapa.
update public.profiles p
   set points = sub.total,
       level  = public.level_for_points(sub.total)
  from (
    select pr.id, count(po.id)::integer * (select value from public.game_settings where key = 'points_per_checkin') as total
    from public.profiles pr
    left join public.posts po on po.user_id = pr.id
    group by pr.id
  ) sub
 where sub.id = p.id;
