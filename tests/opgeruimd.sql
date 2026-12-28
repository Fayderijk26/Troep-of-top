-- Alleen op een geïsoleerd Supabase-testproject, na v2.sql, beslisrol.sql en opgeruimd.sql.
-- Alle wijzigingen worden teruggedraaid.
begin;
insert into auth.users(id) values ('11111111-1111-4111-8111-111111111111'),('22222222-2222-4222-8222-222222222222');
set local role authenticated;
do $$
declare
 owner_id uuid:='11111111-1111-4111-8111-111111111111';
 helper uuid:='22222222-2222-4222-8222-222222222222';
 g uuid; link text; i uuid:=gen_random_uuid(); r public.items;
begin
 perform set_config('request.jwt.claim.sub',owner_id::text,true);
 g:=public.create_group('Testgroep','Maker',true);
 link:=public.invite_codes(g)->>'invite';
 perform set_config('request.jwt.claim.sub',helper::text,true);
 perform public.join_group(link,'Helper');
 insert into public.items(id,group_id,photos,thumb,place)
 values (i,g,array[g::text||'/voorbeeld-1.jpg'],g::text||'/voorbeeld-t.jpg','Doos 2');
 begin
   perform public.item_action(i,0,'gone');
   raise exception 'onbeoordeeld mocht worden afgevinkt';
 exception when raise_exception then if sqlerrm<>'geen toegang' then raise; end if;
 end;
 -- De beoordelaar vinkt af: besluit en opmerking blijven staan.
 perform set_config('request.jwt.claim.sub',owner_id::text,true);
 perform public.item_action(i,0,'keep','Hoort in kast 3');
 r:=public.item_action(i,1,'gone');
 if not r.gone or r.gone_by<>owner_id or r.verdict<>'keep' or r.comment<>'Hoort in kast 3' or r.verdict_by<>owner_id
   then raise exception 'afvinken door beoordelaar onjuist'; end if;
 -- Een helper kan het terugzetten en zelf afvinken.
 perform set_config('request.jwt.claim.sub',helper::text,true);
 r:=public.item_action(i,2,'restore');
 if r.gone or r.verdict<>'keep' or r.comment<>'Hoort in kast 3' then raise exception 'terugzetten onjuist'; end if;
 r:=public.item_action(i,3,'gone');
 if not r.gone or r.gone_by<>helper then raise exception 'afvinken door helper onjuist'; end if;
 perform set_config('request.jwt.claim.sub',owner_id::text,true);
 perform public.item_action(i,4,'restore');
 perform public.item_action(i,5,'later');
 begin
   perform public.item_action(i,6,'gone');
   raise exception 'twijfel mocht worden afgevinkt';
 exception when raise_exception then if sqlerrm<>'geen toegang' then raise; end if;
 end;
end $$;
rollback;
