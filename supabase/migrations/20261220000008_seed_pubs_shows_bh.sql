-- Locais FICTÍCIOS das categorias novas, em bairros reais de BH.
insert into public.venues (name, category, neighborhood, address, latitude, longitude) values
  ('Cervejaria Serra Alta', 'pub',  'Savassi',      'Rua Antônio de Albuquerque, 600', -19.9372, -43.9365),
  ('Pub do Mineiro',        'pub',  'Funcionários', 'Rua Fernandes Tourinho, 450',     -19.9352, -43.9330),
  ('Arena Palco Vivo',      'show', 'Centro',       'Rua Guajajaras, 1100',            -19.9245, -43.9420),
  ('Casa do Samba Leste',   'show', 'Santa Tereza', 'Rua Divinópolis, 200',            -19.9168, -43.9205)
on conflict (name, address) do nothing;
