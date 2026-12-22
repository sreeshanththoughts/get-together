import Hunt from './Hunt.jsx'
import Teams from './Teams.jsx'
import {request,isLocal} from './client.js'
import React,{useEffect,useState,useRef} from 'react'
import {Eye, ArrowLeft} from 'lucide-react'
import './family.css'

const tips={Mafia:'Choose someone to eliminate at night.',Doctor:'Choose someone to protect at night.',Detective:'Check one player during the night round.',Villager:'Discuss and vote during the day.'}
const ticket=location.hash.startsWith('#watch=')?location.hash.slice(7):''
const call=(action,args={})=>request(action,args,ticket)
const localTeams=args=>call('teams',args)

function Scoreboard(){
 const [people,update]=useState([])
 async function read(){
  const result=await call('scoreboard')
  update(result.people)
  return result
 }
 return <main><header><strong>2026 Get Together</strong></header><Teams staff={false} people={people} rpc={read}/></main>
}

export default function Family(){
 return ticket?<Scoreboard/>:<Event/>
}

function Event(){
 const [home,H]=useState(),[room,R]=useState(),[code,C]=useState(sessionStorage.room||'')
 const [page,P]=useState(code?'Mafia':'Teams'),[edit,E]=useState()
 const [busy,B]=useState(true),[error,F]=useState('')
 const [card,K]=useState(),[counts,D]=useState({})
 const [demo,preview]=useState(false)
 const serial=useRef(0)
 async function refresh(pin=code){
  const reqId=++serial.current
  const data=pin?await call('view',{code:pin}):await call('list')
  if(reqId===serial.current){if(pin) R(data);else H(data);F('')}
 }
 async function run(fn){
  B(true);F('')
  try{await fn()}catch(e){F(e.message||'Please try again.')}finally{B(false)}
 }
 useEffect(()=>{
  run(async()=>{await refresh('');if(code)await refresh()})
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
   if(action==='show'){if(result)K({name:args.name,role:result,covered:true});return}
   if(action==='create'||action==='join')return enter(action==='create'?result:args.code)
   if(action==='close'||action==='leave')return enter('')
   E(null);await refresh()
  })
 }
 const staff=home&&home.me.access!=='Member',people=home?.people||[]
 const players=room?.players||[],n=players.length,host=room?.host,round=room?.round
 const mine=players.find(p=>p.mine)
 const roles={mafia:Math.floor(n/3),doctor:1,detective:1,...counts}
 const villagers=n-roles.mafia-roles.doctor-roles.detective
 if(demo)return <main><Teams exit={()=>preview(false)}/></main>
 return <main>
 {error&&<p role="alert">{error}</p>}
 <fieldset disabled={busy&&!!home}>
 {busy&&!home?<div role="status">Opening games…</div>:!home?<button onClick={()=>run(()=>refresh(''))}>Load guest list</button>:<>
 {!code&&!edit&&<><p>{isLocal?'Host · Saved on this computer':'Host · Encrypted online'}</p>{home.links?.length>0&&<details className="sharing"><summary>Share the scoreboard</summary><p>{isLocal?'Send this link to guests on the same Wi-Fi. It changes when the server restarts.':'Send this link to guests to follow live team scores.'}</p>{home.links.map(link=><div key={link}><a href={link} target="_blank" rel="noreferrer">{link}</a><button className="soft" onClick={async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText(link);b.textContent='Copied'}catch{prompt('Copy this link',link)}}}>Copy link</button></div>)}</details>}<nav>{['Teams','Mafia','Treasure Hunt'].map(x=><button key={x} aria-pressed={x===page} onClick={()=>{P(x);run(()=>refresh())}}>{x}</button>)}</nav></>}
 {page==='Treasure Hunt'?<Hunt/>:page==='Teams'?<Teams people={people} staff={staff} rpc={localTeams}/>:!code?<>
 <h1>Play Mafia</h1>
 {home.rooms.map(pin=><button key={pin} onClick={()=>run(()=>enter(pin))}>Return to room {pin}</button>)}
 <p>Pass this device to each player to see their role.</p>
 {staff&&<button className="soft" onClick={()=>act('create')}>Host a new game</button>}
 </>:<>
 <button className="plain" onClick={()=>run(()=>enter(''))}><ArrowLeft/> Back to Mafia</button>
 <section className="center">Room <b className="pin">{code}</b><p>{round?'Round '+round:'Add players below'}</p>
 {mine?.role&&<button onClick={()=>K(mine)}><Eye/>See my role</button>}
 {mine?.out&&<p>You’re out. Keep your role secret.</p>}</section>
 {room&&<>
 {host&&!round&&people.length>0&&<button className="soft" onClick={()=>act('guests')}>Add guests by name</button>}
 {host&&!round&&<form onSubmit={e=>{e.preventDefault();act('manual',{name:e.target.player.value});e.target.reset()}}>
 <label>Add a player<input name="player" required maxLength={60} placeholder="Player name"/></label><button className="soft">Add player</button></form>}
 <h2>{players.filter(p=>!p.out).length} playing</h2>
 {players.map(p=><article key={p.id}><div><b>{p.name}{p.mine?' (you)':''}</b>{p.out&&<small>Out in round {p.out}</small>}</div>
 {host&&!round&&<button className="soft" onClick={()=>act('remove',{id:p.id})}>Remove</button>}
 {host&&!!round&&!p.out&&p.manual&&<button className="soft" onClick={()=>act('show',{id:p.id,name:p.name})}>Show role</button>}
 {host&&!!round&&(!p.out||p.out===round)&&<button className="soft" onClick={()=>{if(p.out||confirm('Mark '+p.name+' out?'))act(p.out?'undo':'out',{id:p.id})}}>{p.out?'Undo':'Out'}</button>}</article>)}
 {host&&!round&&<section><h2>Roles</h2>{Object.entries(roles).map(([key,value])=><label className="row" key={key}>{key}<input type="number" min={key==='mafia'?1:0} max={n} value={value} onChange={e=>D({...counts,[key]:Number(e.target.value)})}/></label>)}
 <p>{Math.max(0,villagers)} villagers</p>
 <button className="plain" onClick={()=>D({})}>Reset counts</button>
 <button disabled={n<4||villagers<1||roles.mafia<1||Object.values(roles).some(x=>x<0||!Number.isInteger(x))} onClick={()=>act('start',{...roles,count:n})}>{n<4?'Need 4 players':villagers<1?'Leave room for a villager':'Start game'}</button></section>}
 {host&&!!round&&<button onClick={()=>act('next')}>Next round</button>}
 {host&&<button className="plain" onClick={()=>confirm('Close room and clear this game?')&&act('close')}>Close room</button>}
 </>}</>}
 </>}
 </fieldset>
 {card&&<dialog ref={el=>{if(el&&!el.open)el.showModal()}} onCancel={()=>K(null)}><p>{card.name}</p>{card.covered?<button onClick={()=>K({...card,covered:false})}>See my role</button>:<><h1>{card.role}</h1><p>{tips[card.role]}</p></>}<button onClick={()=>K(null)}>Hide role</button></dialog>}
 </main>
}
