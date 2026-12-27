-- Alleen op een geïsoleerd Supabase-testproject, na v2.sql en beslisrol.sql.
-- Alle wijzigingen worden teruggedraaid.
begin;
insert into auth.users(id) values ('11111111-1111-4111-8111-111111111111'),('22222222-2222-4222-8222-222222222222'),('33333333-3333-4333-8333-333333333333');
set local role authenticated;
do $$
declare
 owner_id uuid:='11111111-1111-4111-8111-111111111111';
 helper uuid:='22222222-2222-4222-8222-222222222222';
 dad uuid:='33333333-3333-4333-8333-333333333333';
 g uuid; codes json;
begin
 perform set_config('request.jwt.claim.sub',owner_id::text,true);
 g:=public.create_group('Testgroep','Maker',false);
 codes:=public.invite_codes(g);
 perform set_config('request.jwt.claim.sub',dad::text,true);
 if public.invite_codes(g) is not null then raise exception 'niet-lid ziet links'; end if;
 begin
   perform public.group_action(g,'request');
   raise exception 'niet-lid mocht vragen';
 exception when raise_exception then if sqlerrm<>'geen toegang' then raise; end if;
 end;
 -- Een helper kan een beoordelaar uitnodigen, de beheerder keurt goed.
 perform set_config('request.jwt.claim.sub',helper::text,true);
 perform public.join_group(codes->>'invite','Helper');
 codes:=public.invite_codes(g);
 if codes->>'reviewer' is null then raise exception 'helper mist beslislink'; end if;
 perform set_config('request.jwt.claim.sub',dad::text,true);
 perform public.join_group(codes->>'reviewer','Papa');
 if public.is_reviewer(g) then raise exception 'goedkeuring overgeslagen'; end if;
 -- Een tweede aanvraag wacht, en alleen beheerder of aanvrager kan de eerste wissen.
 perform set_config('request.jwt.claim.sub',helper::text,true);
 begin
   perform public.group_action(g,'request');
   raise exception 'aanvraag overschreven';
 exception when raise_exception then if sqlerrm<>'aanvraag in behandeling' then raise; end if;
 end;
 begin
   perform public.group_action(g,'decline');
   raise exception 'helper mocht afwijzen';
 exception when raise_exception then if sqlerrm<>'geen toegang' then raise; end if;
 end;
 perform set_config('request.jwt.claim.sub',owner_id::text,true);
 perform public.group_action(g,'review',dad);
 -- Een helper vraagt zelf, trekt in, vraagt opnieuw en neemt het na goedkeuring over.
 perform set_config('request.jwt.claim.sub',helper::text,true);
 perform public.group_action(g,'request');
 perform public.group_action(g,'decline');
 if (select pending_reviewer from public.groups where id=g) is not null then raise exception 'intrekken mislukt'; end if;
 perform public.group_action(g,'request');
 begin
   perform public.group_action(g,'review',helper);
   raise exception 'helper keurde zichzelf goed';
 exception when raise_exception then if sqlerrm<>'geen toegang' then raise; end if;
 end;
 perform set_config('request.jwt.claim.sub',owner_id::text,true);
 perform public.group_action(g,'review',helper);
 perform set_config('request.jwt.claim.sub',helper::text,true);
 if not public.is_reviewer(g) then raise exception 'overnemen mislukt'; end if;
end $$;
rollback;
