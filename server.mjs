import {hunt} from './hunt.mjs'
import {normalize} from './src/eventTools.js'
import {createServer} from 'node:http'
import {readFileSync,writeFileSync,renameSync,existsSync,mkdirSync} from 'node:fs'
import {networkInterfaces} from 'node:os'
import {randomBytes} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {paymentError} from './src/payments.mjs'
import {agenda,gameKit} from './src/agenda.js'
import {names,seed} from './seed.mjs'
const routes=['/schedule','/dashboard','/members','/expenses','/kids','/supplies','/games','/settings']
function crm(args){
 const db=read()
 if(!db.crm){
  for(const name of names){
   let person=db.people.find(p=>p.age==='Adult'&&p.name.toLowerCase()===name.toLowerCase())
   if(!person){person={name,age:'Adult',meal:'Unknown',id:uid(),access:'Member'};db.people.push(person)}
   person.paid=true
  }
  db.crm={items:seed.items,expenses:[],version:0}
  write(db)
 }
 if(!db.crm.agenda){
  db.crm.agenda=agenda
  db.crm.items.push(...gameKit.filter(g=>!db.crm.items.some(i=>i.name.toLowerCase()===g.name.toLowerCase())))
  db.crm.version++
  write(db)
 }
 if(!db.crm.activityUpdate){
  const plan=db.crm.agenda
  if(!plan[13].host)plan[13].host='Murali'
  if(plan[11].title==='Tambola'){
   plan[11].title='Tambola & musical chairs'
   plan[11].detail='Start with Tambola, then play musical chairs. Offer a seated clapping game for anyone who prefers it.'
  }
  db.crm.activityUpdate=true
  db.crm.version++
  write(db)
 }
 if(args.changes){
  check(args.expected===db.crm.version,'Another page saved changes. Reload before editing.')
  const {people,items,expenses}=args.changes
  const valid=x=>typeof x==='string'&&x.trim().length>0
  const money=x=>x==null||((typeof x==='string'||typeof x==='number')&&Number.isFinite(+x)&&+x>=0&&+x<=1e9)
  for(const a of [people,items,expenses])check(Array.isArray(a)&&a.every(x=>valid(x.name)&&money(x.amount)&&money(x.cost)&&['owner','note','date','qty','meal'].every(k=>x[k]==null||typeof x[k]==='string')),'Invalid record')
  const descriptions=items.map(x=>normalize(x.name))
  check(descriptions.every(Boolean)&&new Set(descriptions).size===items.length,'This supply already exists. Edit the existing item.')
  for(const item of items){const error=paymentError(item);check(!error,error)}
  check(items.every(x=>valid(x.group)&&[0,1,2,3].includes(x.status))&&expenses.every(x=>valid(x.group)&&+x.amount>0),'Check category, status and amount.')
  check(people.every(p=>valid(p.id)&&['Adult','Kid'].includes(p.age)&&(!p.paid||p.paid===true))&&new Set(people.map(p=>p.id)).size===people.length,'Invalid member')
  for(const team of db.board.teams)check(team.members.every(id=>people.some(p=>p.id===id)),'Keep team members until games end.')
  db.people=people.map(p=>({...p,access:'Member'}))
  const plan=args.changes.agenda??db.crm.agenda
  check(Array.isArray(plan)&&plan.length===agenda.length&&plan.every((a,i)=>a.id===i&&(a.day===25||a.day===26)&&valid(a.title)&&typeof a.detail==='string'&&typeof a.host==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(a.time)),'Check the schedule.')
  db.crm={activityUpdate:true,items,expenses,agenda:plan,version:db.crm.version+1}
  write(db)
 }
 return {...db.crm,people:db.people}
}

const initial=()=>({people:[],rooms:{},revision:0,board:{teams:[],history:[],live:null}})
const read=()=>existsSync(file)?JSON.parse(readFileSync(file,'utf8')):initial()
const write=db=>{
 writeFileSync(file+'.tmp',JSON.stringify(db),{mode:0o600})
 renameSync(file+'.tmp',file)
}
const uid=()=>crypto.getRandomValues(new Uint32Array(3)).join('-')
function check(ok,message){if(!ok)throw Error(message)}

