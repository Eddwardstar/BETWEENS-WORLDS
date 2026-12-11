-- BETWEEN WORLDS | Notificações, música, criadores e métricas
-- Execute DEPOIS de supabase_setup.sql, friendships_setup.sql e messages_setup.sql.

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  kind text not null check (kind in ('friend_request','message','system')),
  title text not null check (char_length(title) between 1 and 120),
  body text not null default '' check (char_length(body) <= 240),
  related_id uuid,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_created_idx on public.notifications(user_id, created_at desc);
alter table public.notifications enable row level security;
drop policy if exists notifications_read_own on public.notifications;
create policy notifications_read_own on public.notifications for select to authenticated using (auth.uid() = user_id);
drop policy if exists notifications_update_own on public.notifications;
create policy notifications_update_own on public.notifications for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, update on public.notifications to authenticated;

create or replace function public.bw_notify_friend_request()
returns trigger language plpgsql security definer set search_path = '' as $$
declare actor_name text;
begin
  if new.status = 'pending' and (tg_op = 'INSERT' or old.status is distinct from new.status) then
    select display_name into actor_name from public.profiles where id = new.requester_id;
    insert into public.notifications(user_id, actor_id, kind, title, body, related_id)
    values(new.addressee_id,new.requester_id,'friend_request','Nova solicitação de amizade',coalesce(actor_name,'Alguém') || ' quer adicionar você.',new.id);
  end if;
  return new;
end; $$;
drop trigger if exists bw_friend_request_notification on public.friend_requests;
create trigger bw_friend_request_notification after insert or update of status on public.friend_requests for each row execute function public.bw_notify_friend_request();

create or replace function public.bw_notify_message()
returns trigger language plpgsql security definer set search_path = '' as $$
declare actor_name text;
begin
  select display_name into actor_name from public.profiles where id = new.sender_id;
  insert into public.notifications(user_id, actor_id, kind, title, body, related_id)
  values(new.receiver_id,new.sender_id,'message','Nova mensagem',coalesce(actor_name,'Um amigo') || ' enviou uma mensagem.',new.id);
  return new;
end; $$;
drop trigger if exists bw_message_notification on public.messages;
create trigger bw_message_notification after insert on public.messages for each row execute function public.bw_notify_message();

create table if not exists public.playlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  created_at timestamptz not null default now()
);
create table if not exists public.playlist_tracks (
  id uuid primary key default gen_random_uuid(),
  playlist_id uuid not null references public.playlists(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 100),
  artist text not null default 'Artista independente' check (char_length(artist) <= 100),
  audio_url text not null check (audio_url ~* '^https://'),
  created_at timestamptz not null default now()
);
alter table public.playlists enable row level security;
alter table public.playlist_tracks enable row level security;
drop policy if exists playlists_owner_all on public.playlists;
create policy playlists_owner_all on public.playlists for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists playlist_tracks_owner_all on public.playlist_tracks;
create policy playlist_tracks_owner_all on public.playlist_tracks for all to authenticated using (exists(select 1 from public.playlists p where p.id = playlist_id and p.user_id = auth.uid())) with check (exists(select 1 from public.playlists p where p.id = playlist_id and p.user_id = auth.uid()));
grant select, insert, update, delete on public.playlists, public.playlist_tracks to authenticated;

create table if not exists public.creator_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  creator_name text not null default 'Criador' check (char_length(creator_name) between 1 and 60),
  bio text not null default '' check (char_length(bio) <= 240),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.creator_profiles enable row level security;
drop policy if exists creator_profiles_owner_all on public.creator_profiles;
create policy creator_profiles_owner_all on public.creator_profiles for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update on public.creator_profiles to authenticated;

-- Estrutura futura de métricas. O cliente ainda não registra visualizações reais do feed.
create table if not exists public.creator_events (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references auth.users(id) on delete cascade,
  event_type text not null check (event_type in ('post_created','like_received','view_recorded')),
  event_key text,
  created_at timestamptz not null default now()
);
create index if not exists creator_events_creator_date_idx on public.creator_events(creator_id, created_at desc);
alter table public.creator_events enable row level security;
drop policy if exists creator_events_read_own on public.creator_events;
create policy creator_events_read_own on public.creator_events for select to authenticated using (auth.uid() = creator_id);
grant select on public.creator_events to authenticated;
