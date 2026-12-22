const encoder=new TextEncoder()
const hash=s=>crypto.subtle.digest('SHA-256',encoder.encode(s))
const hex=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('')
async function request(secret,extra={}){
 const pub='sb_publishable_oqzjhZgIobf-GKRHYYBMMA_wivuclGZ'
 const res=await fetch('https://hulmegaasfnsicdeuwqo.supabase.co'+'/rest/v1/rpc/kutumba_host_26_v2',{method:'POST',headers:{apikey:pub,'Content-Type':'application/json'},body:JSON.stringify({proof:hex(await hash('auth:'+secret)),...extra})})
 const data=await res.json()
 if(!res.ok)throw Error(data.message||'Unable to load event')
 return data
}
function encode(bytes){
 let s=''
 for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384))
 return btoa(s)
}
export async function cloud(action,args={},secret){
 if(!secret)throw Error('Sign in with the organizer key.')
 const key=await crypto.subtle.importKey('raw',await hash('data:'+secret),'AES-GCM',false,['encrypt','decrypt'])
 const {sealed,revision}=await request(secret)
 const buf=Uint8Array.from(atob(sealed),c=>c.charCodeAt(0))
 const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:buf.slice(0,12)},key,buf.slice(12))
 const state=JSON.parse(new TextDecoder().decode(raw))
 if(!state.crm)throw Error('Missing records')
 if(action==='login')return true
 let changed=false
 const read=()=>state,write=()=>{changed=true}
 const uid=()=>crypto.randomUUID()
 function check(ok,message){if(!ok)throw Error(message)}
 const names=[],seed={items:[]}
 function crm(args){
 const db=read()
 if(!db.crm){
  for(const name of names){
   let person=db.people.find(p=>p.age==='Adult'&&p.name.toLowerCase()===name.toLowerCase())
   if(!person){person={name,age:'Adult',meal:'Unknown',id:uid(),access:'Member'};db.people.push(person)}
   person.paid=true
  }
  db.crm={items:seed.items,expenses:[],version:0}
  write(db)
 }
 if(args.changes){
  check(args.expected===db.crm.version,'Another page saved changes. Reload before editing.')
  const {people,items,expenses}=args.changes
  const valid=x=>typeof x==='string'&&x.trim().length>0
  const money=x=>x==null||((typeof x==='string'||typeof x==='number')&&Number.isFinite(+x)&&+x>=0&&+x<=1e9)
  for(const a of [people,items,expenses])check(Array.isArray(a)&&a.every(x=>valid(x.name)&&money(x.amount)&&money(x.cost)&&['owner','note','date','qty','meal'].every(k=>x[k]==null||typeof x[k]==='string')),'Invalid record')
  check(items.every(x=>valid(x.group)&&[0,1,2,3].includes(x.status))&&expenses.every(x=>valid(x.group)&&+x.amount>0),'Check category, status and amount.')
  check(people.every(p=>valid(p.id)&&['Adult','Kid'].includes(p.age)&&(!p.paid||p.paid===true))&&new Set(people.map(p=>p.id)).size===people.length,'Invalid member')
  for(const team of db.board.teams)check(team.members.every(id=>people.some(p=>p.id===id)),'Keep team members until games end.')
  db.people=people.map(p=>({...p,access:'Member'}))
  db.crm={items,expenses,version:db.crm.version+1}
  write(db)
 }
 return {...db.crm,people:db.people}
}

async function localTeams({expected,changes}={}){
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

function localCall(action,args={}){
 const db=read()
 const {people,rooms}=db
 const name=args.name?.trim()
 if(action==='list')return {people,rooms:Object.keys(rooms),me:{access:'Admin',name:'Local host'}}
 if(action==='add'||action==='edit'){
  check(name,'Enter a name.')
  if(db.crm)db.crm.version++
  const guest={name,age:args.age,meal:args.meal,access:'Member'}
  if(action==='add')people.push({...guest,id:uid()})
  else Object.assign(people.find(p=>p.id===args.id),guest)
 }else if(action==='delete'){
  check(!db.board.teams.some(t=>t.members.includes(args.id)),'This guest is on a team. Keep them until the game ends.')
  if(db.crm)db.crm.version++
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
    for(const guest of people)if(!players.some(p=>p.name.toLowerCase()===guest.name.toLowerCase()))add(guest.name)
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



 const result=action==='crm'?crm(args):action==='teams'?await localTeams(args):localCall(action,args)
 if(changed){
  const iv=crypto.getRandomValues(new Uint8Array(12))
  const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,encoder.encode(JSON.stringify(state)))
  const bytes=new Uint8Array(12+ciphertext.byteLength)
  bytes.set(iv);bytes.set(new Uint8Array(ciphertext),12)
  await request(secret,{expected:revision,replacement:encode(bytes)})
 }
 return result
}


