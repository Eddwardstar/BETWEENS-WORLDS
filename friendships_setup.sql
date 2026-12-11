-- BETWEEN WORLDS | Amizades reais
-- Execute depois de supabase_setup.sql no SQL Editor do Supabase.

-- Os únicos dados públicos de perfil nesta versão são id e nome de exibição.
drop policy if exists "profiles_select_own" on public.profiles;
drop policy if exists "profiles_select_authenticated_discovery" on public.profiles;
create policy "profiles_select_authenticated_discovery"
on public.profiles for select to authenticated
using (auth.uid() is not null);
grant select on public.profiles to authenticated;

create table if not exists public.friend_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references auth.users(id) on delete cascade,
  addressee_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','declined','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint friend_request_not_self check (requester_id <> addressee_id)
);
create index if not exists friend_requests_requester_idx on public.friend_requests(requester_id, status);
create index if not exists friend_requests_addressee_idx on public.friend_requests(addressee_id, status);
alter table public.friend_requests enable row level security;
drop policy if exists "friend_requests_participant_read" on public.friend_requests;
create policy "friend_requests_participant_read"
on public.friend_requests for select to authenticated
using (auth.uid() = requester_id or auth.uid() = addressee_id);
grant select on public.friend_requests to authenticated;

create or replace function public.send_friend_request(target_user uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); reverse_id uuid;
begin
  if me is null then raise exception 'Entre na sua conta primeiro.'; end if;
  if target_user is null or target_user = me then raise exception 'Você não pode adicionar sua própria conta.'; end if;
  if not exists (select 1 from public.profiles where id = target_user) then raise exception 'Perfil não encontrado.'; end if;
  if exists (select 1 from public.friend_requests where status = 'accepted' and ((requester_id = me and addressee_id = target_user) or (requester_id = target_user and addressee_id = me))) then
    return 'already_friends';
  end if;
  select id into reverse_id from public.friend_requests where requester_id = target_user and addressee_id = me and status = 'pending' limit 1;
  if reverse_id is not null then
    update public.friend_requests set status = 'accepted', updated_at = now() where id = reverse_id;
    return 'accepted_reverse_request';
  end if;
  if exists (select 1 from public.friend_requests where requester_id = me and addressee_id = target_user and status = 'pending') then return 'already_pending'; end if;
  insert into public.friend_requests(requester_id, addressee_id) values (me, target_user);
  return 'sent';
end; $$;

create or replace function public.respond_friend_request(request_id uuid, accept_request boolean)
returns text language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Entre na sua conta primeiro.'; end if;
  update public.friend_requests set status = case when accept_request then 'accepted' else 'declined' end, updated_at = now()
  where id = request_id and addressee_id = auth.uid() and status = 'pending';
  if not found then raise exception 'Solicitação não encontrada ou já respondida.'; end if;
  return case when accept_request then 'accepted' else 'declined' end;
end; $$;

create or replace function public.cancel_friend_request(request_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Entre na sua conta primeiro.'; end if;
  update public.friend_requests set status = 'cancelled', updated_at = now()
  where id = request_id and requester_id = auth.uid() and status = 'pending';
  if not found then raise exception 'Solicitação não encontrada.'; end if;
end; $$;

create or replace function public.remove_friend(friend_user uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Entre na sua conta primeiro.'; end if;
  delete from public.friend_requests where status = 'accepted'
    and ((requester_id = auth.uid() and addressee_id = friend_user) or (requester_id = friend_user and addressee_id = auth.uid()));
  if not found then raise exception 'Amizade não encontrada.'; end if;
end; $$;

grant execute on function public.send_friend_request(uuid) to authenticated;
grant execute on function public.respond_friend_request(uuid, boolean) to authenticated;
grant execute on function public.cancel_friend_request(uuid) to authenticated;
grant execute on function public.remove_friend(uuid) to authenticated;
