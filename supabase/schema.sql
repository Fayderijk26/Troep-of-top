-- Troep of Top: database, toegangsregels en opslag voor Supabase.
-- Plak dit in één keer in de SQL Editor van je Supabase-project en klik op Run.
-- Alleen voor een lege database. Voer daarna v2.sql uit. Niet herhalen na V2.

create extension if not exists pgcrypto with schema extensions;

-- ---------- Tabellen ----------
create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 40),
  created_by uuid not null default auth.uid() references auth.users on delete set null,
  reviewer_id uuid references auth.users on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.group_codes (
  group_id uuid primary key references public.groups on delete cascade,
  invite_code text not null unique,
  reviewer_code text not null unique
);

create table if not exists public.members (
  group_id uuid not null references public.groups on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  name text not null check (char_length(name) between 1 and 30),
  joined_at timestamptz not null default now(),
  seen_v timestamptz not null default now(),
  seen_n timestamptz not null default now(),
  primary key (group_id, user_id)
);

create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups on delete cascade,
  by uuid not null default auth.uid(),
  photos text[] not null default '{}',
  thumb text,
  question text not null default '' check (char_length(question) <= 200),
  created_at timestamptz not null default now(),
  verdict text check (verdict in ('keep','toss')),
  comment text not null default '' check (char_length(comment) <= 500),
  verdict_at timestamptz,
  verdict_by uuid,
  changed_at timestamptz,
  gone boolean not null default false,
  gone_at timestamptz,
  gone_by uuid
);
create index if not exists items_group_idx on public.items (group_id, created_at);

create table if not exists public.push_subs (
  endpoint text primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  sub jsonb not null,
  created_at timestamptz not null default now()
);

-- ---------- Hulpfuncties ----------
create or replace function public.is_member(g uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from members where group_id = g and user_id = auth.uid());
$$;

create or replace function public.is_reviewer(g uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from groups where id = g and reviewer_id = auth.uid());
$$;

create or replace function public.new_code() returns text
language sql volatile as $$
  select string_agg(substr('abcdefghjkmnpqrstuvwxyz23456789', (get_byte(extensions.gen_random_bytes(1), 0) % 31) + 1, 1), '')
  from generate_series(1, 10);
$$;

-- Groep maken: maakt groep, codes en jouw lidmaatschap in één keer.
create or replace function public.create_group(p_name text, p_my_name text, p_reviewer boolean)
returns uuid language plpgsql security definer set search_path = public as $$
declare g uuid;
begin
  if auth.uid() is null then raise exception 'niet ingelogd'; end if;
  insert into groups (name, created_by, reviewer_id)
  values (trim(p_name), auth.uid(), case when p_reviewer then auth.uid() end)
  returning id into g;
  insert into group_codes (group_id, invite_code, reviewer_code) values (g, new_code(), new_code());
  insert into members (group_id, user_id, name) values (g, auth.uid(), trim(p_my_name));
  return g;
end $$;

-- Uitnodiging bekijken voordat je meedoet.
create or replace function public.peek_invite(p_code text)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'group_id', g.id,
    'name', g.name,
    'as_reviewer', c.reviewer_code = p_code,
    'reviewer_name', (select m.name from members m where m.group_id = g.id and m.user_id = g.reviewer_id),
    'member', exists (select 1 from members m where m.group_id = g.id and m.user_id = auth.uid())
  )
  from group_codes c join groups g on g.id = c.group_id
  where c.invite_code = p_code or c.reviewer_code = p_code;
$$;

-- Meedoen via een uitnodigingscode. De beslis-code maakt je beoordelaar.
create or replace function public.join_group(p_code text, p_name text)
returns json language plpgsql security definer set search_path = public as $$
declare c group_codes; rev boolean;
begin
  if auth.uid() is null then raise exception 'niet ingelogd'; end if;
  select * into c from group_codes where invite_code = p_code or reviewer_code = p_code;
  if not found then raise exception 'onbekende uitnodiging'; end if;
  rev := c.reviewer_code = p_code;
  insert into members (group_id, user_id, name) values (c.group_id, auth.uid(), trim(p_name))
  on conflict (group_id, user_id) do update set name = excluded.name;
  if rev then update groups set reviewer_id = auth.uid() where id = c.group_id; end if;
  return json_build_object('group_id', c.group_id, 'reviewer', rev);
end $$;

-- Uitnodigingslinks: iedereen in de groep krijgt de foto-link, alleen de maker de beslis-link.
create or replace function public.invite_codes(p_group uuid)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'invite', c.invite_code,
    'reviewer', case when g.created_by = auth.uid() then c.reviewer_code end
  )
  from group_codes c join groups g on g.id = c.group_id
  where c.group_id = p_group and is_member(p_group);
$$;

