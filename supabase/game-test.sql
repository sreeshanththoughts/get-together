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
pin:=jsonb_build_object('code',public.family('create'));
assert (pin->>'code') ~ '^[1-9][0-9]{3}$';
perform set_config('request.jwt.claim.sub',b::text,true);
perform public.family('join',pin);
begin
perform public.family('create');
raise exception 'member became host';
exception when raise_exception then if sqlerrm<>'Only the host can do that.' and sqlerrm<>'Room closed or code incorrect.' then raise;end if;end;
perform set_config('request.jwt.claim.sub',a::text,true);
for i in 1..8 loop perform public.family('manual',pin||jsonb_build_object('name','Guest '||i));end loop;
perform public.family('start',pin||'{"count":9}'::jsonb);
assert (select count(*) from kutumba.players where room=(pin->>'code')::int and secret='Mafia')=3;
select id into pid from kutumba.players where person is not null and room=(pin->>'code')::int;
perform public.family('out',pin||jsonb_build_object('id',pid,'round',1));
perform public.family('next',pin||'{"round":1}'::jsonb);
v:=public.family('view',pin);
assert (v->>'round')='2';
assert not exists(select from jsonb_array_elements(v->'players') j where j->>'role' is not null);
perform set_config('request.jwt.claim.sub',b::text,true);
v:=public.family('view',pin);
assert (select count(*) from jsonb_array_elements(v->'players') j where j->>'role' is not null)=1;
assert exists(select from jsonb_array_elements(v->'players') j where j->>'mine'='true' and j->>'out'='1');
end;$$;
select 'passed' as game_test;
rollback;
