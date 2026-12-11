-- BETWEEN WORLDS | Mensagens privadas entre amigos
-- Execute depois de supabase_setup.sql e friendships_setup.sql.

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  receiver_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now(),
  constraint messages_not_self check (sender_id <> receiver_id)
);

create index if not exists messages_sender_created_idx
  on public.messages(sender_id, created_at desc);
create index if not exists messages_receiver_created_idx
  on public.messages(receiver_id, created_at desc);

alter table public.messages enable row level security;

drop policy if exists "messages_read_between_friends" on public.messages;
create policy "messages_read_between_friends"
on public.messages for select to authenticated
using (
  (auth.uid() = sender_id or auth.uid() = receiver_id)
  and exists (
    select 1 from public.friend_requests f
    where f.status = 'accepted'
      and ((f.requester_id = messages.sender_id and f.addressee_id = messages.receiver_id)
        or (f.requester_id = messages.receiver_id and f.addressee_id = messages.sender_id))
  )
);

drop policy if exists "messages_send_to_friends" on public.messages;
create policy "messages_send_to_friends"
on public.messages for insert to authenticated
with check (
  auth.uid() = sender_id
  and sender_id <> receiver_id
  and char_length(trim(body)) between 1 and 1000
  and exists (
    select 1 from public.friend_requests f
    where f.status = 'accepted'
      and ((f.requester_id = sender_id and f.addressee_id = receiver_id)
        or (f.requester_id = receiver_id and f.addressee_id = sender_id))
  )
);

grant select, insert on public.messages to authenticated;

-- Habilita Realtime para mensagens, sem falhar se já estiver habilitado.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'messages'
     ) then
    alter publication supabase_realtime add table public.messages;
  end if;
end $$;
