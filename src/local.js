const key='kutumba-2026-host-v1'
const initial=()=>({people:[],rooms:{},revision:0,board:{teams:[],history:[],live:null}})
const read=()=>JSON.parse(localStorage.getItem(key)||'null')||initial()
const write=db=>localStorage.setItem(key,JSON.stringify(db))
const uid=()=>crypto.getRandomValues(new Uint32Array(3)).join('-')
function check(ok,message){if(!ok)throw Error(message)}

export async function localTeams({expected,changes}={}){
 const db=read()
 if(changes){
  check(expected===db.revision,'Another tab changed the game. Refresh before scoring.')
  if(changes.live?.deadline==='start')changes.live.deadline=Date.now()+90000
  db.board=changes
  db.revision++
  write(db)
 }
 return {board:db.board,revision:db.revision,now:Date.now()}
}

export function localCall(action,args={}){
 const db=read()
 const {people,rooms}=db
 const name=args.name?.trim()
 if(action==='list')return {people,rooms:Object.keys(rooms),me:{access:'Admin',name:'Local host'}}
 if(action==='add'||action==='edit'){
  check(name,'Enter a name.')
  const guest={name,age:args.age,meal:args.meal,access:'Member'}
  if(action==='add')people.push({...guest,id:uid()})
  else Object.assign(people.find(p=>p.id===args.id),guest)
 }else if(action==='delete'){
  check(!db.board.teams.some(t=>t.members.includes(args.id)),'This guest is on a team. Keep them until the game ends.')
  db.people=people.filter(p=>p.id!==args.id)
 }else if(action==='create'){
  let code
  do{code=String(1000+Math.floor(Math.random()*9000))}while(rooms[code])
  rooms[code]={host:true,round:0,players:[]}
  write(db)
  return code
 }else{
  const room=rooms[args.code]
  check(room,'This game has closed.')
  const players=room.players
  const player=players.find(p=>p.id===args.id)
  function add(label){
   check(label,'Enter a player name.')
   check(!players.some(p=>p.name.toLowerCase()===label.toLowerCase()),'Use a different name for this player.')
   players.push({name:label,id:uid(),manual:true})
  }
  switch(action){
   case 'view':return {...room,players:players.map(({secret,...p})=>p)}
   case 'manual':add(name);break
   case 'guests':
    for(const label of (Array.isArray(args.names)?args.names.map(x=>String(x).trim()).filter(Boolean):people.map(g=>g.name))){
     if(!players.some(p=>p.name.toLowerCase()===label.toLowerCase()))add(label)
    }
    break
   case 'remove':room.players=players.filter(p=>p.id!==args.id);break
   case 'start':{
    const n=players.length
    const {mafia,doctor,detective}=args
    check(!room.round&&n===args.count&&n>=4&&mafia>=1&&doctor>=0&&detective>=0&&mafia+doctor+detective<n,'Check the player and role counts.')
    const roles=players.map((_,i)=>i<mafia?'Mafia':i<mafia+doctor?'Doctor':i<mafia+doctor+detective?'Detective':'Villager')
    for(const p of players)p.secret=roles.splice(Math.floor(Math.random()*roles.length),1)[0]
    room.round=1
    break
   }
   case 'show':return player&&!player.out?player.secret:null
   case 'out':player.out=room.round;break
   case 'undo':if(player.out===room.round)player.out=null;break
   case 'next':room.round++;break
   case 'close':delete rooms[args.code];break
   default:throw Error('Unavailable in local mode.')
  }
 }
 write(db)
 return true
}
