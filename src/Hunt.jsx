import React,{useState,useEffect} from 'react'
import {colors} from './eventTools'
import {request,isLocal} from './client.js'
export default function Hunt({ticket=''}){
 const [state,show]=useState(),[error,fail]=useState(''),[busy,lock]=useState(false)
 const guest=!!ticket
 async function send(type='read',args={}){
  if(type!=='read'){lock(true);fail('')}
  try{
   const d=await request('hunt',{...args,type,version:state?.version},ticket)
   show(prev=>!guest&&prev?.version>d.version?prev:d)
   return true
  }catch(e){fail(e.message)}finally{if(type!=='read')lock(false)}
 }
 useEffect(()=>{
  send()
  if(guest)return
  const id=setInterval(()=>{if(!document.hidden)send()},5000)
  return ()=>clearInterval(id)
 },[])
 const prize=state?.prize?'₹'+Number(state.prize).toLocaleString('en-IN'):'To be announced'
 const join=<form onSubmit={async e=>{
  e.preventDefault()
  const f=e.currentTarget
  if(await send('join',Object.fromEntries(new FormData(f))))f.reset()
 }}>
 <label>Player name<input required maxLength={50} name="name" placeholder="First name and initial"/></label>
 {!guest&&<label>Chit<select name="team"><option value="draw">Random digital chit</option>{colors.map((c,i)=><option key={c} value={i}>Paper chit · {c}</option>)}</select></label>}
 <button disabled={busy}>{guest?'Join & draw my chit':'Add player'}</button></form>
 return <main className="hunt">{guest&&<img className="family-art" src="/family.webp" alt="2026 Family Get Together"/>}<h2>Treasure Hunt</h2><p>Hosted by Murali · Prize {prize}</p>
 {error&&<p role="alert">{error}</p>}
 {guest?state&&(state.team==null?join:<section><h2>Your team is {colors[state.team]}</h2>Meet Murali for your first clue.</section>):state&&<>
 <p>Teams are separate from the main games. Each team solves a clue to find the next one. The first team to return with the final token wins.</p>
 <form onSubmit={e=>{e.preventDefault();send('prize',{prize:e.target.elements.prize.value})}}>
 <label>Prize money (₹)<input key={state.prize} defaultValue={state.prize} name="prize" type="number" min="0" max="9999999" step="0.01"/></label><button disabled={busy}>Save prize</button>
 <small>Record the actual payout separately in Expenses.</small></form>
 {state.winner===null?<><button disabled={busy} onClick={()=>send('open')}>{state.open?'Close phone sign-ups':'Open phone sign-ups'}</button>
 {state.open&&<section>{isLocal?'Share only with interested players on the same Wi-Fi. The link changes on server restart.':'Share this link with interested players so they can join and draw a digital chit.'}
 {state.links.length?state.links.map(url=><div className="hunt-link" key={url}><label>Join link<input readOnly value={url} onFocus={e=>e.target.select()}/></label><button type="button" className="soft" onClick={async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText(url);b.textContent='Copied'}catch{prompt('Copy this link',url)}}}>Copy link</button></div>):<p>Connect to Wi-Fi for a phone link. You can still enter players here.</p>}</section>}
 {join}</>:<section><b>Winner · {colors[state.winner]} · {prize}</b><button className="soft" onClick={()=>send('winner',{team:null})}>Clear winner</button></section>}
 <h2>{state.players.length} players</h2>
 <div className="team-grid">{colors.map((c,i)=>{
 const players=state.players.filter(p=>p.team===i)
 return <div key={c} className={'roster tone'+i}><b>{c} · {players.length}</b>
 {players.map(p=><div key={p.id}>{p.name}{state.winner===null&&<button disabled={busy} className="plain" aria-label={'Remove '+p.name} onClick={()=>confirm('Remove '+p.name+'?')&&send('remove',{id:p.id})}>×</button>}</div>)}
 {!!players.length&&state.winner===null&&<button disabled={busy} onClick={()=>confirm('Declare '+c+' the winner and close sign-ups?')&&send('winner',{team:i})}>Winner</button>}</div>
 })}</div></>}
 </main>
}
