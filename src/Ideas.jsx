import React,{useState} from 'react'
import {ideas} from './gameIdeas.js'
export default function Ideas({useIdea,actionLabel='Use in this slot'}){
 const [group,choose]=useState('All')
 return <details className="ideas"><summary>Game ideas · {ideas.length} options</summary>
 <select aria-label="Games by audience" value={group} onChange={e=>choose(e.target.value)}>{['All',...new Set(ideas.map(x=>x[0]))].map(g=><option key={g}>{g}</option>)}</select>
 {ideas.filter(x=>group==='All'||x[0]===group).map(([g,title,detail])=><div key={title}><small>{g}</small><b>{title}</b><p>{detail}</p>{useIdea&&<button type="button" onClick={()=>useIdea(title,detail)}>{actionLabel}</button>}</div>)}
 </details>
}

