import React,{useState,useEffect} from 'react'
import {draw,rounds,prompts,total,most} from './games'
import './teams.css'

const samples='Ravi Lakshmi Raju Padma Sita Madhu Vani Kiran Anand Uma Geetha Ramesh Radha Balu Sudha Mani'.split(' ').map((name,i)=>({name,id:String(i),age:'Adult'}))
const empty={teams:[],history:[],live:null}
const labels=['Team name','Team sound','Symbol, gesture or dance step']
function Clock({end}){
 const [now,tick]=useState(Date.now())
 useEffect(()=>{const id=setInterval(()=>tick(Date.now()),250);return ()=>clearInterval(id)},[])
 const s=Math.max(0,Math.ceil((end-now)/1000))
 return <strong className="clock">{s?Math.floor(s/60)+':'+String(s%60).padStart(2,'0'):'Time’s up!'}</strong>
}
function Setup({people,submit,existing}){
 const [ids,set]=useState(people.filter(p=>p.age==='Adult').map(p=>p.id))
 return <details open={!existing}><summary>Choose players · {ids.length}</summary>
 <p>Choose at least four guests. Adults are selected. Untick anyone sitting out, including the host.</p>
 {people.map(p=><label className="pick" key={p.id}><input type="checkbox" checked={ids.includes(p.id)} onChange={e=>set(e.target.checked?[...ids,p.id]:ids.filter(id=>id!==p.id))}/>{p.name} {p.age==='Kid'?'(kid)':''}</label>)}
 <button disabled={ids.length<4} onClick={()=>{if(!existing||confirm('Replace all four teams?'))submit({teams:draw(ids)})}}>Shuffle into 4 teams</button></details>
}
export default function Teams({people=samples,staff=true,rpc,exit}){
 const demo=!rpc
 const [snap,set]=useState(demo?{board:{...empty,teams:draw(samples.map(p=>p.id))},revision:0}:null)
 const [error,fail]=useState(''),[busy,wait]=useState(false),[kind,choose]=useState(0),[prompt,ask]=useState(prompts[0])
 const [points,price]=useState(10),[winners,vote]=useState([]),[cups,count]=useState(['','','',''])
 const [offset,sync]=useState(0)
 function receive(data){
  set(old=>!old||old.revision<data.revision?data:old)
  sync(Date.now()-data.now)
 }
 useEffect(()=>{
  if(demo)return
  let stopped=false
  async function read(){
   try{const data=await rpc({});if(!stopped)receive(data)}catch(e){if(!stopped)fail(e.message)}
  }
  read()
  const timer=setInterval(()=>{if(!document.hidden)read()},3000)
  return ()=>{stopped=true;clearInterval(timer)}
 },[])
 async function save(patch){
  const changes={...snap.board,...patch}
  wait(true);fail('')
  try{
   if(demo){
    if(changes.live?.deadline==='start')changes.live.deadline=Date.now()+90000
    set({board:changes,revision:snap.revision+1})
   }else receive(await rpc({expected:snap.revision,changes}))
  }catch(e){fail(e.message)}finally{wait(false)}
 }
 const {teams,history,live}=snap?.board||empty
 useEffect(()=>{vote([]);count(['','','',''])},[live?.id])
 const name=id=>people.find(p=>p.id===id)?.name||'Guest'
 const rank=teams.map((t,i)=>({...t,i,score:total(history,i)})).sort((a,b)=>b.score-a.score)
 const portraits=history.filter(h=>h.kind===2).length
 function announce(e){
  e.preventDefault()
  const form=new FormData(e.target)
  const players=teams.map((t,i)=>form.getAll('team'+i))
  if(kind===1&&players.some(a=>a[0]===a[1]))return fail('Choose two different people per team.')
  const title=[prompt.trim(),rounds[1],'Portrait '+(portraits+1),form.get('dance')?.trim()][kind]
  if(!title)return fail('Enter a challenge.')
  save({live:{kind,title,points:Number(points),players,id:Date.now(),revealed:kind!==0}})
 }
 function award(){
  const selected=live.kind===1?most(cups.map(Number)):winners
  if(!selected.length)return fail('Choose a winner or cancel this turn.')
  if(!confirm('Give '+live.points+' points to '+selected.map(i=>teams[i].name).join(', ')+'?'))return
  save({history:[...history,{...live,winners:selected,cups:live.kind===1?cups:null}],live:null})
  if(live.kind===0)ask(prompts[(prompts.indexOf(live.title)+1)%prompts.length])
 }
 return <div className="games">
 {demo&&<><button className="plain" onClick={exit}>← Back</button><small>Practice game · Sample guests · Resets when you leave</small></>}
 <h1>Team games</h1>
 {error&&<p role="alert" onClick={()=>fail('')}>{error}</p>}
 {!snap?'Loading teams…':<fieldset disabled={busy}>
 {!teams.length&&!staff&&<p>The host will draw four teams here.</p>}
 {live&&<section className="live">
 <strong>{rounds[live.kind]} · {live.points} pts</strong>
 <h2 aria-live="polite">{live.revealed?live.title:'Captains, get ready!'}</h2>
 {live.kind===0&&!live.revealed&&staff&&<><p>Host preview · {live.title}</p><button onClick={()=>save({live:{...live,revealed:true}})}>Reveal challenge</button></>}
 {live.kind===1&&(live.deadline?<Clock end={live.deadline+offset}/>:staff?<button onClick={()=>save({live:{...live,deadline:'start'}})}>Start 90 seconds</button>:<p>Waiting for the timer</p>)}
 {teams.map((t,i)=><p key={i}><b>{t.name}</b> · {live.players[i].map(name).join(' + ')}</p>)}
 {staff&&live.revealed&&<><h2>{['First captain back','Cups still balanced','Judges’ picks','Winning teams'][live.kind]}</h2>
 {teams.map((t,i)=>live.kind===1?<label key={i} className="row">{t.name}<input aria-label={t.name+' cups'} type="number" min="0" inputMode="numeric" value={cups[i]} onChange={e=>count(cups.map((x,j)=>i===j?e.target.value:x))}/></label>:<button key={i} aria-pressed={winners.includes(i)} onClick={()=>vote(live.kind===0?[i]:winners.includes(i)?winners.filter(x=>x!==i):[...winners,i])}>{t.name}</button>)}
 {live.kind===1&&<p>Highest count wins. Tied teams each get full points.</p>}
 <button disabled={live.kind===1?(!live.deadline||cups.some(x=>x===''||+x<0||!Number.isInteger(+x))):!winners.length} onClick={award}>Award {live.points} points</button></>}
 {staff&&<button className="plain" onClick={()=>confirm('Cancel this turn without scoring?')&&save({live:null})}>Cancel turn</button>}
 </section>}
 {rank.length>0&&<><h2>Scoreboard</h2>
 {rank.map(t=><details key={t.i} className={'team team'+t.i}><summary>{t.name} <b>{t.score} pts</b></summary>
 <p>Captain · {name(t.captain)}</p><p>{t.members.map(name).join(', ')}</p>
 {t.sound&&<p>Sound · {t.sound}</p>}{t.gesture&&<p>Move · {t.gesture}</p>}
 {staff&&!live&&<form onSubmit={e=>{
 e.preventDefault();const data=Object.fromEntries(new FormData(e.target));data.name=data.name.trim()
 if(!data.name||teams.some((x,i)=>i!==t.i&&x.name.toLowerCase()===data.name.toLowerCase()))return fail('Use a different team name.')
 save({teams:teams.map((x,i)=>i===t.i?{...x,...data}:x)})
 e.target.closest('details').open=false
 }}>
 {['name','sound','gesture'].map((k,i)=><label key={k}>{labels[i]}<input name={k} required={!i} maxLength={60} defaultValue={t[k]}/></label>)}
 <label>Captain<select name="captain" defaultValue={t.captain}>{t.members.map(id=><option value={id} key={id}>{name(id)}</option>)}</select></label>
 <button>Save team</button></form>}</details>)}
 <small>Tap a team for its captain, players, sound and move.</small></>}
 {staff&&!live&&teams.length>0&&<form onSubmit={announce}>
 <h2>Next turn</h2>
 <select aria-label="Game" value={kind} onChange={e=>choose(Number(e.target.value))}>{rounds.map((r,i)=><option value={i} key={r}>{i+1}. {r}</option>)}</select>
 {kind===0&&<><p>Announce the points first. Only captains bring items. Walk and use everyday objects.</p>
 <select aria-label="Ideas" value={prompts.includes(prompt)?prompt:''} onChange={e=>ask(e.target.value)}><option value="">Write your own</option>{prompts.map(p=><option key={p}>{p}</option>)}</select>
 <label>Challenge<input required maxLength={120} value={prompt} onChange={e=>ask(e.target.value)}/></label></>}
 {kind===1&&<p>Pick a statue and a cup stacker. Stand or bend comfortably. No sitting. Balance empty disposable cups for 90 seconds.</p>}
 {kind===2&&<p>Turn {portraits+1} of 3. Blindfold each artist. Hold A4 paper on a board above the forehead and draw eyes, nose, mouth and ears. Judges choose the winners.</p>}
 {kind===3&&<label>Activity<input name="dance" required defaultValue="Copy the captain’s dance step"/></label>}
 {(kind===1||kind===2)&&teams.map((t,i)=><div key={i}><b>{t.name}</b>{(kind===1?['Statue','Stacker']:['Artist']).map((label,j)=><label key={label}>{label}<select name={'team'+i} defaultValue={t.members[(kind===2?portraits:j)%t.members.length]}>{t.members.map(id=><option key={id} value={id}>{name(id)}</option>)}</select></label>)}</div>)}
 {kind===0&&teams.map((t,i)=><input key={i} type="hidden" name={'team'+i} value={t.captain}/>)}
 <label>Points per winner<input type="number" min="1" max="1000" inputMode="numeric" required value={points} onChange={e=>price(e.target.value)}/></label>
 <button disabled={kind===2&&portraits>=3}>{kind===0?'Announce points':kind===2&&portraits>=3?'3 portraits complete':'Open turn'}</button></form>}
 {history.length>0&&<section><h2>Results</h2>{[...history].reverse().map(h=><p key={h.id}><b>{h.title}</b><br/>{h.winners.map(i=>teams[i].name).join(', ')} +{h.points}{h.cups&&<small>{h.cups.map((x,i)=>teams[i].name+' '+x).join(' · ')}</small>}</p>)}
 {staff&&!live&&<button className="soft" onClick={()=>confirm('Undo the latest score?')&&save({history:history.slice(0,-1)})}>Undo last score</button>}</section>}
 {staff&&!live&&history.length>0&&<button className="plain" onClick={()=>confirm('Reset all team scores and results?')&&save({history:[]})}>Reset scores</button>}
 {staff&&!live&&!history.length&&<Setup people={people} submit={save} existing={!!teams.length}/>}
 </fieldset>}</div>
}
