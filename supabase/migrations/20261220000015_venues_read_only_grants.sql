-- Locais: o app só lê (a RLS já barrava escrita; agora a permissão também).
revoke all on public.venues from anon, authenticated;
grant select on public.venues to anon, authenticated;
