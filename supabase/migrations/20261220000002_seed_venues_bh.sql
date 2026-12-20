-- Etapa 3: locais FICTÍCIOS em bairros reais de Belo Horizonte.
insert into public.venues (name, category, neighborhood, address, latitude, longitude) values
  ('Lua Roxa Club',        'balada', 'Savassi',      'Rua Pernambuco, 1200',       -19.9389, -43.9346),
  ('Boteco do Mineirinho', 'boteco', 'Santa Tereza', 'Rua Mármore, 350',           -19.9175, -43.9190),
  ('Sereno Bar',           'bar',    'Lourdes',      'Rua Curitiba, 2000',         -19.9335, -43.9455),
  ('Varanda Funcionários', 'bar',    'Funcionários', 'Rua Alagoas, 800',           -19.9330, -43.9310),
  ('Porão 31',             'balada', 'Centro',       'Rua da Bahia, 900',          -19.9230, -43.9370),
  ('Pé de Serra',          'boteco', 'Santa Tereza', 'Rua Salinas, 1500',          -19.9155, -43.9160),
  ('Esquina de Lourdes',   'bar',    'Lourdes',      'Rua Marília de Dirceu, 150', -19.9320, -43.9430),
  ('Galpão Noturno',       'balada', 'Centro',       'Avenida Afonso Pena, 700',   -19.9200, -43.9380)
on conflict (name, address) do nothing;
