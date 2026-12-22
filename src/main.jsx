import Hunt from './Hunt.jsx'
import {normalize} from './eventTools'
import {request,login,logout,isLocal} from './client.js'

import React,{useState,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {LayoutDashboard,Users,Receipt,PackageCheck,Baby,Gamepad2,Settings,Flower2,Plus,ArrowUpRight,Check,ChevronRight,Wallet,CalendarDays} from 'lucide-react'
import Payments from './Payments.jsx'
import {paymentsFor,account,paymentError,supplyExpenses} from './payments.mjs'
import Schedule from './Schedule.jsx'
import Family from './Family.jsx'
import './crm.css'
import './planner.css'

const pages={Dashboard:LayoutDashboard,Members:Users,Expenses:Receipt,Kids:Baby,Supplies:PackageCheck,Schedule:CalendarDays,Games:Gamepad2,Settings}
const page=Object.keys(pages).find(k=>'/'+k.toLowerCase()===location.pathname)||'Dashboard'
const status=['To do','Arranged','Ready','Skip']
const meals=['Unknown','Veg','Non-veg']
const money=x=>x.toLocaleString('en-IN',{style:'currency',currency:'INR',minimumFractionDigits:0})
const total=a=>a.reduce((s,x)=>s+Math.round(100*Number(x.amount||0)),0)/100
const id=()=>crypto.randomUUID()
const api=(args={})=>request('crm',args)
function Gate(){
 const [problem,report]=useState(''),[busy,wait]=useState(false)
 async function submit(e){
  e.preventDefault();wait(true);report('')
  try{
   await login(e.target.elements.key.value.trim())
   location.replace('/'+page.toLowerCase())
  }catch(e){report(e.message);wait(false)}
 }
 return <main style={{paddingTop:'6vh'}}><form onSubmit={submit}><img className="family-art" src="/family.webp" alt="Kutumba 2026 Family Get Together"/><small>25 DECEMBER 2026</small><h1>Kutumba</h1><p>Family get-together · Organizer sign-in</p><label>Organizer key<input type="password" name="key" required autoComplete="current-password"/></label><button disabled={busy}>{busy?'Opening…':'Open dashboard →'}</button><p role="alert">{problem}</p></form></main>
}
function App(){
 const [description,describe]=useState('')
 const [draft,setDraft]=useState(null)
 const [db,set]=useState(),[error,err]=useState(''),[modal,edit]=useState(null),[query,search]=useState(''),[filter,choose]=useState('All'),[busy,lock]=useState(false)
 useEffect(()=>{document.querySelector('.rail .current')?.scrollIntoView({block:'nearest',inline:'nearest'})},[!!db])
 useEffect(()=>{api().then(set).catch(e=>err(e.message))},[])
 if(!db)return <div style={{padding:32}}>{error?<div role="alert">{error}{!isLocal&&<button onClick={logout}>Sign out</button>}</div>:<div className="waiting" role="status"><img src="/family.webp" alt="2026 Family Get Together"/>Opening Kutumba…</div>}</div>
 const {people,expenses,items}=db
 const adults=people.filter(x=>x.age==='Adult'),kids=people.filter(x=>x.age==='Kid'),paid=adults.filter(x=>x.paid),missing=paid.filter(x=>!Number(x.amount))
 const costs=[...expenses,...supplyExpenses(items)].sort((a,b)=>(b.date||'').localeCompare(a.date||''))
 const income=total(paid),spent=total(costs),active=items.filter(x=>x.status!==3),ready=active.filter(x=>x.status===2)
 const groups=[...new Set([...items,...expenses].map(x=>x.group).concat('Other'))]
 const breakdown=groups.map(g=>[g,total(costs.filter(x=>x.group===g))]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1])
 const balances=items.map(account)
 const supplyPaid=balances.reduce((n,b)=>n+b.paid,0)/100
 const supplyDue=balances.reduce((n,b)=>n+Math.max(0,b.due||0),0)/100
 const open=(kind,x={})=>{
  describe(x.name||'')
  if(kind==='Supplies')setDraft({price:x.price??'',payments:paymentsFor(x)})
  edit({kind,x})
 }
 async function save(changes){
  if(busy)return
  lock(true)
  try{set(await api({expected:db.version,changes:{...db,...changes}}));edit(null);search('');choose('All');return true}
  catch(e){alert(e.message)}finally{lock(false)}
 }
 const {kind,x}=modal||{}
 const member=kind==='Members'||kind==='Kids',supply=kind==='Supplies'
 const term=normalize(description)
 const rank=n=>n===term?3:n.startsWith(term)?2:n.includes(term)?1:0
 const suggestions=supply&&term?items.filter(i=>i!==x&&term.split(' ').every(w=>normalize(i.name).includes(w))).sort((a,b)=>rank(normalize(b.name))-rank(normalize(a.name))).slice(0,5):[]
 const duplicate=supply&&term&&items.some(i=>i!==x&&normalize(i.name)===term)
 function update(remove=false){
  const key=member?'people':supply?'items':'expenses',list=db[key]
  const v=Object.fromEntries(new FormData(document.querySelector('#crm-form')))
  if(kind==='Amount')return save({people:people.map(p=>missing.includes(p)?{...p,amount:v.amount}:p)})
  if(!remove){
   if(duplicate)return
   v.name=v.name.trim()
   if(!v.name)return
    if(member){
     v.age=kind==='Kids'?'Kid':'Adult';v.paid=v.payment==='Paid';delete v.payment
     if(!v.paid)v.amount=''
     if(kind==='Kids')v.meal=''
     if(people.some(p=>p!==x&&p.age===v.age&&p.name.toLowerCase()===v.name.toLowerCase()))return alert('Name already exists. Add an initial.')
    }
   if(supply){
    Object.assign(v,draft,{status:Number(v.status),cost:account(draft).paid/100,date:''})
    const issue=paymentError(v)
    if(issue)return alert(issue)
   }
  }
  const next=remove?list.filter(p=>p!==x):list.includes(x)?list.map(p=>p===x?{...p,...v}:p):[...list,{...v,id:id()}]
  save({[key]:next})
 }
 async function restore(file){
  if(!file)return
  try{
   const d=JSON.parse(await file.text())
   if(!['members','expenses','children','items'].some(k=>Array.isArray(d[k])))throw Error('Select a Kutumba CRM export.')
   const changes={}
   const convert=(list,age)=>list?.map(p=>({...p,age,id:people.find(a=>a.age===age&&a.name===p.name)?.id||id(),meal:age==='Kid'?'':p.meal==='Non-Veg'?'Non-veg':p.meal||'Unknown'}))||people.filter(x=>x.age===age)
   changes.people=[...convert(d.members,'Adult'),...convert(d.children,'Kid')]
   if(d.agenda)changes.agenda=d.agenda
   if(d.items)changes.items=d.items
   if(d.expenses)changes.expenses=d.expenses
   if(confirm('Replace the lists included in this file? Download a backup first if needed.'))save(changes)
  }catch(e){alert(e.message)}
 }
 const card=(title,href,body)=><div className="panel"><a className="heading" href={href}>{title}<ArrowUpRight size={18}/></a>{body}</div>
 function person(p){
  return <button className="entry" key={p.id} onClick={()=>open(p.age==='Kid'?'Kids':'Members',p)}><span className="avatar">{p.name[0].toUpperCase()}</span><div>{p.name}{p.age==='Adult'&&<small>{p.meal||'Unknown'}</small>}</div>{p.age==='Adult'&&<><span>{p.paid&&+p.amount?money(+p.amount):'—'}</span><em className={p.paid?'green':''}>{p.paid?'Paid':'Pending'}</em></>}<ChevronRight size={15}/></button>
 }
 function cost(c,i){return <button key={i} className="entry" onClick={()=>open(c.item?'Supplies':'Expenses',c.item||c)}><div>{c.name}<small>{[c.group,c.owner,c.date,c.item?'Supplies':''].filter(Boolean).join(' · ')}</small></div>{money(+c.amount)}<ChevronRight size={15}/></button>}
 function item(v,i){
  const b=account(v)
  return <button key={i} className="entry" onClick={()=>open('Supplies',v)}><div>{v.name}
   <small>{[v.group,v.qty,v.owner||'Unassigned'].join(' · ')}</small>
   <small className="pay-state">{b.label}{b.paid>0?' · '+money(b.paid/100)+' paid':''}{b.due>0?' · '+money(b.due/100)+' due':''}</small>
  </div><em className={v.status===2?'green':''}>{status[v.status]}</em></button>
 }
 const split=<>{breakdown.map(([g,a])=><div key={g} className="split">{g}<span>{money(a)}</span><progress value={a} max={spent}/></div>)}{!spent&&<p>Add an expense or enter a cost in Supplies to see the breakdown.</p>}</>
 const rows={Members:adults,Kids:kids,Expenses:costs,Supplies:items}[page]
 const filters={Members:['Paid','Pending',...meals],Kids:[],Expenses:groups,Supplies:['Part paid','Paid in full','Unpaid','Total unknown',...status,...groups]}[page]
 const matches=rows?.filter(v=>[v.name,v.owner,v.group,v.note].join(' ').toLowerCase().includes(query.trim().toLowerCase())&&['All',v.meal,v.group,status[v.status],page==='Members'?(v.paid?'Paid':'Pending'):page==='Supplies'?account(v).label:null].includes(filter))
 const field=(n,label,type='text',required=false,def='')=><label>{label}{Array.isArray(type)?<select name={n} defaultValue={x[n]??def}>{type.map((t,i)=><option key={t} value={n==='status'?i:t}>{t}</option>)}</select>:<input name={n} type={type} defaultValue={x[n]??def} required={required} min={type==='number'?'0.01':undefined} step={type==='number'?'0.01':undefined}/>}</label>
 const pending=adults.length-paid.length
 return <div className="crm">
 <div className="rail"><div className="brand"><Flower2/> Kutumba</div>{Object.entries(pages).map(([p,Icon])=><a key={p} className={page===p?'current':''} href={'/'+p.toLowerCase()}><Icon size={19}/>{p}</a>)}<div className="local">{isLocal?'● Local server · 2026':<button type="button" onClick={logout}>Sign out</button>}</div></div>
 <div className="content"><div className="top"><div><small><CalendarDays size={15}/> 25 DEC 2026 · FAMILY GET-TOGETHER</small><h1>{page}</h1></div>
 {!['Settings','Games','Schedule'].includes(page)&&<button onClick={()=>open(page==='Dashboard'?'Members':page)}><Plus size={18}/>Add {({Members:'member',Expenses:'expense',Kids:'child',Supplies:'item'})[page]||'member'}</button>}</div>
 {page==='Schedule'&&<Schedule agenda={db.agenda} people={people} save={save} busy={busy}/>}
 {page==='Games'&&<div className="play"><a className="more" href="/schedule">25–26 Dec · See schedule and quiz host →</a><Family/></div>}
 {page==='Dashboard'&&<>
 <div className="panel hero-card"><img src="/family.webp" alt="Kutumba family get-together"/><div><b>Kutumba 2026 · 25–26 December</b><p>Organise members, kids, supplies, expenses, schedule, team games, Mafia, and Treasure Hunt.</p><div className="quick"><a href="/schedule">25–26 Dec · Event schedule →</a><a href="/games">Team games, Mafia &amp; Hunt →</a></div></div></div>
 <div className="metrics">{[['Paid members',paid.length,Math.max(pending,39-paid.length)+'–'+Math.max(pending,45-paid.length)+' estimated pending','members',Users],['Kids',kids.length,people.length+' total guests','kids',Baby],['Collected',missing.length&&missing.length===paid.length?'—':money(income),missing.length?missing.length+' amounts missing':'Recorded contributions','members',Wallet],['Expenses',money(spent),costs.length+' payments','expenses',Receipt],['Balance',missing.length?'—':money(income-spent),missing.length?'Awaiting amounts':'After expenses','expenses',LayoutDashboard]].map(([label,value,sub,path,Icon])=><a key={label} href={'/'+path}><Icon size={20}/>{label}<b>{value}</b><small>{sub}</small></a>)}</div>
 <div className="columns"><div>{card('Members · '+adults.length,'/members',<>{!!missing.length&&<button className="light" onClick={()=>open('Amount')}>Set missing contributions</button>}{adults.slice(0,5).map(person)}<a className="more" href="/members">View all members →</a></>)}
 <div className="panel"><h2>Meal preferences · {adults.length}</h2><div className="counts">{meals.map(m=><div key={m}><b>{adults.filter(p=>(p.meal||'Unknown')===m).length}</b>{m}</div>)}</div></div></div>
 <div>{card('Expense breakdown','/expenses',<>{split}<button className="light" onClick={()=>open('Expenses')}>+ Add expense</button></>)}
 {card('Supplies · '+ready.length+' / '+active.length+' ready','/supplies',<><progress max={active.length||1} value={ready.length}/>{active.filter(v=>v.status!==2).slice(0,4).map(item)}<a className="more" href="/supplies">Open checklist →</a></>)}</div></div></>}
 {rows&&<>{page==='Expenses'&&card('Total spent · '+money(spent),'/expenses',split)}
 <div className="panel"><div className="heading">{matches.length} {page.toLowerCase()}{page==='Members'&&!!missing.length&&<button className="light" onClick={()=>open('Amount')}>Set amount</button>}</div>
 {page==='Supplies'&&<div className="pay-summary"><div>Paid<b>{money(supplyPaid)}</b></div><div>Known balance due<b>{money(supplyDue)}</b></div><div>Totals unknown<b>{balances.filter(b=>b.due===null).length}</b></div></div>}
 {page==='Supplies'&&<p>{ready.length} of {active.length} ready · Quantities estimated for 60+ guests.</p>}
 {page==='Members'&&<p>{paid.length} paid · {pending} named pending · {missing.length} missing amounts</p>}
 {page==='Expenses'&&<p>Supply costs appear automatically. Record each payment only once.</p>}
 <div className="tools"><input placeholder="Search" value={query} onChange={e=>search(e.target.value)}/>{!!filters.length&&<select aria-label="Filter" value={filter} onChange={e=>choose(e.target.value)}>{['All',...filters].map(f=><option key={f}>{f}</option>)}</select>}</div>
 {matches.map(page==='Expenses'?cost:page==='Supplies'?item:person)}{!matches.length&&<p>No records to show.</p>}</div></>}
 {page==='Settings'&&<div className="panel"><h2>Event data</h2><p>{isLocal?'Records are stored on this computer.':'Records are encrypted and saved online.'} Export a backup before importing another list.</p><a className="more" download="Kutumba-backup.json" href={'data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify({members:adults,children:kids,items,expenses,agenda:db.agenda}))}>Download CRM backup ↓</a><h2>Import records</h2><p>Open the original Kutumba.html in the browser you used before. Click Export for CRM, then select that JSON file here.</p><input type="file" accept=".json" onChange={e=>restore(e.target.files[0])}/></div>}
 </div>
 {modal&&<div className="shade"><form key={kind+":"+items.indexOf(x)} id="crm-form" onSubmit={e=>{e.preventDefault();update()}}><div className="heading">{kind==='Amount'?'Set contributions':kind}<button type="button" className="light" onClick={()=>edit(null)}>Close</button></div>
 {kind==='Amount'?<><p>Apply to {missing.length} paid members without recorded amounts.</p>{field('amount','Amount each (₹)','number',true)}</>:<>
 {supply?<><label>Description<input name="name" required value={description} onChange={e=>describe(e.target.value)} autoComplete="off" autoFocus={!x.name}/></label>
 {!!suggestions.length&&<div className="suggestions" aria-live="polite"><small>{duplicate?'Already on the list · tap below to edit':'Similar supplies · tap to edit'}</small>
 {suggestions.map(i=><button type="button" className="entry" key={i.name} onClick={()=>open('Supplies',i)}><div>{i.name}<small>{[i.group,i.qty,status[i.status]].filter(Boolean).join(' · ')}</small></div><ChevronRight size={15}/></button>)}</div>}
 {term&&!x.name&&!duplicate&&<small>New supply · fill details and Save to add</small>}</>:field('name',member?'Name':'Description','text',true)}
 {member?kind==='Members'&&<>{field('meal','Meal',meals)}{field('payment','Payment',['Pending','Paid'],false,x.paid?'Paid':'Pending')}{field('amount','Paid contribution (₹)','number')}</>:<>
 {field('group','Category',groups)}{supply&&<>{field('qty','Quantity')}{field('status','Status',status)}</>}
 {field('owner',supply?'Assigned to':'Paid by')}{supply?<Payments draft={draft} setDraft={setDraft} money={money}/>:<>{field('amount','Amount paid (₹)','number',true)}{field('date','Payment date','date')}</>}{field('note','Notes')}{!!x.old&&<small>2025 reference · {money(x.old)}</small>}</>}</>}
 <div className="top">{x.name&&<button className="light" type="button" onClick={()=>confirm('Delete '+x.name+'?')&&update(true)}>Delete</button>}<button disabled={busy||duplicate}><Check size={16}/> Save</button></div></form></div>}
 </div>
}
const watch=location.hash.startsWith('#watch=')
const huntHash=location.hash.startsWith('#hunt=')
createRoot(document.getElementById('root')).render(huntHash?<Hunt ticket={location.hash.slice(6)}/>:watch?<Family/>:!isLocal&&!sessionStorage.hostSignedIn?<Gate/>:<App/>)
