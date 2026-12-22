import {cloud} from './cloud.js'

import Teams from './Teams.jsx'
import Village from './Village.jsx'
import React,{useEffect,useState,useRef} from 'react'
import {Users, Moon, Eye, Sprout, ArrowLeft, Plus} from 'lucide-react'
import './family.css'

const url='https://hulmegaasfnsicdeuwqo.supabase.co'
const key='sb_publishable_oqzjhZgIobf-GKRHYYBMMA_wivuclGZ'
const blank={name:'',email:'',meal:'Veg',age:'Adult'}
const tips={Mafia:'Choose someone to eliminate at night.',Doctor:'Choose someone to protect at night.',Detective:'Check one player during the night round.',Villager:'Discuss and vote during the day.'}
let client
async function connect(){
 if(!url||!key) throw Error('The organiser needs to connect Supabase before sign-in.')
 const {createClient}=await import(/* @vite-ignore */ 'https://esm.sh/@supabase/supabase-js@2.49.4?bundle')
 client=createClient(url,key,{auth:{flowType:'pkce'}})
}
async function teamRpc(args){const {data,error}=await client.rpc('team_games',args);if(error)throw error;return data}
const offline=true,ticket='',localCall=cloud
const localTeams=args=>localCall('teams',args)
function Scoreboard(){
 const [people,update]=useState([])
 async function read(){
  const result=await localCall('scoreboard')
  update(result.people)
  return result
 }
 return <main><header><strong>2026 Get Together</strong></header><Teams staff={false} people={people} rpc={read}/></main>
}
const ready=offline?Promise.resolve(null):connect().catch(e=>e)
async function call(action,args={}){
 if(offline)return localCall(action,args)
 const {data,error}=await client.rpc('family',{action,args})
 if(error) throw error
 return data
}
export default function Family(){
 return offline&&ticket?<Scoreboard/>:<Event/>
}
function Event(){
 const [home,H]=useState(),[room,R]=useState(),[code,C]=useState(sessionStorage.room||'')
 const [page,P]=useState(code?'Mafia':'Guests'),[edit,E]=useState(),[query,Q]=useState('')
 const [busy,B]=useState(true),[error,F]=useState(''),[signed,S]=useState(false)
 const [card,K]=useState(),[counts,D]=useState({})
 const [demo,preview]=useState(false)
 const serial=useRef(0)
 async function refresh(pin=code){
  const ticket=++serial.current
  const data=pin?await call('view',{code:pin}):await call('list')
  if(ticket===serial.current){if(pin) R(data);else H(data);F('')}
 }
 async function run(fn){
  B(true);F('')
  try{await fn()}catch(e){F(e.message||'Please try again.')}finally{B(false)}
 }
 useEffect(()=>{
  run(async()=>{
   if(offline){await refresh('');if(code)await refresh();return}
   const err=await ready
   if(err)throw err
   const {data}=await client.auth.getSession()
   if(data.session){S(true);await refresh('');if(code)await refresh()}
  })
  const hide=()=>K(null)
  document.addEventListener('visibilitychange',hide)
  return ()=>document.removeEventListener('visibilitychange',hide)
 },[])
 useEffect(()=>{
  if(!home||busy||edit)return
  const timer=setInterval(()=>{
   if(!document.hidden)refresh().catch(e=>{F(e.message);K(null)})
  },code?3000:20000)
  return ()=>clearInterval(timer)
 },[code,busy,!!home,edit])
 function enter(pin){
  sessionStorage.room=pin;C(pin);R(null);K(null);D({});P('Mafia');return refresh(pin)
 }
 function act(action,args={}){
  run(async()=>{
   const result=await call(action,{code,round:room?.round,...args})
   if(action==='show'){if(result)K({name:args.name,role:result,covered:offline});return}
   if(action==='create'||action==='join')return enter(action==='create'?result:args.code)
   if(action==='close'||action==='leave')return enter('')
   E(null);await refresh()
  })
 }
 const staff=home&&home.me.access!=='Member',people=home?.people||[]
 const players=room?.players||[],n=players.length,host=room?.host,round=room?.round
 const mine=players.find(p=>p.mine),veg=people.filter(p=>p.meal==='Veg').length
 const roles={mafia:Math.floor(n/3),doctor:1,detective:1,...counts}
 const villagers=n-roles.mafia-roles.doctor-roles.detective
 if(demo)return <main><Teams exit={()=>preview(false)}/></main>
 return <main>
 <header><strong><Sprout/> 2026 Get Together</strong>{signed&&<button className="plain" onClick={()=>run(async()=>{await client.auth.signOut({scope:'local'});sessionStorage.removeItem('room');location.replace('/')})}>Sign out</button>}</header>
 {error&&<p role="alert">{error}</p>}
 <fieldset disabled={busy&&!!home}>
 {!home&&offline?<button onClick={()=>run(()=>refresh(''))}>Load guest list</button>:!home?<section className="welcome"><Village/><h1>Welcome, family!</h1><p>See who’s coming and play team games or Mafia.</p>
 {signed?<button onClick={()=>run(()=>refresh(''))}>Try again</button>:<button disabled={!client} onClick={()=>run(async()=>{
 const {error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin,queryParams:{prompt:'select_account'}}})
 if(error)throw error
 })}>{busy?'Please wait…':'Sign in with Gmail'}</button>}<button className="soft" onClick={()=>preview(true)}>Try team games</button></section>:<>
 {!code&&!edit&&<><p>{offline?'Host · Saved online':home.me.name+' · '+home.me.access}</p>{offline&&home.links?.length>0&&<details className="sharing"><summary>Share the scoreboard</summary><p>Send this link to guests on the same Wi-Fi. It changes when the server restarts.</p>{home.links.map(link=><div key={link}><a href={link} target="_blank" rel="noreferrer">{link}</a><button className="soft" onClick={async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText(link);b.textContent='Copied'}catch{prompt('Copy this link',link)}}}>Copy link</button></div>)}</details>}<nav>{['Guests','Teams','Mafia'].map(x=><button key={x} aria-pressed={x===page} onClick={()=>{P(x);run(()=>refresh())}}>{x==='Guests'?<Users/>:x==='Mafia'?<Moon/>:null}{x}</button>)}</nav></>}
 {edit?<form onSubmit={e=>{e.preventDefault();act(edit.id?'edit':'add',edit)}}>
 <h1>{edit.id?'Edit guest':'Add guest'}</h1>
 <label>Name<input required maxLength={60} value={edit.name} onChange={e=>E({...edit,name:e.target.value})}/></label>
 {!offline&&<label>Gmail for sign-in (optional)<input type="email" pattern=".+@gmail[.]com" readOnly={!!people.find(p=>p.id===edit.id)?.email} value={edit.email||''} onChange={e=>E({...edit,email:e.target.value.toLowerCase()})}/></label>}
 {Object.entries({meal:['Veg','Non-veg'],age:['Adult','Kid']}).map(([key,opts])=><nav key={key}>{opts.map(x=><button type="button" key={x} aria-pressed={edit[key]===x} onClick={()=>E({...edit,[key]:x})}>{x}</button>)}</nav>)}
 <button>Save guest</button><button type="button" className="plain" onClick={()=>E(null)}>Cancel</button>
 {offline&&edit.id&&<button type="button" className="soft" onClick={()=>confirm('Remove '+edit.name+'?')&&act('delete',{id:edit.id})}>Remove guest</button>}
 {home.me.access==='Admin'&&edit.id&&edit.email&&edit.access!=='Admin'&&<button type="button" className="soft" onClick={()=>confirm('Change volunteer access for '+edit.name+'?')&&act('access',{id:edit.id})}>{edit.access==='Member'?'Make volunteer':'Remove volunteer access'}</button>}
 </form>:page==='Guests'?<>
 <h1>Who’s coming?</h1>
 <section><b>{people.length} guests</b><p>{veg} veg · {people.filter(p=>p.meal==='Non-veg').length} non-veg</p>{people.filter(p=>p.age==='Adult').length} adults · {people.filter(p=>p.age==='Kid').length} kids</section>
 {staff&&<button onClick={()=>E(blank)}><Plus/>Add guest</button>}
 {offline&&<button className="soft" onClick={()=>preview(true)}>Practise with 16 sample guests</button>}
 <input type="search" aria-label="Find a guest" placeholder="Find a guest" value={query} onChange={e=>Q(e.target.value)}/>
 {people.filter(p=>p.name.toLowerCase().includes(query.trim().toLowerCase())).map(p=><article key={p.id}><div><b>{p.name}</b><small>{p.age} · {p.meal}{p.access!=='Member'?' · '+p.access:''}</small></div>{staff&&<button className="soft" onClick={()=>E(p)}>Edit</button>}</article>)}
 </>:page==='Teams'?<Teams people={people} staff={staff} rpc={offline?localTeams:teamRpc}/>:!code?<>
 <h1>Play Mafia</h1>
 {home.rooms.map(pin=><button key={pin} onClick={()=>run(()=>enter(pin))}>Return to room {pin}</button>)}
 {offline?<p>Pass this device to each player to see their role. Only organizers can access rooms.</p>:<form onSubmit={e=>{e.preventDefault();act('join',{code:e.target.pin.value})}}>
 <label>Enter the host’s room number<input className="pin" name="pin" required inputMode="numeric" pattern="[1-9][0-9]{3}" maxLength={4} placeholder="0000"/></label><button>Join room</button></form>}
 {staff&&<button className="soft" onClick={()=>act('create')}>Host a new game</button>}
 </>:<>
 <button className="plain" onClick={()=>run(()=>enter(''))}><ArrowLeft/> Back to Mafia</button>
 <section className="center">Room <b className="pin">{code}</b><p>{round?'Round '+round:offline?'Add players below':host?'Share this number with players':'Waiting for the host to start'}</p>
 {mine?.role&&<button onClick={()=>K(mine)}><Eye/>See my role</button>}
 {mine?.out&&<p>You’re out. Keep your role secret.</p>}</section>
 {room&&<>
 {offline&&host&&!round&&people.length>0&&<button className="soft" onClick={()=>act('guests')}>Add guests by name</button>}
 {host&&!round&&<form onSubmit={e=>{e.preventDefault();act('manual',{name:e.target.player.value});e.target.reset()}}>
 <label>{offline?'Add a player':'Playing without a phone?'}<input name="player" required maxLength={60} placeholder="Player name"/></label><button className="soft">Add player</button></form>}
 <h2>{players.filter(p=>!p.out).length} playing</h2>
 {players.map(p=><article key={p.id}><div><b>{p.name}{p.mine?' (you)':''}</b>{p.out?<small>Out in round {p.out}</small>:!offline&&p.manual&&<small>No phone</small>}</div>
 {host&&!round&&<button className="soft" onClick={()=>act('remove',{id:p.id})}>Remove</button>}
 {host&&!!round&&!p.out&&p.manual&&<button className="soft" onClick={()=>act('show',{id:p.id,name:p.name})}>Show role</button>}
 {host&&!!round&&(!p.out||p.out===round)&&<button className="soft" onClick={()=>{if(p.out||confirm('Mark '+p.name+' out?'))act(p.out?'undo':'out',{id:p.id})}}>{p.out?'Undo':'Out'}</button>}</article>)}
 {host&&!round&&<section><h2>Roles</h2>{Object.entries(roles).map(([key,value])=><label className="row" key={key}>{key}<input type="number" min={key==='mafia'?1:0} max={n} value={value} onChange={e=>D({...counts,[key]:Number(e.target.value)})}/></label>)}
 <p>{Math.max(0,villagers)} villagers</p>
 <button className="plain" onClick={()=>D({})}>Reset counts</button>
 <button disabled={n<4||villagers<1||roles.mafia<1||Object.values(roles).some(x=>x<0||!Number.isInteger(x))} onClick={()=>act('start',{...roles,count:n})}>{n<4?'Need 4 players':villagers<1?'Leave room for a villager':'Start game'}</button></section>}
 {host&&!!round&&<button onClick={()=>act('next')}>Next round</button>}
 {host?<button className="plain" onClick={()=>confirm('Close room and clear this game?')&&act('close')}>Close room</button>:!round&&<button className="plain" onClick={()=>act('leave')}>Leave room</button>}
 </>}</>}
 </>}
 </fieldset>
 {card&&<dialog ref={el=>{if(el&&!el.open)el.showModal()}} onCancel={()=>K(null)}><p>{card.name}</p>{card.covered?<button onClick={()=>K({...card,covered:false})}>See my role</button>:<><h1>{card.role}</h1><p>{tips[card.role]}</p></>}<button onClick={()=>K(null)}>Hide role</button></dialog>}
 </main>
}