async function localTeams({expected,changes}={}){
 const db=read()
 if(changes){
  check(expected===db.revision,'Another tab changed the game. Refresh before scoring.')
  if(changes.live?.deadline==='start')changes.live.deadline=Date.now()+(changes.live.seconds===60?60000:90000)
  db.board=changes
  db.revision++
  write(db)
 }
 return {board:db.board,revision:db.revision,now:Date.now()}
}

function localCall(action,args={}){
 const db=read()
 const {people,rooms}=db
 const name=args.name?.trim()
 if(action==='list')return {people,rooms:Object.keys(rooms),me:{access:'Admin',name:'Local host'}}
 if(action==='add'||action==='edit'){
  check(name,'Enter a name.')
  if(db.crm)db.crm.version++
  const guest={name,age:args.age,meal:args.meal,access:'Member'}
  if(action==='add')people.push({...guest,id:uid()})
  else Object.assign(people.find(p=>p.id===args.id),guest)
 }else if(action==='delete'){
  check(!db.board.teams.some(t=>t.members.includes(args.id)),'This guest is on a team. Keep them until the game ends.')
  if(db.crm)db.crm.version++
  db.people=people.filter(p=>p.id!==args.id)
 }else if(action==='create'){
  let code
  do{code=String(1000+Math.floor(Math.random()*9000))}while(rooms[code])
  rooms[code]={host:true,round:0,players:[]}
  write(db)
  return code
 }else{
  const room=rooms[args.code]
  check(room,'This game has closed.')
  const players=room.players
  const player=players.find(p=>p.id===args.id)
  function add(label){
   check(label,'Enter a player name.')
   check(!players.some(p=>p.name.toLowerCase()===label.toLowerCase()),'Use a different name for this player.')
   players.push({name:label,id:uid(),manual:true})
  }
  switch(action){
   case 'view':return {...room,players:players.map(({secret,...p})=>p)}
   case 'manual':add(name);break
   case 'guests':
    for(const label of (Array.isArray(args.names)?args.names.map(x=>String(x).trim()).filter(Boolean):people.map(g=>g.name))){
     if(!players.some(p=>p.name.toLowerCase()===label.toLowerCase()))add(label)
    }
    break
   case 'remove':room.players=players.filter(p=>p.id!==args.id);break
   case 'start':{
    const n=players.length
    const {mafia,doctor,detective}=args
    check(!room.round&&n===args.count&&n>=4&&mafia>=1&&doctor>=0&&detective>=0&&mafia+doctor+detective<n,'Check the player and role counts.')
    const roles=players.map((_,i)=>i<mafia?'Mafia':i<mafia+doctor?'Doctor':i<mafia+doctor+detective?'Detective':'Villager')
    for(const p of players)p.secret=roles.splice(Math.floor(Math.random()*roles.length),1)[0]
    room.round=1
    break
   }
   case 'show':return player&&!player.out?player.secret:null
   case 'out':player.out=room.round;break
   case 'undo':if(player.out===room.round)player.out=null;break
   case 'next':room.round++;break
   case 'close':delete rooms[args.code];break
   default:throw Error('Unavailable in local mode.')
  }
 }
 write(db)
 return true
}


