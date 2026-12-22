import React,{useState} from 'react'
import {Handle} from './Handle'
import {transfer,freshTeams} from './eventTools'
export default function Rosters({people,teams,save,locked,score}){
 const [selected,pick]=useState(''),[filter,search]=useState('')
 const decks=teams.length?teams:freshTeams()
 const name=id=>people.find(p=>p.id===id)?.name||'Guest'
 const spare=people.filter(p=>!decks.some(t=>t.members.includes(p.id)))
 function move(id,i){
  if(locked)return
  if(decks.some((t,j)=>j!==i&&t.captain===id)&&!confirm('Move this captain? The first remaining player will become captain.'))return
  const next=transfer(decks,id,i)
  pick('')
  if(next!==decks)save({teams:next})
 }
 function player(id){
  return <div key={id} className="player-chip">
   {!locked&&<Handle label={'Drag '+name(id)} zone="roster" disabled={locked} onDrop={i=>move(id,i)}>⠿</Handle>}
   <Handle label={name(id)} zone="roster" mouseOnly className="player-name" selected={selected===id} disabled={locked} onClick={()=>pick(selected===id?'':id)} onDrop={i=>move(id,i)}>{name(id)}</Handle>
  </div>
 }
 return <div className="rosters">
 <h2>Four teams</h2>
 {!locked&&<><p>Drag a grip or player onto a card, or tap a name and choose its team. Changes save automatically.</p>
 <input type="search" placeholder="Find a player" aria-label="Find a player" value={filter} onChange={e=>search(e.target.value)}/></>}
 {selected&&!locked&&<div className="destinations"><b>Move {name(selected)}</b>{decks.map((t,i)=><button key={i} onClick={()=>move(selected,i)}>{t.name}</button>)}<button onClick={()=>pick('')}>Cancel</button></div>}
 {!!spare.length&&!locked&&<details open={!teams.length}><summary>Unassigned · {spare.length}</summary><div className="spare">{spare.filter(p=>p.name.toLowerCase().includes(filter.toLowerCase())).map(p=>player(p.id))}</div></details>}
 <div className="team-grid">{decks.map((t,i)=><div className={'roster tone'+i} key={i} data-zone="roster" data-dest={i}>
 <b>{t.name} · {t.members.length}</b><small>{score(i)} pts · {t.captain?name(t.captain):'No captain'}</small>
 {t.members.filter(id=>!filter||name(id).toLowerCase().includes(filter.toLowerCase())).map(player)}
 {!t.members.length&&<small>Drop here</small>}
 </div>)}</div>
 {!locked&&teams.length>0&&<button type="button" className="soft" onClick={()=>confirm('Clear all 4 teams and move everyone to Unassigned?')&&save({teams:[]})}>Clear teams to assign manually</button>}
 {locked&&<small>Teams are locked while a turn or scored results exist.</small>}
 </div>
}
