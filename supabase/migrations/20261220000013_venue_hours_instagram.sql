-- Horário de funcionamento e Instagram dos locais.

-- @ do Instagram (sem o "@"). Fica vazio nos locais fictícios de exemplo:
-- inventar um @ poderia apontar para a conta real de outra pessoa.
alter table public.venues
  add column instagram text check (instagram ~ '^[A-Za-z0-9._]{1,30}$');

-- Um intervalo por dia de abertura (horário de BH).
-- weekday: 0 = domingo ... 6 = sábado (dia em que ABRE).
-- closes_at <= opens_at significa que fecha no dia seguinte (ex.: 23:00 → 05:00).
create table public.venue_hours (
  venue_id  uuid not null references public.venues (id) on delete cascade,
  weekday   smallint not null check (weekday between 0 and 6),
  opens_at  time not null,
  closes_at time not null,
  primary key (venue_id, weekday)
);

alter table public.venue_hours enable row level security;

create policy "venue_hours: leitura pública"
  on public.venue_hours for select
  to anon, authenticated
  using (true);

revoke all on public.venue_hours from anon, authenticated;
grant select on public.venue_hours to anon, authenticated;

-- Horários de exemplo (fictícios) por categoria.
insert into public.venue_hours (venue_id, weekday, opens_at, closes_at)
select v.id, h.weekday, h.opens_at, h.closes_at
  from public.venues v
  join (values
    -- bar: terça a sábado 18h-1h, domingo 16h-23h
    ('bar', 2, time '18:00', time '01:00'), ('bar', 3, '18:00', '01:00'), ('bar', 4, '18:00', '01:00'),
    ('bar', 5, '18:00', '01:00'), ('bar', 6, '18:00', '01:00'), ('bar', 0, '16:00', '23:00'),
    -- balada: quinta a sábado 23h-5h
    ('balada', 4, '23:00', '05:00'), ('balada', 5, '23:00', '05:00'), ('balada', 6, '23:00', '05:00'),
    -- boteco: segunda a sábado 17h-0h, domingo 11h-18h
    ('boteco', 1, '17:00', '00:00'), ('boteco', 2, '17:00', '00:00'), ('boteco', 3, '17:00', '00:00'),
    ('boteco', 4, '17:00', '00:00'), ('boteco', 5, '17:00', '00:00'), ('boteco', 6, '17:00', '00:00'),
    ('boteco', 0, '11:00', '18:00'),
    -- pub: terça a domingo 17h-1h
    ('pub', 2, '17:00', '01:00'), ('pub', 3, '17:00', '01:00'), ('pub', 4, '17:00', '01:00'),
    ('pub', 5, '17:00', '01:00'), ('pub', 6, '17:00', '01:00'), ('pub', 0, '17:00', '01:00'),
    -- casa de shows: sexta e sábado 21h-3h
    ('show', 5, '21:00', '03:00'), ('show', 6, '21:00', '03:00')
  ) as h(category, weekday, opens_at, closes_at)
    on v.category::text = h.category;
