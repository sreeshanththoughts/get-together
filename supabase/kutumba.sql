begin;
create schema kutumba;
revoke all on schema kutumba from public, anon, authenticated;
create table kutumba.people(
 id uuid primary key default gen_random_uuid(),
 name text not null check(length(name) between 1 and 60),
 email text unique check(email ~ '^[a-z0-9._%+-]+@gmail[.]com$'),
 access text not null default 'Member' check(access in ('Member','Volunteer','Admin')),
 meal text not null check(meal in ('Veg','Non-veg')),
 age text not null check(age in ('Kid','Adult'))
);
create table kutumba.rooms(
 code int primary key check(code between 1000 and 9999),
 host uuid references kutumba.people not null,
 round_no int not null default 0
);
create table kutumba.players(
 id uuid primary key default gen_random_uuid(),
 room int not null references kutumba.rooms on delete cascade,
 person uuid references kutumba.people,
 name text not null check(length(name) between 1 and 60),
 secret text, out_round int, unique(room,person)
);
create unique index unique_names on kutumba.players(room,lower(name));

create function public.family(action text, args jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
 me kutumba.people;
 r kutumba.rooms;
 mail text;
 nm text := trim(args->>'name');
 address text := nullif(lower(trim(args->>'email')),'');
 target uuid := (args->>'id')::uuid;
 pin int := (args->>'code')::int;
 staff boolean;
 leader boolean;
 n int;
 m int;
 d int;
 t int;
begin
 select lower(u.email) into mail from auth.users u
 where u.id=auth.uid() and u.email_confirmed_at is not null
 and u.raw_app_meta_data->>'provider'='google'
 and lower(u.email) like '%@gmail.com'
 and exists(select 1 from auth.identities i where i.user_id=u.id and i.provider='google'
 and lower(i.identity_data->>'email')=lower(u.email) and i.identity_data->>'email_verified'='true');
 if mail is null then raise exception 'Please sign in with Gmail.'; end if;
 select * into me from kutumba.people where email=mail for share;
 if me.id is null then raise exception 'Ask a volunteer to add your Gmail address first.'; end if;
 staff := me.access in ('Admin','Volunteer');
 if action='list' then
 return jsonb_build_object('me',me,'people',(select jsonb_agg(
 case when staff then to_jsonb(p) else to_jsonb(p)-'email' end order by p.name)
 from kutumba.people p),'rooms',(select coalesce(jsonb_agg(code),'[]') from kutumba.rooms
 where host=me.id or exists(select from kutumba.players where room=code and person=me.id)));
 elsif action='add' and staff then
 insert into kutumba.people(name,email,meal,age) values(nm,address,args->>'meal',args->>'age');
 elsif action='edit' and staff then
 update kutumba.people set name=nm,meal=args->>'meal',age=args->>'age',
 email=case when access='Member' and email is null then address else email end where id=target;
 elsif action='access' and me.access='Admin' then
 update kutumba.people set access=case when access='Member' then 'Volunteer' else 'Member' end
 where id=target and access<>'Admin' and email is not null;
 elsif action='create' and staff then
 for attempt in 1..50 loop
 pin := 1000+floor(random()*9000)::int;
 insert into kutumba.rooms(code,host) values(pin,me.id) on conflict do nothing;
 if found then return to_jsonb(pin); end if;
 end loop;
 raise exception 'Please try again.';
 else
 select * into r from kutumba.rooms where code=pin for update;
 if not found then raise exception 'Room closed or code incorrect.'; end if;
 leader := staff and me.id=r.host;
 if action='join' and me.id<>r.host then
 if not exists(select from kutumba.players where room=pin and person=me.id) then
 if r.round_no>0 then raise exception 'This game has started.'; end if;
 insert into kutumba.players(room,person,name) values(pin,me.id,me.name);
 end if;
 elsif action='view' and (leader or exists(select from kutumba.players where room=pin and person=me.id)) then
 return jsonb_build_object('host',leader,'round',r.round_no,'players',
 (select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'name',p.name,'out',p.out_round,
 'manual',p.person is null,'mine',coalesce(p.person=me.id,false),
 'role',case when p.person=me.id then p.secret end) order by p.name),'[]')
 from kutumba.players p where p.room=pin));
 elsif action='leave' and r.round_no=0 then
 delete from kutumba.players where room=pin and person=me.id;
 elsif not leader then raise exception 'Only the host can do that.';
 elsif action='manual' and r.round_no=0 then
 insert into kutumba.players(room,name) values(pin,nm);
 elsif action='remove' and r.round_no=0 then
 delete from kutumba.players where room=pin and id=target;
 elsif action='start' and r.round_no=0 then
 select count(*) into n from kutumba.players where room=pin;
 m:=coalesce((args->>'mafia')::int,n/3);
 d:=coalesce((args->>'doctor')::int,1);
 t:=coalesce((args->>'detective')::int,1);
 if n<4 or n<>(args->>'count')::int or m<1 or d<0 or t<0 or m+d+t>=n then
 raise exception 'Check player and role counts. Keep at least one villager.'; end if;
 with shuffled as (select id,row_number() over(order by random()) as pos from kutumba.players where room=pin)
 update kutumba.players p set secret=case when pos<=m then 'Mafia' when pos<=m+d then 'Doctor'
 when pos<=m+d+t then 'Detective' else 'Villager' end from shuffled s where p.id=s.id;
 update kutumba.rooms set round_no=1 where code=pin;
 elsif action='close' then
 delete from kutumba.rooms where code=pin;
 elsif r.round_no>0 and r.round_no=(args->>'round')::int then
 case action
 when 'show' then return (select to_jsonb(secret) from kutumba.players where room=pin and person is null and id=target and out_round is null);
 when 'out' then update kutumba.players set out_round=r.round_no where room=pin and id=target and out_round is null;
 when 'undo' then update kutumba.players set out_round=null where room=pin and id=target and out_round=r.round_no;
 when 'next' then update kutumba.rooms set round_no=round_no+1 where code=pin;
 else raise exception 'Invalid action.';
 end case;
 else raise exception 'Room changed. Please refresh.'; end if;
 end if;
 return 'true'::jsonb;
exception when unique_violation then raise exception 'Gmail or player name already used. Try a different one.';
end;
$$;
revoke all on function public.family(text,jsonb) from public,anon;
grant execute on function public.family(text,jsonb) to authenticated;
commit;
