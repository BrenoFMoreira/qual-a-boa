-- Etapa 3: tabela de locais (bares, baladas e botecos).
-- Os locais são cadastrados por nós (seed); o app só LÊ.

create type public.venue_category as enum ('bar', 'balada', 'boteco');

create table public.venues (
  id           uuid primary key default gen_random_uuid(),
  name         text not null check (char_length(name) between 2 and 80),
  category     public.venue_category not null,
  neighborhood text not null,
  address      text not null,
  latitude     double precision not null check (latitude between -90 and 90),
  longitude    double precision not null check (longitude between -180 and 180),
  created_at   timestamptz not null default now(),
  unique (name, address)
);

comment on table public.venues is 'Locais da noite exibidos no app (seed mantido pela equipe).';

-- RLS: sem política de escrita = ninguém do app insere/edita/apaga.
alter table public.venues enable row level security;

create policy "venues: leitura pública"
  on public.venues for select
  to anon, authenticated
  using (true);
