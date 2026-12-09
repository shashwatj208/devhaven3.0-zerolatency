create table if not exists public.items (
 user_id uuid not null references auth.users(id) on delete cascade,
 source_id text not null, source text not null check (source in ('demo','gmail')),
 source_email_id text not null, title text not null,
 category text not null check (category in ('opportunity','academic','announcement')),
 event_date date, registration_deadline date, due_date date,
 registration_text text, due_text text, registration_url text, details text,
 received_at timestamptz not null,
 primary key(user_id,source_id)
);
create table if not exists public.preferences (
 user_id uuid not null, source_id text not null,
 is_important boolean not null default false,
 status text not null default 'new' check(status in ('new','interested','registered','participated','completed','ignored')),
 primary key(user_id,source_id),
 foreign key(user_id,source_id) references public.items(user_id,source_id) on delete cascade
);
alter table public.items enable row level security;
alter table public.preferences enable row level security;
create policy "own items" on public.items for all to authenticated
 using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy "own preferences" on public.preferences for all to authenticated
 using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
grant select,insert,update,delete on public.items,public.preferences to authenticated;
