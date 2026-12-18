-- Eén keer uitvoeren op een V1-database, tegelijk met de V2-client.
begin;
alter table public.groups add column archived boolean not null default false,
  add column pending_reviewer uuid references auth.users on delete set null;
alter table public.items
  add column place text not null default '' check (length(place)<=100),
  add column request text not null default '' check (length(request)<=500),
  add column answer text not null default '' check (length(answer)<=500),
  add column revision int not null default 0,
  drop constraint items_verdict_check,
  add constraint items_verdict_check check (verdict in ('keep','toss','later','info'));

-- Alleen leden van een actieve groep schrijven. Alle statusovergangen gaan via item_action.
revoke update,delete on public.groups,public.items,public.members from public,anon,authenticated;
revoke update(name,reviewer_id) on public.groups from authenticated;
revoke update(gone,gone_at,gone_by) on public.items from authenticated;
revoke update(name,seen_n,seen_v) on public.members from authenticated;
grant select on public.groups,public.members,public.items to authenticated;
grant select,insert,update,delete on public.push_subs to authenticated;
grant update(name,seen_n,seen_v) on public.members to authenticated;
revoke insert on public.items from public,anon,authenticated;
grant insert(id,group_id,photos,thumb,question,place) on public.items to authenticated;
drop function public.set_verdict(uuid,text,text);
drop policy "leden voegen toe" on public.items;
create function public.active_member(g uuid) returns boolean language sql stable security definer
set search_path = public,pg_temp as $$
 select is_member(g) and exists(select from groups where id=g and not archived)
$$;
create policy "toevoegen in actieve groep" on public.items for insert to authenticated
with check (active_member(group_id) and by=auth.uid() and verdict is null and not gone
 and cardinality(photos)>0 and thumb like group_id::text||'/%'
 and array_to_string(photos,',') ~ ('^('||group_id::text||'/[a-z0-9-]+[.]jpg,)*'||group_id::text||'/[a-z0-9-]+[.]jpg$'));

update storage.buckets set public=false where id='photos';
drop policy "leden uploaden foto's" on storage.objects;
drop policy "eigen foto's verwijderen" on storage.objects;
create policy "groepsfoto lezen" on storage.objects for select to authenticated
 using (bucket_id='photos' and is_member(((storage.foldername(name))[1])::uuid));
create policy "groepsfoto toevoegen" on storage.objects for insert to authenticated
 with check (bucket_id='photos' and active_member(((storage.foldername(name))[1])::uuid));
create policy "losse uploads opruimen" on storage.objects for delete to authenticated
 using (bucket_id='photos' and owner_id=auth.uid()::text and is_member(((storage.foldername(name))[1])::uuid)
 and not exists(select from public.items i where storage.objects.name=i.thumb or storage.objects.name=any(i.photos)));

create function public.item_action(p_item uuid,p_revision int,p_action text,p_text text default '',p_photo text default null)
returns public.items language plpgsql security definer set search_path=public,pg_temp as $$
declare it public.items%rowtype; g public.groups%rowtype; u uuid:=auth.uid();
begin
 select * into g from groups where id=(select group_id from items where id=p_item) for share;
 if not found or g.archived or not is_member(g.id) then raise exception 'geen toegang'; end if;
 select * into it from items where id=p_item for update;
 if not found or it.revision is distinct from p_revision then raise exception 'verouderd'; end if;
 if p_action='delete' and it."by"=u and it.verdict is null and not it.gone then
   delete from items where id=p_item;
   return it;
 elsif p_action='restore' and it.gone then
   it.gone:=false; it.gone_at:=null; it.gone_by:=null;
 elsif it.gone then raise exception 'al opgeruimd';
 elsif p_action='gone' and it.verdict='toss' then
   it.gone:=true; it.gone_at:=now(); it.gone_by:=u;
 elsif p_action='answer' and it.verdict='info' then
   if coalesce(trim(p_text),'')='' and p_photo is null then raise exception 'antwoord ontbreekt'; end if;
   if p_photo is not null then
     if p_photo !~ ('^'||g.id::text||'/[a-z0-9-]+[.]jpg$') or not exists
      (select from storage.objects where bucket_id='photos' and name=p_photo and owner_id=u::text)
       then raise exception 'ongeldige foto'; end if;
     it.photos:=array_append(it.photos,p_photo);
   end if;
   it.answer:=coalesce(trim(p_text),''); it.verdict:=null; it.verdict_by:=null; it.verdict_at:=null;
 elsif g.reviewer_id=u and p_action in ('keep','toss','later','info','undo') then
   if p_action='info' then
     if coalesce(trim(p_text),'')='' then raise exception 'vraag ontbreekt'; end if;
     it.request:=trim(p_text); it.answer:='';
   end if;
   if it.verdict is not null then it.changed_at:=now(); end if;
   it.verdict:=nullif(p_action,'undo');
   it.comment:=case when p_action in ('info','undo') then '' else coalesce(p_text,'') end;
   it.verdict_by:=case when it.verdict is not null then u end;
   it.verdict_at:=case when it.verdict is not null then now() end;
   if p_action='undo' then it.changed_at:=null; end if;
 else raise exception 'geen toegang'; end if;
 update items set verdict=it.verdict,comment=it.comment,verdict_by=it.verdict_by,
   verdict_at=it.verdict_at,changed_at=it.changed_at,gone=it.gone,gone_at=it.gone_at,gone_by=it.gone_by,
   request=it.request,answer=it.answer,photos=it.photos,revision=it.revision+1
 where id=p_item returning * into it;
 return it;