-- Oordeel geven, wijzigen of terugdraaien: alleen de beoordelaar.
create or replace function public.set_verdict(p_item uuid, p_verdict text, p_comment text)
returns void language plpgsql security definer set search_path = public as $$
declare it items;
begin
  select * into it from items where id = p_item;
  if not found or not is_reviewer(it.group_id) then raise exception 'geen toegang'; end if;
  if p_verdict is not null and p_verdict not in ('keep','toss') then raise exception 'ongeldig oordeel'; end if;
  update items set
    verdict = p_verdict,
    comment = coalesce(left(p_comment, 500), ''),
    verdict_at = case when p_verdict is null then null else now() end,
    verdict_by = case when p_verdict is null then null else auth.uid() end,
    changed_at = case
      when p_verdict is null then null
      when it.verdict is not null and (it.verdict is distinct from p_verdict or it.comment is distinct from coalesce(p_comment, '')) then now()
      else it.changed_at end
  where id = p_item;
end $$;

-- ---------- Toegangsregels (RLS) ----------
alter table public.groups enable row level security;
alter table public.group_codes enable row level security;
alter table public.members enable row level security;
alter table public.items enable row level security;
alter table public.push_subs enable row level security;

drop policy if exists "leden lezen groep" on public.groups;
create policy "leden lezen groep" on public.groups for select using (is_member(id));
drop policy if exists "maker wijzigt groep" on public.groups;
create policy "maker wijzigt groep" on public.groups for update using (created_by = auth.uid()) with check (created_by = auth.uid());
drop policy if exists "maker verwijdert groep" on public.groups;
create policy "maker verwijdert groep" on public.groups for delete using (created_by = auth.uid());
-- group_codes: geen policies, alleen bereikbaar via de functies hierboven.

drop policy if exists "leden lezen leden" on public.members;
create policy "leden lezen leden" on public.members for select using (is_member(group_id));
drop policy if exists "eigen lidmaatschap wijzigen" on public.members;
create policy "eigen lidmaatschap wijzigen" on public.members for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "groep verlaten" on public.members;
create policy "groep verlaten" on public.members for delete using (user_id = auth.uid());

drop policy if exists "leden lezen spullen" on public.items;
create policy "leden lezen spullen" on public.items for select using (is_member(group_id));
drop policy if exists "leden voegen toe" on public.items;
create policy "leden voegen toe" on public.items for insert with check (is_member(group_id) and by = auth.uid() and verdict is null);
drop policy if exists "leden vinken af" on public.items;
create policy "leden vinken af" on public.items for update using (is_member(group_id)) with check (is_member(group_id));
drop policy if exists "eigen onbeoordeelde verwijderen" on public.items;
create policy "eigen onbeoordeelde verwijderen" on public.items for delete using (by = auth.uid() and verdict is null);

-- Gewone leden mogen bij spullen alleen "is weg" aanpassen; oordelen gaan via set_verdict.
revoke update on public.items from anon, authenticated;
grant update (gone, gone_at, gone_by) on public.items to authenticated;
revoke update on public.members from anon, authenticated;
grant update (name, seen_v, seen_n) on public.members to authenticated;
revoke update on public.groups from anon, authenticated;
grant update (name, reviewer_id) on public.groups to authenticated;

drop policy if exists "eigen push" on public.push_subs;
create policy "eigen push" on public.push_subs for all using (user_id = auth.uid()) with check (user_id = auth.uid());

grant execute on function public.create_group(text, text, boolean) to authenticated;
grant execute on function public.peek_invite(text) to authenticated;
grant execute on function public.join_group(text, text) to authenticated;
grant execute on function public.invite_codes(uuid) to authenticated;
grant execute on function public.set_verdict(uuid, text, text) to authenticated;
revoke execute on function public.new_code() from anon, authenticated, public;

-- ---------- Live bijwerken ----------
do $$ begin
  begin alter publication supabase_realtime add table public.items; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.members; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.groups; exception when duplicate_object then null; end;
end $$;
alter table public.items replica identity full;

-- ---------- Foto-opslag ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 2097152, array['image/jpeg','image/webp','image/png'])
on conflict (id) do update set public = false, file_size_limit = 2097152, allowed_mime_types = array['image/jpeg','image/webp','image/png'];

drop policy if exists "leden uploaden foto's" on storage.objects;
create policy "leden uploaden foto's" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and public.is_member(((storage.foldername(name))[1])::uuid));
drop policy if exists "eigen foto's verwijderen" on storage.objects;
create policy "eigen foto's verwijderen" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and owner_id = auth.uid()::text);

-- ---------- Wakker houden ----------
-- De GitHub-taak roept deze functie elke paar dagen aan, zodat het gratis project niet pauzeert.
create or replace function public.ping() returns text language sql stable as $$ select 'ok'::text $$;
grant execute on function public.ping() to anon, authenticated;
