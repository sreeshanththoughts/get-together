import Hunt from './Hunt.jsx'
import Teams from './Teams.jsx'
import Mafia from './Mafia.jsx'
import {request,isLocal} from './client.js'
import React,{useEffect,useState,useRef} from 'react'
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
 return <main><header><strong>2026 Get Together</strong></header><img className="family-art" src="/family.webp" alt="2026 Family Get Together"/><Teams staff={false} people={people} rpc={read}/></main>
}

export default function Family(){
 return ticket?<Scoreboard/>:<Event/>
}

function Event(){
 const [home,H]=useState(),[room,R]=useState(),[code,C]=useState(sessionStorage.room||'')
 const [page,P]=useState(code?'Mafia':'Teams')
 const [busy,B]=useState(true),[error,F]=useState('')
 const [card,K]=useState()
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
  if(!home||busy)return
  const timer=setInterval(()=>{
   if(!document.hidden)refresh().catch(e=>{F(e.message);K(null)})
  },code?3000:20000)
  return ()=>clearInterval(timer)
 },[code,busy,!!home])
 function enter(pin){
  sessionStorage.room=pin;C(pin);R(null);K(null);P('Mafia');return run(()=>refresh(pin))
 }
 function act(action,args={}){
  run(async()=>{
   const result=await call(action,{code,round:room?.round,...args})
   if(action==='show'){if(result)K({name:args.name,role:result,covered:true});return}
   if(action==='create'||action==='join')return enter(action==='create'?result:args.code)
   if(action==='close'||action==='leave')return enter('')
   await refresh()
  })
 }
 const staff=home&&home.me.access!=='Member',people=home?.people||[]
 if(demo)return <main><Teams exit={()=>preview(false)}/></main>
 return <main>
 {error&&<p role="alert">{error}</p>}
 <fieldset disabled={busy&&!!home}>
 {busy&&!home?<div className="waiting" role="status"><img src="/family.webp" alt="2026 Family Get Together"/>Opening games…</div>:!home?<button onClick={()=>run(()=>refresh(''))}>Load guest list</button>:<>
 {!code&&<><p>{isLocal?'Host · Saved on this computer':'Host · Encrypted online'}</p>{home.links?.length>0&&<details className="sharing"><summary>Share the scoreboard</summary><p>{isLocal?'Send this link to guests on the same Wi-Fi. It changes when the server restarts.':'Send this link to guests to follow live team scores.'}</p>{home.links.map(link=><div key={link}><a href={link} target="_blank" rel="noreferrer">{link}</a><button className="soft" onClick={async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText(link);b.textContent='Copied'}catch{prompt('Copy this link',link)}}}>Copy link</button></div>)}</details>}<nav>{['Teams','Mafia','Treasure Hunt'].map(x=><button key={x} aria-pressed={x===page} onClick={()=>{P(x);run(()=>refresh())}}>{x}</button>)}</nav></>}
 {page==='Treasure Hunt'?<Hunt/>:page==='Teams'?<Teams people={people} staff={staff} rpc={localTeams}/>:<Mafia home={home} room={room} code={code} people={people} staff={staff} enter={enter} act={act}/>}
 </>}
 </fieldset>
 {card&&<dialog ref={el=>{if(el&&!el.open)el.showModal()}} onCancel={()=>K(null)}><p>{card.name}</p>{card.covered?<button onClick={()=>K({...card,covered:false})}>See my role</button>:<><h1>{card.role}</h1><p>{tips[card.role]}</p></>}<button onClick={()=>K(null)}>Hide role</button></dialog>}
 </main>
}
