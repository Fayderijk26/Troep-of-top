-- Alleen op een geïsoleerd Supabase-testproject, na v2.sql.
-- Twee fictieve gebruikers, alle wijzigingen worden teruggedraaid.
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
 link:=public.invite_codes(g)->>'reviewer';
 perform set_config('request.jwt.claim.sub',helper::text,true);
 perform public.join_group(link,'Helper');
 if public.is_reviewer(g) or public.peek_invite(link) is not null then
   raise exception 'rol of eenmalige link onjuist';
 end if;
 insert into public.items(id,group_id,photos,thumb,place)
 values (i,g,array[g::text||'/voorbeeld-1.jpg'],g::text||'/voorbeeld-t.jpg','Doos 2');
 begin
   perform public.item_action(i,0,'toss');
   raise exception 'helper mocht beslissen';
 exception when raise_exception then if sqlerrm<>'geen toegang' then raise; end if;
 end;
 perform set_config('request.jwt.claim.sub',owner_id::text,true);
 perform public.item_action(i,0,'later');
 perform public.item_action(i,1,'info','Welke kleur?');
 perform set_config('request.jwt.claim.sub',helper::text,true);
 r:=public.item_action(i,2,'answer','Blauw');
 if r.verdict is not null or r.answer<>'Blauw' then raise exception 'antwoord onjuist'; end if;
 perform set_config('request.jwt.claim.sub',owner_id::text,true);
 perform public.item_action(i,3,'toss');
 begin
   perform public.item_action(i,3,'keep');
   raise exception 'verouderde actie geaccepteerd';
 exception when raise_exception then if sqlerrm<>'verouderd' then raise; end if;
 end;
 perform public.item_action(i,4,'gone');
 begin
   perform public.item_action(i,5,'undo');
   raise exception 'opgeruimd voorwerp gewijzigd';
 exception when raise_exception then if sqlerrm<>'al opgeruimd' then raise; end if;
 end;
 perform public.group_action(g,'review',helper);
 if public.is_reviewer(g) then raise exception 'overdracht mislukt'; end if;
 perform public.group_action(g,'archive');
 if public.active_member(g) then raise exception 'archiveren mislukt'; end if;
 perform public.group_action(g,'delete',null,'Testgroep');
 if not exists(select from public.photo_cleanup where group_id=g) then raise exception 'opruimtaak ontbreekt'; end if;
end $$;
rollback;
