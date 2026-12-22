begin;
do $$
declare a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); pin jsonb; v jsonb; pid uuid;
begin
insert into auth.users(id,email,email_confirmed_at,raw_app_meta_data)
values(a,'kutumbatesthost@gmail.com',now(),'{"provider":"google"}'),(b,'kutumbatestmember@gmail.com',now(),'{"provider":"google"}');
insert into auth.identities(user_id,provider_id,provider,identity_data)
select id,id::text,'google',jsonb_build_object('sub',id,'email',email,'email_verified',true) from auth.users where id in(a,b);
insert into kutumba.people(name,email,access,meal,age) values('Test host','kutumbatesthost@gmail.com','Volunteer','Veg','Adult');
perform set_config('request.jwt.claim.sub',a::text,true);
perform public.family('add','{"name":"Tester","email":"kutumbatestmember@gmail.com","meal":"Veg","age":"Adult"}');
v:=public.team_games();
pin:=public.team_games((v->>'revision')::integer,'{"teams":[{},{},{},{}],"history":[],"live":{"revealed":false,"title":"Coin"}}');
assert pin#>>'{board,live,title}'='Coin';
perform set_config('request.jwt.claim.sub',b::text,true);
assert public.team_games()#>>'{board,live,title}' is null;
begin
perform public.team_games((pin->>'revision')::integer,pin->'board');
raise exception 'Member could edit';
exception when raise_exception then if sqlerrm not like 'Only a volunteer%' then raise;end if;end;
end;$$;
select 'passed' as team_test;
rollback;
