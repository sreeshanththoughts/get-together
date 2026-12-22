function Setup({people,submit,existing}){
 const [bands,group]=useState({})
 const tag=p=>bands[p.id]||p.age
 const picked=people.filter(p=>tag(p)!=='Out')
 const ids=picked.map(p=>p.id)
 const tags=Object.fromEntries(picked.map(p=>[p.id,tag(p)]))
 return <details><summary>Optional auto-shuffle · {ids.length} players</summary>
 <p>Everyone starts in. Mark hosts and spectators as sitting out. Optional labels help distribute ladies, youngsters and elders evenly. Kids are balanced automatically.</p>
 <div className="draw-list">{people.map(p=><label key={p.id}>{p.name}
 <select value={tag(p)} onChange={e=>group({...bands,[p.id]:e.target.value})}>
 {(p.age==='Kid'?['Kid','Out']:['Adult','Ladies','Youngsters','Elders','Out']).map(t=><option value={t} key={t}>{t==='Out'?'Sitting out':t}</option>)}
 </select></label>)}</div>
 {ids.length<48&&<small>All six paired turns need 12 different players per team. Skip turns if needed.</small>}
 <button disabled={ids.length<4} onClick={()=>{if(confirm('Randomly divide selected players into four teams? This replaces rosters, captains, names and gestures.'))submit({teams:draw(ids,tags)})}}>Auto-shuffle into 4 teams</button></details>
}
function Swap({teams,save,name}){
 const [first,pick]=useState('')
 const team=teams.find(t=>t.members.includes(first))
 return <details><summary>Swap players between teams</summary>
 <p>Keep two couples together on each team and at least one child for the kids’ turn. Swap before electing captains.</p>
 <form onSubmit={e=>{
  e.preventDefault()
  const second=new FormData(e.currentTarget).get('other')
  const swap=id=>id===first?second:id===second?first:id
  save({teams:teams.map(t=>({...t,members:t.members.map(swap),captain:swap(t.captain)}))})
  pick('')
 }}>
 <label>First player<select required value={first} onChange={e=>pick(e.target.value)}><option value="">Choose a player</option>{teams.map(t=><optgroup key={t.name} label={t.name}>{t.members.map(id=><option value={id} key={id}>{name(id)}</option>)}</optgroup>)}</select></label>
 {team&&<><label>Exchange with<select key={first} name="other" required><option value="">Choose another team’s player</option>{teams.filter(t=>t!==team).map(t=><optgroup key={t.name} label={t.name}>{t.members.map(id=><option value={id} key={id}>{name(id)}</option>)}</optgroup>)}</select></label><button>Swap players</button></>}
 </form></details>
}
function Guide(){
 return <details className="guide"><summary>How to play · 25 December</summary>
 <p><b>Team introductions</b><br/>Take 15–20 minutes. Elect a captain, choose a name, and show a signature move together. Try a moustache twirl and thigh tap. Add a cheer if you like.</p>
 <p><b>Bring it!</b><br/>Five or six calls. Announce points, reveal the clue, then pass the item to your captain. First captain to hand the correct item to the host wins. Use spare clothing only. No payment cards or valuables.</p>
 <p><b>Blind portrait</b><br/>Two different couples, then kids, then an open pair. The wife draws her face while her husband guides by voice. Hold an upright board facing out, away from the blindfolded artist’s face. Use a washable marker. Judges reward placement and resemblance.</p>
 <p><b>Cup statue</b><br/>Two turns, fresh pairs. Stand or bend comfortably without sitting. Stack empty cups. Most cups still balanced at the buzzer wins. No repeat players across portraits and cups.</p>
 <p><b>Follow the leader</b><br/>Invite two leaders or a couple to start. Everyone copies the step. Switch leaders for Teen Maar. Film only volunteers, with parent permission for kids.</p>
 <p><b>6 PM · Family quiz</b><br/>Confirm the host on the schedule. Keep a tie-breaker ready and set aside quiz gifts.</p>
 </details>
}
function Pairs({teams,history,kind,turn,people,name}){
 const child=id=>people.find(p=>p.id===id)?.age==='Kid'
 const roles=kind===1?['Statue','Stacker']:turn<2?['Artist · wife','Guide · husband']:turn===2?['Child artist','Guide']:['Artist','Guide']
 return teams.map((team,i)=>{
  const pool=available(team,history)
  const allowed=pool.filter(id=>kind===1||turn===3||(turn===2?child(id):!child(id)))
  const guides=pool.filter(id=>kind===1||turn>=2||!child(id))
  const ready=allowed.length&&guides.some(id=>id!==allowed[0])
  return <section key={i}><b>{team.name}</b> · {pool.length} unused
  {!ready&&<p>Not enough eligible players. Choose another round or skip this turn.</p>}
  {roles.map((role,j)=><label key={role}>{role}<select required name={'team'+i} defaultValue="">
   <option value="">Choose a player</option>
   {(j?guides:allowed).map(id=><option key={id} value={id}>{name(id)}{child(id)?' · Kid':''}</option>)}
  </select></label>)}</section>
 })
}
import React,{useState} from 'react'
import {draw,available} from './games'
export {Setup,Swap,Guide,Pairs}
