import Rosters from './Rosters.jsx'
import Ideas from './Ideas.jsx'
import {ideas} from './gameIdeas.js'
import React,{useState,useEffect} from 'react'
import {Setup,Swap,Guide,Pairs} from './TeamSetup.jsx'
import {draw,rounds,prompts,total,most,order,limits,portraits,available,nextRound} from './games'
import './teams.css'

const samples='Ravi Lakshmi Raju Padma Sita Madhu Vani Kiran Anand Uma Geetha Ramesh Radha Balu Sudha Mani'.split(' ').map((name,i)=>({name,id:String(i),age:i>=12?'Kid':'Adult'}))
const empty={teams:[],history:[],live:null}
const labels=['Team name','Team sound','Symbol, gesture or dance step']
function Clock({end}){
 const [now,tick]=useState(Date.now())
 useEffect(()=>{const id=setInterval(()=>tick(Date.now()),250);return ()=>clearInterval(id)},[])
 const s=Math.max(0,Math.ceil((end-now)/1000))
 return <strong className="clock">{s?Math.floor(s/60)+':'+String(s%60).padStart(2,'0'):'Time’s up!'}</strong>
}
export default function Teams({people=samples,staff=true,rpc,exit}){
 const demo=!rpc
 const [snap,set]=useState(demo?{board:{...empty,teams:draw(samples.map(p=>p.id))},revision:0}:null)
 const [error,fail]=useState(''),[busy,wait]=useState(false),[kind,choose]=useState(0),[prompt,ask]=useState(prompts[0])
 const [points,price]=useState(10),[winners,vote]=useState([]),[cups,count]=useState(['','','',''])
 const [offset,sync]=useState(0),[party,setParty]=useState(ideas[0][1])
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
    if(changes.live?.deadline==='start')changes.live.deadline=Date.now()+changes.live.seconds*1000
    set({board:changes,revision:snap.revision+1})
   }else receive(await rpc({expected:snap.revision,changes}))
  }catch(e){fail(e.message)}finally{wait(false)}
 }
 const {teams,history,live}=snap?.board||empty
 useEffect(()=>{vote([]);count(['','','',''])},[live?.id])
 const name=id=>!id?"Unassigned":people.find(p=>p.id===id)?.name||'Guest'
 const rank=teams.map((t,i)=>({...t,i,score:total(history,i)})).sort((a,b)=>b.score-a.score)
 const turn=history.filter(h=>h.kind===kind).length
 const complete=turn>=limits[kind]
 const [seconds,duration]=useState(90)
 useEffect(()=>{if(!live){choose(nextRound(history));const last=history.filter(h=>h.kind===0).at(-1);ask(prompts[last?(prompts.indexOf(last.title)+1)%prompts.length:0])}},[history.length,live?.id])
 
 function announce(e){
  e.preventDefault()
  const form=new FormData(e.target)
  const players=teams.map((t,i)=>form.getAll('team'+i))
  if(complete)return
  if(teams.some(t=>!t.members.length))return fail('Add at least one player to every team.')
  if([1,2].includes(kind)&&players.some(([a,b],i)=>{
    const eligible=available(teams[i],history)
    return a===b||!eligible.includes(a)||!eligible.includes(b)
  }))return fail('Choose two different unused players per team.')
  
  const title=[prompt.trim(),'Cup statue · '+(turn+1),'Portrait · '+portraits[turn],form.get('dance')?.trim(),form.get('quiz')?.trim(),party.trim()][kind]
  if(!title)return fail('Enter a challenge.')
  save({live:{kind,seconds,title,points:Number(points),players,id:Date.now(),revealed:kind!==0}})
 }
 function award(){
  if(live.kind===1&&Date.now()<live.deadline+offset)return fail('Wait for the timer to finish before awarding points.')
  const selected=live.kind===1?most(cups.map(Number)):winners
  if(!selected.length&&live.kind!==1)return fail('Choose a winner or cancel this turn.')
  if(!confirm(!selected.length?'No cups balanced. Record a zero-point turn?':'Give '+live.points+' points to '+selected.map(i=>teams[i].name).join(', ')+'?'))return
  save({history:[...history,{...live,winners:selected,cups:live.kind===1?cups:null}],live:null})
  
 }
 return <div className="games">
 {demo&&<><button className="plain" onClick={exit}>← Back</button><small>Practice game · Sample guests · Resets when you leave</small></>}
 {!live&&<><Ideas useIdea={staff&&teams.length>0?title=>{choose(5);setParty(title)}:undefined} actionLabel="Play this game"/><Guide/></>}
 {error&&<p role="alert" onClick={()=>fail('')}>{error}</p>}
 {!snap?'Loading teams…':<fieldset disabled={busy}>
 {!teams.length&&!staff&&<p>The host will draw four teams here.</p>}
 {live&&<section className="live">
 <strong>{rounds[live.kind]} · {live.points} pts</strong>
 <h2 aria-live="polite">{live.revealed?live.title:'Captains, get ready!'}</h2>
 {live.kind===0&&!live.revealed&&staff&&<><p>Host preview · {live.title}</p><button onClick={()=>save({live:{...live,revealed:true}})}>Reveal challenge</button></>}
 {live.kind===1&&(live.deadline?<Clock end={live.deadline+offset}/>:staff?<button onClick={()=>save({live:{...live,deadline:'start'}})}>Start {live.seconds||90} seconds</button>:<p>Waiting for the timer</p>)}
 {teams.map((t,i)=><p key={i}><b>{t.name}</b> · {live.players[i].length?live.players[i].map(name).join(' + '):'Team activity'}</p>)}
 {staff&&live.revealed&&<><h2>{['First captain back','Cups still balanced','Judges’ picks','Winning teams','Correct answers','Winning teams'][live.kind]}</h2>
 {teams.map((t,i)=>live.kind===1?<label key={i} className="row">{t.name}<input aria-label={t.name+' cups'} type="number" min="0" inputMode="numeric" value={cups[i]} onChange={e=>count(cups.map((x,j)=>i===j?e.target.value:x))}/></label>:<button key={i} aria-pressed={winners.includes(i)} onClick={()=>vote(live.kind===0?[i]:winners.includes(i)?winners.filter(x=>x!==i):[...winners,i])}>{t.name}</button>)}
 {live.kind===1&&<p>Highest count wins. Tied teams each get full points.</p>}
 <button disabled={live.kind===1?(!live.deadline||cups.some(x=>x===''||+x<0||!Number.isInteger(+x))):!winners.length} onClick={award}>Award {live.points} points</button></>}
 {staff&&<button className="plain" onClick={()=>confirm('Cancel this turn without scoring?')&&save({live:null})}>Cancel turn</button>}
 </section>}
 {staff&&!live&&!history.length&&<Setup people={people} submit={save} existing={!!teams.length}/>}
 {staff&&<Rosters people={people} teams={teams} save={save} locked={!!live||!!history.length} score={i=>total(history,i)}/>}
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
 {['name','sound','gesture'].map((k,i)=><label key={k}>{labels[i]}<input name={k} required={k!=='sound'} maxLength={60} defaultValue={t[k]}/></label>)}
 <label>Captain<select name="captain" defaultValue={t.captain}>{t.members.map(id=><option value={id} key={id}>{name(id)}</option>)}</select></label>
 <button>Save team</button></form>}</details>)}
 <small>Open each team above to save its chosen captain, name, cheer and gesture.</small></>}
 {staff&&!live&&teams.length>0&&!history.length&&<Swap teams={teams} save={save} name={name}/>}
 {staff&&!live&&teams.length>0&&<form onSubmit={announce}>
 <h2>Next turn</h2>
 <small>Bring it! {history.filter(h=>h.kind===0).length}/6 · Portraits {history.filter(h=>h.kind===2).length}/4 · Cups {history.filter(h=>h.kind===1).length}/2</small>
 <select aria-label="Game" value={kind} onChange={e=>choose(Number(e.target.value))}>{order.map((k,i)=><option value={k} key={k}>{i+1}. {rounds[k]}</option>)}</select>
 {kind===0&&<><p>Call {Math.min(turn+1,6)} of 6. Announce points before revealing the item. After five calls you can switch to portraits.</p>
 <select aria-label="Ideas" value={prompts.includes(prompt)?prompt:''} onChange={e=>ask(e.target.value)}><option value="">Write your own</option>{prompts.map(p=><option key={p}>{p}</option>)}</select>
 <label>Challenge<input required maxLength={120} value={prompt} onChange={e=>ask(e.target.value)}/></label></>}
 {!complete&&kind===1&&<label>Turn {turn+1} of 2 · Timer<select value={seconds} onChange={e=>duration(+e.target.value)}><option value="60">60 seconds</option><option value="90">90 seconds</option></select></label>}
 {!complete&&kind===2&&<p>Turn {turn+1} of 4 · {portraits[turn]}. Choose a new artist and guide from each team.</p>}
 {kind===3&&<label>Dance step or leaders<input name="dance" required defaultValue="Follow the leaders · Teen Maar"/></label>}
 {kind===4&&<label>Quiz question<input name="quiz" required placeholder="Enter the host’s question"/></label>}
 {kind===5&&<><select aria-label="Party game ideas" value={ideas.some(x=>x[1]===party)?party:''} onChange={e=>setParty(e.target.value)}><option value="">Write your own</option>{ideas.map(([g,t])=><option key={t} value={t}>{g} · {t}</option>)}</select>
 <label>Game title<input required maxLength={120} value={party} onChange={e=>setParty(e.target.value)} placeholder="e.g. Musical chairs, Tambola"/></label></>}
 {!complete&&(kind===1||kind===2)&&<Pairs key={kind+'-'+turn} {...{teams,history,kind,turn,people,name}}/>}
 {kind===0&&teams.map((t,i)=><input key={i} type="hidden" name={'team'+i} value={t.captain}/>)}
 <label>Points per winner<input type="number" min="1" max="1000" inputMode="numeric" required value={points} onChange={e=>price(e.target.value)}/></label>
 <button disabled={complete||teams.some(t=>!t.members.length)}>{complete?'Round complete':kind===0?'Announce points':'Open turn'}</button>
 {kind===2&&!complete&&<button type="button" className="soft" onClick={()=>confirm('Skip '+portraits[turn]+' without scoring?')&&save({history:[...history,{kind,id:Date.now(),title:portraits[turn]+' · Skipped',players:[],winners:[],points:0}]})}>Skip this portrait</button>}</form>}
 {history.length>0&&<section><h2>Results</h2>{[...history].reverse().map(h=><p key={h.id}><b>{h.title}</b><br/>{h.winners.length?h.winners.map(i=>teams[i].name).join(', ')+' +'+h.points:'No points'}{h.cups&&<small>{h.cups.map((x,i)=>teams[i].name+' '+x).join(' · ')}</small>}</p>)}
 {staff&&!live&&<button className="soft" onClick={()=>confirm('Undo the latest score?')&&save({history:history.slice(0,-1)})}>Undo last score</button>}</section>}
 {staff&&!live&&history.length>0&&<button className="plain" onClick={()=>confirm('Reset all team scores and results?')&&save({history:[]})}>Reset scores</button>}

 </fieldset>}</div>
}
