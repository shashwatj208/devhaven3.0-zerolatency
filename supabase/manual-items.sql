-- Run once in Supabase SQL Editor on the project you intend to upgrade.
-- Additive migration; preserves existing items and backfills added_at from received_at.
begin;
alter table public.items add column if not exists venue text;
alter table public.items add column if not exists added_at timestamptz;
update public.items set added_at=received_at where added_at is null;
alter table public.items alter column added_at set default now();
alter table public.preferences add column if not exists venue_override text;
alter table public.items drop constraint if exists items_source_check;
alter table public.items add constraint items_source_check check (source in ('demo','gmail','manual'));

create table if not exists public.deleted_items (
 user_id uuid not null references auth.users(id) on delete cascade,
 source_id text not null,
 primary key(user_id,source_id)
);
alter table public.deleted_items enable row level security;
revoke all on public.deleted_items from public, anon, authenticated;
grant select,insert on public.deleted_items to authenticated;
drop policy if exists "own deleted items" on public.deleted_items;
create policy "own deleted items" on public.deleted_items for all to authenticated
 using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);

-- Prevent an old or concurrent Gmail upsert from re-creating a deleted item.
create or replace function public.synq_skip_deleted_insert() returns trigger
 language plpgsql security invoker set search_path = '' as $$
begin
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.user_id::text || ':' || new.source_id,0));
 if exists(select 1 from public.deleted_items d where d.user_id=new.user_id and d.source_id=new.source_id) then
  return null;
 end if;
 return new;
end;
$$;
revoke all on function public.synq_skip_deleted_insert() from public, anon, authenticated;
drop trigger if exists synq_skip_deleted_insert on public.items;
create trigger synq_skip_deleted_insert before insert on public.items
 for each row execute function public.synq_skip_deleted_insert();

drop function if exists public.synq_create_manual_item(text,text,text,date,text);
create or replace function public.synq_create_manual_item(p_source_id text,p_title text,p_category text,p_date date,p_status text,p_venue text default null)
 returns void language plpgsql security invoker set search_path = '' as $$
declare uid uuid:=auth.uid();
begin
 if uid is null then raise exception 'Sign in first'; end if;
 if p_source_id is null or p_source_id !~ '^manual:[a-zA-Z0-9-]{1,100}$'
 or p_title is null or char_length(trim(p_title)) not between 1 and 180
 or p_category is null or p_category not in ('opportunity','academic')
 or char_length(coalesce(p_venue,''))>120
 or p_date is null or p_status is null or p_status not in ('new','interested','registered','participated','completed','ignored')
 then raise exception 'Invalid manual item'; end if;
 insert into public.items(user_id,source_id,source,source_email_id,title,category,event_date,due_date,received_at,venue)
 values(uid,p_source_id,'manual','manual',trim(p_title),p_category,
 case when p_category='opportunity' then p_date end,
 case when p_category='academic' then p_date end,now(),nullif(trim(p_venue),''));
 insert into public.preferences(user_id,source_id,status) values(uid,p_source_id,p_status);
end;
$$;
revoke all on function public.synq_create_manual_item(text,text,text,date,text,text) from public, anon, authenticated;
grant execute on function public.synq_create_manual_item(text,text,text,date,text,text) to authenticated;

create or replace function public.synq_delete_item(p_source_id text)
 returns void language plpgsql security invoker set search_path = '' as $$
declare uid uuid:=auth.uid();
begin
 if uid is null then raise exception 'Sign in first'; end if;
 if p_source_id is null then raise exception 'Missing item'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(uid::text || ':' || p_source_id,0));
 if exists(select 1 from public.items i where i.user_id=uid and i.source_id=p_source_id) then
  insert into public.deleted_items(user_id,source_id) values(uid,p_source_id) on conflict do nothing;
  delete from public.items where user_id=uid and source_id=p_source_id;
 end if;
end;
$$;
revoke all on function public.synq_delete_item(text) from public, anon, authenticated;
grant execute on function public.synq_delete_item(text) to authenticated;
commit;
