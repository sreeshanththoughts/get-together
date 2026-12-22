import {cloud,logout} from './client.js'
import React,{useState,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {LayoutDashboard,Users,Receipt,PackageCheck,Baby,Gamepad2,Settings,Flower2,Plus,ArrowUpRight,Check,ChevronRight,Wallet,CalendarDays} from 'lucide-react'
import Family from './Family.jsx'
import './crm.css'

const pages={Dashboard:LayoutDashboard,Members:Users,Expenses:Receipt,Kids:Baby,Supplies:PackageCheck,Games:Gamepad2,Settings}
const page=Object.keys(pages).find(k=>'/'+k.toLowerCase()===location.pathname.replace(/\/$/,'').replace(/\.html$/,''))||'Dashboard'
const status=['To do','Arranged','Ready','Skip']
const meals=['Unknown','Veg','Non-veg']
const money=x=>x.toLocaleString('en-IN',{style:'currency',currency:'INR',minimumFractionDigits:0})
const total=a=>a.reduce((s,x)=>s+Math.round(100*Number(x.amount||0)),0)/100
const id=()=>crypto.randomUUID()
function api(args={}){return cloud('crm',args)}
function Gate(){
 const [problem,report]=useState(''),[busy,wait]=useState(false)
 async function login(e){
  e.preventDefault();wait(true)
  try{
   const secret=e.target.elements.key.value.trim()
   await cloud('login',{},secret)
   sessionStorage.hostSignedIn='yes'
   location.replace('/'+page.toLowerCase())
  }catch(e){report(e.message);wait(false)}
 }
 return <main style={{paddingTop:'10vh'}}><form onSubmit={login}><Flower2 size={38}/><small>25 DECEMBER 2026</small><h1>Kutumba</h1><p>Family get-together · Organizer sign-in</p><label>Organizer key<input type="password" name="key" required autoComplete="current-password"/></label><button disabled={busy}>{busy?'Opening…':'Open dashboard →'}</button><p role="alert">{problem}</p></form></main>
}
function Shell({children,action}){
 useEffect(()=>{document.querySelector('.rail .current')?.scrollIntoView({block:'nearest',inline:'nearest'})},[])
 return <div className="crm">
 <div className="rail"><div className="brand"><Flower2/> Kutumba</div>{Object.entries(pages).map(([p,Icon])=><a key={p} aria-current={page===p?'page':undefined} className={page===p?'current':''} href={'/'+p.toLowerCase()}><Icon size={19}/>{p}</a>)}<div className="local"><button onClick={logout}>Sign out</button></div></div>
 <div className="content"><div className="top"><div><small><CalendarDays size={15}/> 25 DEC 2026 · FAMILY GET-TOGETHER</small><h1>{page}</h1></div>
 {action}</div>
 {children}
 </div></div>
}
function App(){
 const [db,set]=useState(),[error,err]=useState(''),[modal,edit]=useState(null),[query,search]=useState(''),[filter,choose]=useState('All'),[busy,lock]=useState(false)
 useEffect(()=>{api().then(set).catch(e=>err(e.message))},[])
 if(!db)return <Shell>{error?<div role="alert">{error}<button onClick={logout}>Sign out</button></div>:<div className="waiting" role="status">Loading {page.toLowerCase()}…</div>}</Shell>
 const {people,expenses,items}=db
 const adults=people.filter(x=>x.age==='Adult'),kids=people.filter(x=>x.age==='Kid'),paid=adults.filter(x=>x.paid),missing=paid.filter(x=>!Number(x.amount))
 const costs=[...expenses,...items.filter(x=>+x.cost).map(x=>({...x,amount:x.cost,item:x}))].sort((a,b)=>(b.date||'').localeCompare(a.date||''))
 const income=total(paid),spent=total(costs),active=items.filter(x=>x.status!==3),ready=active.filter(x=>x.status===2)
 const groups=[...new Set([...items,...expenses].map(x=>x.group).concat('Other'))]
 const breakdown=groups.map(g=>[g,total(costs.filter(x=>x.group===g))]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1])
 const open=(kind,x={})=>edit({kind,x})
 async function save(changes){
  if(busy)return
  lock(true)
  try{set(await api({expected:db.version,changes:{...db,...changes}}));edit(null);search('');choose('All')}
  catch(e){alert(e.message)}finally{lock(false)}
 }
 const {kind,x}=modal||{}
 const member=kind==='Members'||kind==='Kids',supply=kind==='Supplies'
 function update(remove=false){
  const key=member?'people':supply?'items':'expenses',list=db[key]
  const v=Object.fromEntries(new FormData(document.querySelector('#crm-form')))
  if(kind==='Amount')return save({people:people.map(p=>missing.includes(p)?{...p,amount:v.amount}:p)})
  if(!remove){
   v.name=v.name.trim()
   if(!v.name)return
   if(member){
    v.age=kind==='Kids'?'Kid':'Adult';v.paid=v.payment==='Paid';delete v.payment
    if(!v.paid)v.amount=''
    if(people.some(p=>p!==x&&p.age===v.age&&p.name.toLowerCase()===v.name.toLowerCase()))return alert('Name already exists. Add an initial.')
   }
   if(supply)v.status=Number(v.status)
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
   const convert=(list,age)=>list?.map(p=>({...p,age,id:people.find(a=>a.age===age&&a.name===p.name)?.id||id(),meal:p.meal==='Non-Veg'?'Non-veg':p.meal||'Unknown'}))||people.filter(x=>x.age===age)
   changes.people=[...convert(d.members,'Adult'),...convert(d.children,'Kid')]
   if(d.items)changes.items=d.items
   if(d.expenses)changes.expenses=d.expenses
   if(confirm('Replace the lists included in this file? Download a backup first if needed.'))save(changes)
  }catch(e){alert(e.message)}
 }
 const card=(title,href,body)=><div className="panel"><a className="heading" href={href}>{title}<ArrowUpRight size={18}/></a>{body}</div>
 function person(p){
  return <button className="entry" key={p.id} onClick={()=>open(p.age==='Kid'?'Kids':'Members',p)}><span className="avatar">{p.name[0].toUpperCase()}</span><div>{p.name}<small>{p.meal||'Unknown'}</small></div>{p.age==='Adult'&&<><span>{p.paid&&+p.amount?money(+p.amount):'—'}</span><em className={p.paid?'green':''}>{p.paid?'Paid':'Pending'}</em></>}<ChevronRight size={15}/></button>
 }
 function cost(c,i){return <button key={i} className="entry" onClick={()=>open(c.item?'Supplies':'Expenses',c.item||c)}><div>{c.name}<small>{[c.group,c.owner,c.date,c.item?'Supplies':''].filter(Boolean).join(' · ')}</small></div>{money(+c.amount)}<ChevronRight size={15}/></button>}
 function item(v,i){return <button key={i} className="entry" onClick={()=>open('Supplies',v)}><div>{v.name}<small>{[v.group,v.qty,v.owner||'Unassigned'].join(' · ')}</small></div>{+v.cost>0&&money(+v.cost)}<em className={v.status===2?'green':''}>{status[v.status]}</em></button>}
 const split=<>{breakdown.map(([g,a])=><div key={g} className="split">{g}<span>{money(a)}</span><progress value={a} max={spent}/></div>)}{!spent&&<p>Add an expense or enter a cost in Supplies to see the breakdown.</p>}</>
 const rows={Members:adults,Kids:kids,Expenses:costs,Supplies:items}[page]
 const filters={Members:['Paid','Pending',...meals],Kids:meals,Expenses:groups,Supplies:[...status,...groups]}[page]
 const matches=rows?.filter(v=>[v.name,v.owner,v.group,v.note].join(' ').toLowerCase().includes(query.trim().toLowerCase())&&['All',v.meal,v.group,status[v.status],v.paid?'Paid':'Pending'].includes(filter))
 const field=(n,label,type='text',required=false,def='')=><label>{label}{Array.isArray(type)?<select name={n} defaultValue={x[n]??def}>{type.map((t,i)=><option key={t} value={n==='status'?i:t}>{t}</option>)}</select>:<input name={n} type={type} defaultValue={x[n]??def} required={required} min={type==='number'?'0.01':undefined} step={type==='number'?'0.01':undefined}/>}</label>
 const pending=adults.length-paid.length
 return <Shell action={page!=='Settings'&&<button onClick={()=>open(page==='Dashboard'?'Members':page)}><Plus size={18}/>Add {({Members:'member',Expenses:'expense',Kids:'child',Supplies:'item'})[page]||'member'}</button>}>
 {page==='Dashboard'&&<>
 <div className="metrics">{[['Paid members',paid.length,Math.max(pending,39-paid.length)+'–'+Math.max(pending,45-paid.length)+' estimated pending','members',Users],['Collected',missing.length&&missing.length===paid.length?'—':money(income),missing.length?missing.length+' amounts missing':'Recorded contributions','members',Wallet],['Expenses',money(spent),costs.length+' payments','expenses',Receipt],['Balance',missing.length?'—':money(income-spent),missing.length?'Awaiting amounts':'After expenses','expenses',LayoutDashboard]].map(([label,value,sub,path,Icon])=><a key={label} href={'/'+path}><Icon size={20}/>{label}<b>{value}</b><small>{sub}</small></a>)}</div>
 <div className="columns"><div>{card('Members · '+adults.length,'/members',<>{!!missing.length&&<button className="light" onClick={()=>open('Amount')}>Set missing contributions</button>}{adults.slice(0,5).map(person)}<a className="more" href="/members">View all members →</a></>)}
 {card('Meal preferences · '+people.length,'/kids',<div className="counts">{meals.map(m=><div key={m}><b>{people.filter(p=>p.meal===m).length}</b>{m}</div>)}<div><b>{kids.length}</b>Kids</div></div>)}</div>
 <div>{card('Expense breakdown','/expenses',<>{split}<button className="light" onClick={()=>open('Expenses')}>+ Add expense</button></>)}
 {card('Supplies · '+ready.length+' / '+active.length+' ready','/supplies',<><progress max={active.length||1} value={ready.length}/>{active.filter(v=>v.status!==2).slice(0,4).map(item)}<a className="more" href="/supplies">Open checklist →</a></>)}</div></div></>}
 {rows&&<>{page==='Expenses'&&card('Total spent · '+money(spent),'/expenses',split)}
 <div className="panel"><div className="heading">{matches.length} {page.toLowerCase()}{page==='Members'&&!!missing.length&&<button className="light" onClick={()=>open('Amount')}>Set amount</button>}</div>
 {page==='Supplies'&&<p>{ready.length} of {active.length} ready · Quantities estimated for 60+ guests.</p>}
 {page==='Members'&&<p>{paid.length} paid · {pending} named pending · {missing.length} missing amounts</p>}
 {page==='Expenses'&&<p>Supply costs appear automatically. Record each payment only once.</p>}
 <div className="tools"><input placeholder="Search" value={query} onChange={e=>search(e.target.value)}/><select aria-label="Filter" value={filter} onChange={e=>choose(e.target.value)}>{['All',...filters].map(f=><option key={f}>{f}</option>)}</select></div>
 {matches.map(page==='Expenses'?cost:page==='Supplies'?item:person)}{!matches.length&&<p>No records to show.</p>}</div></>}
 {page==='Settings'&&<div className="panel"><h2>Event data</h2><p>Records are encrypted and saved online. Export a backup before importing another list.</p><a className="more" download="Kutumba-backup.json" href={'data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify({members:adults,children:kids,items,expenses}))}>Download CRM backup ↓</a><h2>Import records</h2><p>Open the original Kutumba.html in the browser you used before. Click Export for CRM, then select that JSON file here.</p><input type="file" accept=".json" onChange={e=>restore(e.target.files[0])}/></div>}
 {modal&&<div className="shade"><form id="crm-form" onSubmit={e=>{e.preventDefault();update()}}><div className="heading">{kind==='Amount'?'Set contributions':kind}<button type="button" className="light" onClick={()=>edit(null)}>Close</button></div>
 {kind==='Amount'?<><p>Apply to {missing.length} paid members without recorded amounts.</p>{field('amount','Amount each (₹)','number',true)}</>:<>
 {field('name',member?'Name':'Description','text',true)}
 {member?<> {field('meal','Meal',meals)}{kind==='Members'&&<>{field('payment','Payment',['Pending','Paid'],false,x.paid?'Paid':'Pending')}{field('amount','Paid contribution (₹)','number')}</>}</>:<>
 {field('group','Category',groups)}{supply&&<>{field('qty','Quantity')}{field('status','Status',status)}</>}
 {field('owner',supply?'Assigned to':'Paid by')}{field(supply?'cost':'amount','Amount paid (₹)','number',!supply)}{field('date','Payment date','date')}{field('note','Notes')}{!!x.old&&<small>2025 reference · {money(x.old)}</small>}</>}</>}
 <div className="top">{x.name&&<button className="light" type="button" onClick={()=>confirm('Delete '+x.name+'?')&&update(true)}>Delete</button>}<button disabled={busy}><Check size={16}/> Save</button></div></form></div>}
 </Shell>
}
sessionStorage.removeItem("organizer")
createRoot(document.getElementById('root')).render(!sessionStorage.hostSignedIn?<Gate/>:page==='Games'?<Shell><div className="play"><Family/></div></Shell>:<App/>)
