import React,{useState,useEffect} from 'react'
import {ArrowLeft,Eye,Moon,Sun,UserMinus,Users} from 'lucide-react'
import './mafia.css'

export default function Mafia({home,room,code,people,staff,enter,act}){
 const [counts,setCounts]=useState({})
 const [pickedId,setPickedId]=useState('')
 const [phase,setPhase]=useState('night')
 const [selected,setSelected]=useState([])
 const [filter,setFilter]=useState('')
 const [dropName,setDropName]=useState('')

 const players=room?.players||[],n=players.length,host=room?.host,round=room?.round
 const alive=players.filter(p=>!p.out)
 const eliminated=players.filter(p=>p.out).sort((a,b)=>b.out-a.out)
 const available=people.filter(g=>!players.some(p=>p.name.toLowerCase()===g.name.toLowerCase())).sort((a,b)=>a.name.localeCompare(b.name))

 useEffect(()=>{setCounts({});setPickedId('');setSelected([]);setFilter('')},[code])
 useEffect(()=>{
  if(pickedId&&!alive.some(p=>p.id===pickedId))setPickedId('')
 },[players.length,round,alive.length])

 const roles={mafia:Math.max(1,Math.floor(n/3)),doctor:1,detective:1,...counts}
 const villagers=n-roles.mafia-roles.doctor-roles.detective
 const activeSeat=alive.find(p=>p.id===pickedId)||null
 const tablePlayers=round?alive:players

 function seatStyle(i,total){
  const angle=(2*Math.PI*i)/Math.max(total,1)-Math.PI/2
  const radius=total>12?40:37
  return {left:(50+radius*Math.cos(angle))+'%',top:(50+radius*Math.sin(angle))+'%'}
 }

 function togglePick(name){
  setSelected(prev=>prev.includes(name)?prev.filter(x=>x!==name):[...prev,name])
 }

 if(!code)return <>
  <h1>Play Mafia</h1>
  {home.rooms.map(pin=><button key={pin} onClick={()=>enter(pin)}>Return to room {pin}</button>)}
  <p>Select players from the guest dropdown, seat everyone around the round table, pass the device for private role checks, and eliminate suspects round by round.</p>
  {staff&&<button onClick={()=>act('create')}>Host a new game</button>}
 </>

 return <>
  <button className="plain" onClick={()=>enter('')}><ArrowLeft/> Back to Mafia</button>
  <section>
   <div className="mafia-head">
    <div>Room <b className="pin" style={{display:'inline',fontSize:'1.5rem'}}>{code}</b></div>
    <span>{round?`Round ${round} · ${alive.length} on table`:`Setup · ${players.length} seated`}</span>
   </div>
   {!!round&&<>
    <div className="mafia-phase">
     <button type="button" aria-pressed={phase==='night'} onClick={()=>setPhase('night')}><Moon size={16}/> Night phase</button>
     <button type="button" aria-pressed={phase==='day'} onClick={()=>setPhase('day')}><Sun size={16}/> Day vote</button>
    </div>
    <div className={'mafia-script '+(phase==='night'?'night':'')}>
     {phase==='night'
      ?'Night: Everyone closes their eyes. 1) Mafia wakes and picks a target. 2) Doctor wakes and chooses someone to protect. 3) Detective checks one suspect.'
      :'Day: Everyone wakes up! Announce who was saved or sent back from the table, discuss clues, and vote one suspect out.'}
    </div>
   </>}
  </section>

  {room&&<>
   {host&&!round&&<section>
    <h2>Select players</h2>
    {available.length>0?<><label>Pick a guest from dropdown
     <select value={dropName} onChange={e=>{
      const name=e.target.value
      setDropName('')
      if(name)act('guests',{names:[name]})
     }}>
      <option value="">Choose a guest to seat ({available.length} available)…</option>
      {available.map(g=><option key={g.id} value={g.name}>{g.name}{g.age==='Kid'?' · Kid':''}</option>)}
     </select>
    </label>
    <details>
     <summary><span className="mafia-summary"><Users size={16}/> Pick multiple guests at once</span></summary>
     <input type="search" placeholder="Filter guest list" value={filter} onChange={e=>setFilter(e.target.value)}/>
     <div className="mafia-quick-btns">
      <button type="button" className="soft" onClick={()=>setSelected(available.filter(g=>g.age==='Adult').map(g=>g.name))}>All adults</button>
      <button type="button" className="soft" onClick={()=>setSelected(available.map(g=>g.name))}>All guests</button>
      <button type="button" className="soft" onClick={()=>setSelected([])}>Clear</button>
     </div>
     <div className="mafia-checklist">
      {available.filter(g=>g.name.toLowerCase().includes(filter.trim().toLowerCase())).map(g=><label key={g.id}>
       <input type="checkbox" checked={selected.includes(g.name)} onChange={()=>togglePick(g.name)}/>
       <span>{g.name}{g.age==='Kid'?' (Kid)':''}</span>
      </label>)}
     </div>
     <button type="button" disabled={!selected.length} onClick={()=>{const names=selected;setSelected([]);act('guests',{names})}}>Add {selected.length||0} selected to table</button>
    </details></>:<p>All listed guests are already seated at the table.</p>}
    <form style={{padding:0,border:'none',margin:'12px 0 0'}} onSubmit={e=>{e.preventDefault();act('manual',{name:e.target.player.value});e.target.reset()}}>
     <label>Or add a walk-in player<input name="player" required maxLength={60} placeholder="Player name"/></label>
     <button className="soft">Add player</button>
    </form>
   </section>}

   <section>
    <h2>{round?`Round Table · ${alive.length} remaining`:`Round Table Preview · ${players.length} seated`}</h2>
    {tablePlayers.length===0?<p>No players at the table yet. Select guests above to seat them around the table.</p>:<>
     <div className={'mafia-stage '+(round&&phase==='night'?'night':'')}>
      <div className="mafia-table-ring">
       <b>{round?`Round ${round}`:'Mafia Table'}</b>
       <small>{round?(phase==='night'?'Night phase':'Day discussion'):`${tablePlayers.length} players`}</small>
       <small>{round?`${alive.length} alive`:(tablePlayers.length<4?'Need 4+ to start':'Ready')}</small>
      </div>
      {tablePlayers.map((p,i)=><button
       key={p.id}
       type="button"
       style={seatStyle(i,tablePlayers.length)}
       className={'mafia-seat'+(tablePlayers.length>12?' compact':'')+(pickedId===p.id?' selected':'')}
       onClick={()=>setPickedId(pickedId===p.id?'':p.id)}
      >
       <span className="mafia-seat-dot">{p.name[0].toUpperCase()}</span>
       <span>{p.name}</span>
      </button>)}
     </div>
     <small>{round?(round===1?'Tap any seat to check their private role or eliminate them from the table.':'Tap any seated player to reveal their role or eliminate them.'):'Tap any seat to remove a player before starting.'}</small>
    </>}

    {activeSeat&&<div className="mafia-tray">
     <b>{activeSeat.name}</b> · {round?'Seated at the table':'Ready for game'}
     <div className="mafia-tray-actions">
      {host&&!round&&<button type="button" className="soft" onClick={()=>{setPickedId('');act('remove',{id:activeSeat.id})}}><UserMinus size={16}/> Remove from table</button>}
      {host&&!!round&&activeSeat.manual&&<button type="button" onClick={()=>act('show',{id:activeSeat.id,name:activeSeat.name})}><Eye size={16}/> Show secret role</button>}
      {host&&!!round&&<button type="button" className="soft" onClick={()=>{if(confirm(`Eliminate ${activeSeat.name} from the table in Round ${round}?`)){setPickedId('');act('out',{id:activeSeat.id})}}}><UserMinus size={16}/> Eliminate (Out)</button>}
      <button type="button" className="plain" onClick={()=>setPickedId('')}>Close</button>
     </div>
    </div>}
   </section>

   {!!round&&<section className="mafia-bench">
    <h2>Eliminated · Sent back ({eliminated.length})</h2>
    {!eliminated.length?<p>Nobody has been eliminated yet. Eliminated players move here off the table.</p>:
     <div className="mafia-out-list">
      {eliminated.map(p=><div key={p.id} className="mafia-out-card">
       <div><b>{p.name}</b><small>Out in round {p.out}</small></div>
       {host&&p.out===round&&<button type="button" className="soft" onClick={()=>act('undo',{id:p.id})}>Bring back (Undo)</button>}
      </div>)}
     </div>}
   </section>}

   {host&&!round&&<section>
    <h2>Game & Role Setup</h2>
    <details style={{margin:'0 0 12px'}}><summary>How to play Mafia</summary><p>1. Seat at least 4 players and choose role counts.<br/>2. Start the game and pass the device so each seated player taps their seat and checks their secret role.<br/>3. Alternate Night (Mafia picks a target, Doctor saves, Detective checks) and Day (discuss and vote one player off the table).</p></details>
    {Object.entries(roles).map(([key,value])=><label className="row" key={key}>{key}<input type="number" min={key==='mafia'?1:0} max={n} value={value} onChange={e=>setCounts({...counts,[key]:Number(e.target.value)})}/></label>)}
    <p>{Math.max(0,villagers)} villagers</p>
    <button className="plain" onClick={()=>setCounts({})}>Reset counts</button>
    <button disabled={n<4||villagers<1||roles.mafia<1||Object.values(roles).some(x=>x<0||!Number.isInteger(x))} onClick={()=>act('start',{...roles,count:n})}>{n<4?'Need at least 4 players':villagers<1?'Leave room for a villager':'Deal roles & start game'}</button>
   </section>}

   {host&&!!round&&<button onClick={()=>{setPickedId('');setPhase('night');act('next')}}>Advance to Round {round+1}</button>}
   {host&&<button className="plain" onClick={()=>confirm('Close room and clear this game?')&&act('close')}>Close room</button>}
  </>}
 </>
}
