begin;
create table kutumba.team_board (
 singleton boolean primary key default true check(singleton),
 revision integer not null default 0,
 board jsonb not null default '{"teams":[],"history":[],"live":null}'
);
alter table kutumba.team_board enable row level security;
revoke all on kutumba.team_board from public, anon, authenticated;
insert into kutumba.team_board default values;

create function public.team_games(expected integer default null, changes jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 account jsonb := public.family('list')->'me';
 saved kutumba.team_board;
begin
 if account is null then raise exception 'Sign in first.'; end if;
 if changes is not null then
  if coalesce(account->>'access','') not in ('Admin','Volunteer') then
   raise exception 'Only a volunteer or admin can change the game.';
  end if;
  if jsonb_typeof(changes->'teams') is distinct from 'array'
   or jsonb_array_length(changes->'teams') <> 4
   or jsonb_typeof(changes->'history') is distinct from 'array'
   or length(changes::text)>1000000 then raise exception 'Check the four teams.'; end if;
  if changes#>>'{live,deadline}'='start' then
   changes:=jsonb_set(changes,'{live,deadline}',to_jsonb(floor(extract(epoch from clock_timestamp())*1000)+90000));
  end if;
  update kutumba.team_board set board=changes,revision=revision+1
  where singleton and revision=expected returning * into saved;
  if not found then raise exception 'Another host updated the game. Check the scores and try again.'; end if;
 else
  select * into saved from kutumba.team_board where singleton;
 end if;
 return to_jsonb(saved)||jsonb_build_object('now',floor(extract(epoch from clock_timestamp())*1000));
end;
$$;
revoke all on function public.team_games(integer,jsonb) from public,anon;
grant execute on function public.team_games(integer,jsonb) to authenticated;
commit;
