-- Beslisrol: elk groepslid kan een beoordelaar uitnodigen of zelf vragen om te beslissen.
-- Eén keer uitvoeren na v2.sql. De beheerder keurt elke aanvraag nog steeds goed.
begin;
create or replace function public.invite_codes(p_group uuid)
returns json language sql stable security definer set search_path=public,pg_temp as $$
 select json_build_object('invite',c.invite_code,'reviewer',c.reviewer_code)
 from group_codes c where c.group_id=p_group and is_member(p_group)
$$;

-- Nieuw: request (zelf vragen) en decline (afwijzen of intrekken). De rest is gelijk aan v2.sql.
create or replace function public.group_action(p_group uuid,p_action text,p_user uuid default null,p_name text default null)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare g groups; u uuid:=auth.uid();
begin
 select * into g from groups where id=p_group for update;
 if not found or not is_member(p_group) then raise exception 'geen toegang'; end if;
 if p_action='request' then
   if g.archived or g.reviewer_id is not distinct from u then raise exception 'ongeldige actie'; end if;
   if g.pending_reviewer is not null and g.pending_reviewer<>u then raise exception 'aanvraag in behandeling'; end if;
   update groups set pending_reviewer=u where id=p_group;
   return;
 elsif p_action='decline' and u in (g.created_by,g.pending_reviewer) then
   update groups set pending_reviewer=null where id=p_group;
   return;
 end if;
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
commit;