end $$;

-- Verbruik een beslislink atomair. Alleen de beheerder kan het beslisrecht toewijzen.
update public.group_codes set reviewer_code=public.new_code();
create or replace function public.join_group(p_code text,p_name text)
returns json language plpgsql security definer set search_path=public,pg_temp as $$
declare c group_codes; g groups; rev boolean; u uuid:=auth.uid();
begin
 select * into g from groups where id=(select group_id from group_codes where p_code in (invite_code,reviewer_code)) for update;
 if not found or g.archived or u is null then raise exception 'onbekende uitnodiging'; end if;
 select * into c from group_codes where group_id=g.id and p_code in (invite_code,reviewer_code) for update;
 if not found then raise exception 'onbekende uitnodiging'; end if;
 rev:=c.reviewer_code=p_code;
 insert into members(group_id,user_id,name) values(g.id,u,trim(p_name))
 on conflict(group_id,user_id) do update set name=excluded.name;
 if rev then
   if g.pending_reviewer is not null then raise exception 'aanvraag in behandeling'; end if;
   update groups set pending_reviewer=u where id=g.id;
   update group_codes set reviewer_code=new_code() where group_id=g.id;
 end if;
 return json_build_object('group_id',g.id,'pending',rev);
end $$;

create table public.photo_cleanup (
  group_id uuid primary key,
  requested_by uuid not null,
  created_at timestamptz not null default now()
);
alter table public.photo_cleanup enable row level security;
revoke all on public.photo_cleanup from public,anon,authenticated;
grant select,delete on public.photo_cleanup to service_role;
grant select on public.photo_cleanup to authenticated;
create policy "eigen opruimtaken" on public.photo_cleanup for select to authenticated using(requested_by=auth.uid());

create function public.group_action(p_group uuid,p_action text,p_user uuid default null,p_name text default null)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare g groups; u uuid:=auth.uid();
begin
 select * into g from groups where id=p_group for update;
 if not found or not is_member(p_group) then raise exception 'geen toegang'; end if;
 if p_action='leave' and g.created_by<>u then p_user:=u;
 elsif g.created_by<>u then raise exception 'geen toegang'; end if;
 if p_action in ('remove','leave') and p_user<>g.created_by then
   delete from members where group_id=p_group and user_id=p_user;
   update groups set reviewer_id=nullif(reviewer_id,p_user),pending_reviewer=nullif(pending_reviewer,p_user) where id=p_group;
 elsif p_action='review' and exists(select from members where group_id=p_group and user_id=p_user) then
   update groups set reviewer_id=p_user,pending_reviewer=null where id=p_group;
 elsif p_action='rotate' then update groups set pending_reviewer=null where id=p_group;
 elsif p_action='rename' then update groups set name=trim(p_name) where id=p_group;
 elsif p_action in ('archive','unarchive') then update groups set archived=(p_action='archive') where id=p_group;
 elsif p_action='delete' and g.name=p_name then
   insert into photo_cleanup(group_id,requested_by) values (p_group,u);
   delete from groups where id=p_group;
 else raise exception 'ongeldige actie'; end if;
 if p_action in ('remove','leave','rotate','review','archive') then
   update group_codes set reviewer_code=new_code(),
     invite_code=case when p_action='review' then invite_code else new_code() end where group_id=p_group;
 end if;
end $$;
create function public.group_progress() returns table(gid uuid,total bigint,finished bigint,keep_n bigint,toss_n bigint,gone_n bigint,actions bigint,fresh bigint)
language sql stable security invoker set search_path=public,pg_temp as $$
 select m.group_id,count(i.id),count(*) filter(where i.verdict in ('keep','toss') or i.gone),
 count(*) filter(where i.verdict='keep' and not i.gone),count(*) filter(where i.verdict='toss' and not i.gone),
 count(*) filter(where i.gone),count(*) filter(where i.verdict='info'),
 count(*) filter(where i.verdict_at>m.seen_v and i.verdict_by<>auth.uid() and not i.gone)
 from members m left join items i on m.group_id=i.group_id where m.user_id=auth.uid() group by m.group_id
$$;
revoke execute on function public.item_action(uuid,int,text,text,text),public.group_action(uuid,text,uuid,text),public.group_progress() from public,anon;
grant execute on function public.item_action(uuid,int,text,text,text),public.group_action(uuid,text,uuid,text),public.group_progress() to authenticated;
commit;