const root=fileURLToPath(new URL('.',import.meta.url))
const data=resolve(process.env.EVENT_DIR||resolve(root,'.event'))
mkdirSync(data,{recursive:true})
const file=resolve(data,'event.json')
const huntKey=randomBytes(24).toString('hex')
const viewKey=randomBytes(18).toString('hex')
const ips=Object.entries(networkInterfaces()).filter(([name])=>!name.startsWith('vEthernet'))
.flatMap(([,list])=>list.filter(x=>x.family==='IPv4'&&!x.internal&&/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(x.address)).map(x=>x.address))
let port=Number(process.env.PORT||3030)
const hosts=new Set()
const page=readFileSync(resolve(root,'dist/index.html'),'utf8').replace('<head>','<head><meta name="event-server" content="local">')
const familyImg=existsSync(resolve(root,'dist/family.webp'))?readFileSync(resolve(root,'dist/family.webp')):null
const files=new Map([...page.matchAll(/"(\/assets\/[\w.-]+)"/g)].map(([,p])=>[p,readFileSync(resolve(root,'dist'+p))]))
const app=createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('X-Frame-Options','DENY')
 const host=req.headers.host
 function send(status,value,type='application/json'){
  res.writeHead(status,{'Content-Type':type.startsWith('image/')?type:type+'; charset=utf-8'})
  res.end(type==='application/json'?JSON.stringify(value):value)
 }
 if(!hosts.has(host))return send(403,{error:'Unknown host'})
 const url=req.url.split('?')[0]
 if(req.method==='GET'&&(url==='/'||routes.includes(url)))return send(200,page,'text/html')
 if(req.method==='GET'&&url==='/family.webp'&&familyImg)return send(200,familyImg,'image/webp')
 if(req.method==='GET'&&files.has(url))return send(200,files.get(url),url.endsWith('.css')?'text/css':'text/javascript')
 if(req.method!=='POST'||url!=='/api')return send(404,{error:'Not found'})
 if(req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json')return send(403,{error:'Invalid origin'})
 const admin=['::1','127.0.0.1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)&&['localhost','127.0.0.1','[::1]'].includes(host.split(':'+port)[0])
 try{
  let raw=''
  req.setEncoding('utf8')
  for await(const chunk of req){raw+=chunk;if(raw.length>1000000)return send(413,{error:'Request too large'})}
  const {action,args={},ticket}=JSON.parse(raw)
  if(action==='hunt'){
   const guest=ticket===huntKey
   if(!guest&&(!admin||ticket))return send(403,{error:'Use the current hunt link.'})
   const db=read()
   const state=hunt(db,args.type,args,guest)
   if(args.type!=='read')write(db)
   return send(200,guest?state:{...state,links:ips.map(ip=>'http://'+ip+':'+port+'/#hunt='+huntKey)})
  }
  if(ticket===huntKey)return send(403,{error:'Hunt only'})
  const viewer=ticket===viewKey
  if(!viewer&&!admin)return send(403,{error:'Open the scoreboard link from the host.'})
  if(viewer){
   if(action!=='scoreboard')return send(403,{error:'View only'})
   const result=await localTeams()
   if(result.board.live?.revealed===false)delete result.board.live.title
   const ids=new Set(result.board.teams.flatMap(t=>t.members))
   result.people=localCall('list').people.filter(p=>ids.has(p.id)).map(({id,name})=>({id,name}))
   return send(200,result)
  }
  if(action==='crm')return send(200,crm(args))
  if(action==='teams')return send(200,await localTeams(args))
  const result=localCall(action,args)
  if(action==='list')result.links=ips.map(ip=>'http://'+ip+':'+port+'/#watch='+viewKey)
  send(200,result)
 }catch(e){send(400,{error:e.message})}
})

function announce(address,existing){
 console.log(existing?'Already running at '+address:'Host ready at '+address+'  |  Data: '+file)
 if(process.argv.includes('--open')&&process.platform==='win32'){
  import('node:child_process').then(({spawn})=>spawn('explorer.exe',[address],{windowsHide:true,stdio:'ignore'}).unref())
 }
}
const firstPort=port
app.on('error',async e=>{
 if(e.code!=='EADDRINUSE'){console.error(e.message);process.exitCode=1;return}
 const address='http://localhost:'+port
 try{
  const res=await fetch(address+'/',{signal:AbortSignal.timeout(1500),redirect:'error'})
  if(res.ok&&res.headers.get('content-type')?.includes('text/html')){
   const html=await res.text()
   if(html.includes('event-planner-v2')&&html.includes('<meta name="event-server" content="local">')&&html.includes('<title>2026 Get Together</title>')){
    announce(address,true)
    return
   }
  }
 }catch{}
 if(port>=Math.min(firstPort+20,65535)){
  console.error('No free port found. Set PORT to another number.')
  process.exitCode=1
  return
 }
 console.log('Port '+port+' is busy. Trying '+(port+1))
 app.listen(++port,'::')
})
app.once('listening',async()=>{
 port=app.address().port
 for(const ip of ['localhost','127.0.0.1','[::1]',...ips])hosts.add(ip+':'+port)
 const address='http://localhost:'+port
 try{
  const result=await fetch(address+'/api',{method:'POST',headers:{Origin:address,'Content-Type':'application/json'},body:'{"action":"list"}'})
  if(!result.ok)throw Error('Server check failed '+result.status)
  announce(address,false)
 }catch(e){console.error('Local check:',e.message)}
})
app.listen(port,'::')
export {app}

