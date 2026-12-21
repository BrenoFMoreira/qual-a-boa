-- Post de pessoa mede como o rolê está de verdade. Conta de estabelecimento não
-- posta de graça: terá o story pago, identificado como publicidade.
create function private.block_venue_account_posts()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.profiles where id = new.user_id and account_type = 'venue') then
    raise exception 'VENUE_ACCOUNT_CANNOT_POST' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
revoke execute on function private.block_venue_account_posts() from public, anon, authenticated;

create trigger posts_block_venue_accounts
  before insert on public.posts
  for each row execute function private.block_venue_account_posts();
