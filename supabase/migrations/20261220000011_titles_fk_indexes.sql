-- Índices das chaves estrangeiras novas (sugestão do advisor de desempenho).
create index profiles_selected_title_idx on public.profiles (selected_title_id);
create index user_titles_title_idx on public.user_titles (title_id);
