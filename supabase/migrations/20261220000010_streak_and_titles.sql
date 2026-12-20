-- Etapa 9: streak semanal + títulos desbloqueáveis.
-- Tudo configurável em tabelas (o usuário vai mudar conquistas e números depois).
-- Fuso de referência das semanas e horários: America/Sao_Paulo.

---------------------------------------------------------------- streak
-- Semana (segunda-feira) do último check-in; o servidor atualiza a cada post.
alter table public.profiles add column last_checkin_week date;

-- Streak "valendo agora": se a pessoa não postou nesta semana nem na
-- anterior, a sequência quebrou e aparece 0. Vira um campo calculado
-- na API (select "current_streak" em profiles).
create function public.current_streak(p public.profiles)
returns integer
language sql
stable
set search_path = ''
as $$
  select case
    when p.last_checkin_week is not null
     and p.last_checkin_week >= date_trunc('week', now() at time zone 'America/Sao_Paulo')::date - 7
    then p.streak_weeks
    else 0
  end;
$$;

---------------------------------------------------------------- títulos
-- rule_type:
--   level            → chegar ao nível rule_value
--   distinct_venues  → check-in em rule_value lugares diferentes (qualquer categoria)
--   streak           → streak de rule_value semanas
--   late_checkin     → post entre rule_value h e 6 h (horário de BH)
--   reserved         → vaga de título secreto ainda sem regra (nunca desbloqueia)
create table public.titles (
  id          text primary key check (id ~ '^[a-z0-9-]{2,40}$'),
  name        text not null,
  description text not null,
  secret      boolean not null default false,
  rule_type   text not null check (rule_type in ('level', 'distinct_venues', 'streak', 'late_checkin', 'reserved')),
  rule_value  integer not null default 0,
  sort_order  integer not null default 0
);

-- Provisórios (o usuário vai rever). Secretos: vagas reservadas.
insert into public.titles (id, name, description, secret, rule_type, rule_value, sort_order) values
  ('rainha-baladeira', 'Rainha baladeira', 'Fez check-in em 5 lugares diferentes', false, 'distinct_venues', 5, 10),
  ('rei-da-noite',     'Rei da noite',     'Chegou ao nível 3',                    false, 'level',           3, 20),
  ('inimigo-do-fim',   'Inimigo do fim',   'Fez check-in depois das 3h',           false, 'late_checkin',    3, 30),
  ('fiel-ao-role',     'Fiel ao rolê',     'Manteve 4 semanas seguidas de check-in', false, 'streak',        4, 40),
  ('secreto-1',        'Título secreto 1', 'Reservado: easter egg a definir',      true,  'reserved',        0, 90),
  ('secreto-2',        'Título secreto 2', 'Reservado: easter egg a definir',      true,  'reserved',        0, 91);

create table public.user_titles (
  user_id     uuid not null references public.profiles (id) on delete cascade,
  title_id    text not null references public.titles (id) on delete cascade,
  unlocked_at timestamptz not null default now(),
  primary key (user_id, title_id)
);

alter table public.titles enable row level security;
alter table public.user_titles enable row level security;

-- Título secreto só "existe" para quem já desbloqueou (não estraga a surpresa).
create policy "titles: públicos ou já desbloqueados"
  on public.titles for select
  to anon, authenticated
  using (
    not secret
    or exists (select 1 from public.user_titles ut
               where ut.title_id = titles.id and ut.user_id = (select auth.uid()))
  );

create policy "user_titles: leitura pública"
  on public.user_titles for select
  to anon, authenticated
  using (true);

revoke insert, update, delete on public.titles, public.user_titles from anon, authenticated;

-- O título exibido precisa existir no catálogo...
update public.profiles set selected_title_id = null
 where selected_title_id is not null
   and selected_title_id not in (select id from public.titles);
alter table public.profiles
  add constraint profiles_selected_title_fk foreign key (selected_title_id)
  references public.titles (id) on delete set null;

-- ...e só pode ser trocado pela função select_title (que confere o desbloqueio).
revoke update (selected_title_id) on public.profiles from authenticated;

---------------------------------------------------------------- funções
-- Confere todas as regras e grava os títulos novos do usuário.
create function public.evaluate_titles(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_level   integer;
  v_streak  integer;
  v_venues  integer;
  v_latest  integer; -- hora (0-23, BH) mais "tardia" entre 0h e 5h59; null se nunca
begin
  select level, streak_weeks into v_level, v_streak from public.profiles where id = p_user_id;
  select count(distinct venue_id) into v_venues from public.posts where user_id = p_user_id;
  select max(extract(hour from created_at at time zone 'America/Sao_Paulo'))::integer into v_latest
    from public.posts
   where user_id = p_user_id
     and extract(hour from created_at at time zone 'America/Sao_Paulo') < 6;

  insert into public.user_titles (user_id, title_id)
  select p_user_id, t.id
    from public.titles t
   where (t.rule_type = 'level'           and v_level  >= t.rule_value)
      or (t.rule_type = 'distinct_venues' and v_venues >= t.rule_value)
      or (t.rule_type = 'streak'          and v_streak >= t.rule_value)
      or (t.rule_type = 'late_checkin'    and v_latest is not null and v_latest >= t.rule_value)
  on conflict do nothing;
end;
$$;

-- Depois de cada post (roda após o gatilho de pontos: ordem alfabética).
create function public.update_streak_and_titles()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_week date := date_trunc('week', new.created_at at time zone 'America/Sao_Paulo')::date;
begin
  update public.profiles
     set streak_weeks = case
           when last_checkin_week = v_week     then streak_weeks       -- mesma semana
           when last_checkin_week = v_week - 7 then streak_weeks + 1   -- semana seguinte
           else 1                                                      -- começou/recomeçou
         end,
         last_checkin_week = v_week
   where id = new.user_id;

  perform public.evaluate_titles(new.user_id);
  return new;
end;
$$;

create trigger on_post_created_update_streak_titles
  after insert on public.posts
  for each row execute function public.update_streak_and_titles();

-- Trocar o título exibido (null = nenhum). Só aceita título desbloqueado.
create function public.select_title(p_title_id text)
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
  if p_title_id is not null and not exists (
       select 1 from public.user_titles where user_id = v_user_id and title_id = p_title_id) then
    raise exception 'TITLE_LOCKED' using errcode = 'P0001';
  end if;
  update public.profiles set selected_title_id = p_title_id where id = v_user_id;
end;
$$;

revoke execute on function public.evaluate_titles(uuid) from public, anon, authenticated;
revoke execute on function public.update_streak_and_titles() from public, anon, authenticated;
revoke execute on function public.select_title(text) from public, anon;
grant execute on function public.select_title(text) to authenticated;

---------------------------------------------------------------- dados antigos
-- Recalcula streak e títulos de quem já tinha posts.
do $$
declare
  r      record;
  w      date;
  prev   date;
  streak integer;
begin
  for r in select id from public.profiles loop
    prev := null;
    streak := 0;
    for w in
      select distinct date_trunc('week', created_at at time zone 'America/Sao_Paulo')::date
        from public.posts where user_id = r.id order by 1
    loop
      if prev is not null and w = prev + 7 then streak := streak + 1; else streak := 1; end if;
      prev := w;
    end loop;
    update public.profiles set streak_weeks = streak, last_checkin_week = prev where id = r.id;
    perform public.evaluate_titles(r.id);
  end loop;
end;
$$;
