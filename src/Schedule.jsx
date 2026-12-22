import React,{useState} from 'react'
import {Handle} from './Handle'
import {ordered,reorder} from './eventTools'
import Ideas from './Ideas'
export default function Schedule({agenda,people,save,busy}){
 const [editing,edit]=useState(null),[notice,tell]=useState('')
 const slots=ordered(agenda)
 const format=time=>{const [h,m]=time.split(':');return (+h%12||12)+':'+m+(+h>=12?' PM':' AM')}
 async function store(next){
  if(busy||next===agenda)return
  tell('Saving…')
  if(await save({agenda:next})){edit(null);tell('Saved on this computer')}
  else tell('Not saved. Reload and retry.')
 }
 function move(id,to){if(!editing&&to!==undefined)store(reorder(agenda,id,to))}
 function field(k){return {value:editing[k],onChange:e=>edit({...editing,[k]:e.target.value})}}
 return <div className="schedule">
 <p>Drag the grip or use the arrows. Activities move between time slots and save automatically. Select a title to edit it.</p>
 <div role="status">{notice}</div>
 <div className="panel"><b>Free play · Whenever time permits</b><p>Cricket and badminton alongside the main programme. Bring spare bats, balls, rackets and shuttles. Keep a separate space for each game.</p><Ideas/></div>
 <datalist id="hosts">{people.filter(p=>p.age==='Adult').map(p=><option key={p.id} value={p.name}/>)}</datalist>
 {slots.map((a,i)=><React.Fragment key={a.id}>
 {slots[i-1]?.day!==a.day&&<h2>{a.day} December</h2>}
 {editing?.id===a.id?<form onSubmit={e=>{
  e.preventDefault()
  if(!editing.title.trim())return
  if(agenda.some(x=>x.id!==a.id&&x.day===a.day&&x.time===editing.time))return alert('That time is already taken.')
  store(agenda.map(x=>x.id===a.id?editing:x))
 }}>
 <label>Time<input type="time" required {...field('time')}/></label>
 <label>Activity<input required {...field('title')}/></label>
 <Ideas useIdea={(title,detail)=>edit({...editing,title,detail})}/>
 <label>Host<input list="hosts" {...field('host')} placeholder="Choose a guest or type a name"/></label>
 <label>Instructions<textarea rows="4" {...field('detail')}/></label>
 <div className="top"><button className="light" type="button" onClick={()=>edit(null)}>Cancel</button><button disabled={busy}>Save</button></div></form>:
 <div className="slot" data-zone="slot" data-dest={a.id}>
 <Handle label={'Move '+a.title} zone="slot" disabled={busy||!!editing} onDrop={to=>move(a.id,to)}>⠿</Handle>
 <button className="entry" disabled={busy||!!editing} onClick={()=>edit(a)}><time>{format(a.time)}</time><div>{a.title}<small>{a.detail}</small>{(a.host||a.id===12)&&<em>{a.host||'Quiz host unconfirmed'}</em>}</div></button>
 <div>{[-1,1].map(d=><button className="light" aria-label={'Move '+a.title+(d<0?' up':' down')} key={d} disabled={!slots[i+d]||busy||!!editing} onClick={()=>move(a.id,slots[i+d]?.id)}>{d<0?'↑':'↓'}</button>)}</div>
 </div>}</React.Fragment>)}
 </div>
}
