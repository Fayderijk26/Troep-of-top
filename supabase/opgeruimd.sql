-- Opgeruimd: ook spullen met 'houden' kunnen worden afgevinkt. Het besluit en de opmerking blijven staan.
-- Uitvoeren na v2.sql en vóór het publiceren van de website. Wijzigt alleen de functie, geen gegevens.
-- Enige verschil met v2.sql: 'gone' mag bij keep én toss.
create or replace function public.item_action(p_item uuid,p_revision int,p_action text,p_text text default '',p_photo text default null)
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
 elsif p_action='gone' and it.verdict in ('keep','toss') then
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
