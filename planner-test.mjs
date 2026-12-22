import assert from 'node:assert/strict'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {ordered,reorder,transfer,normalize} from './src/eventTools.js'
import {draw} from './src/games.js'
import {ideas} from './src/gameIdeas.js'
import {hunt} from './hunt.mjs'
process.env.PORT='0'
process.env.EVENT_DIR=mkdtempSync(tmpdir()+'/planner-')
const {app}=await import('./server.mjs')
await new Promise(r=>setTimeout(r,350))
const origin='http://localhost:'+app.address().port
async function send(action,args={},ticket='',expected=200){
 const res=await fetch(origin+'/api',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({action,args,ticket})})
 const data=await res.json()
 assert.equal(res.status,expected,data.error)
 return data
}
try{
 const d=await send('crm')
 assert.equal(d.agenda[13].host,'Murali')
 assert.match(d.agenda[11].title,/musical chairs/)
 assert.equal(ideas.length,13)
 const plan=reorder(d.agenda,5,1)
 assert.equal(ordered(plan)[1].id,5)
 assert.equal(plan[5].time,'12:45')
 assert.equal(plan[1].time,'13:30')
 const crossDay=reorder(plan,5,16)
 assert.equal(ordered(crossDay).at(-1).id,5)
 await send('crm',{changes:{...d,agenda:crossDay},expected:d.version})
 const saved=await send('crm')
 assert.deepEqual(saved.agenda,crossDay)
 assert.equal(normalize(' QUIZ --gifts '),normalize('Quiz gifts'))
 const item={...d.items[0],name:' Quiz    GIFTS '}
 await send('crm',{expected:saved.version,changes:{...saved,items:[...d.items,item]}},'',400)
 item.name='New paper chits'
 const updated=await send('crm',{expected:saved.version,changes:{...saved,items:[...d.items,item]}})
 assert.equal(updated.items.length,d.items.length+1)
 const teams=draw(d.people.map(p=>p.id))
 const id=teams[0].captain
 const moved=transfer(teams,id,2)
 assert(!moved[0].members.includes(id))
 assert(moved[2].members.includes(id))
 assert.notEqual(moved[0].captain,id)
 assert.equal(new Set(moved.flatMap(t=>t.members)).size,d.people.length)
 await send('teams',{expected:0,changes:{teams:moved,history:[],live:null}})
 assert.deepEqual((await send('teams')).board.teams,moved)
 const h=await send('hunt',{type:'read'})
 const priced=await send('hunt',{type:'prize',prize:'500',version:h.version})
 const open=await send('hunt',{type:'open',version:priced.version})
 const manual=await send('hunt',{type:'join',name:'First',team:'1'})
 assert.equal(manual.players[0].team,1)
 const link=open.links[0]
 if(link){
  const ticket=link.split('#hunt=')[1]
  await send('crm',{},ticket,403)
  await send('hunt',{type:'prize',prize:'1'},ticket,400)
  for(let i=0;i<7;i++){
   const p=await send('hunt',{type:'join',name:'Player '+i,team:1},ticket)
   assert(!p.players)
   assert.equal(p.prize,'500')
  }
  await send('hunt',{type:'join',name:' First '},ticket,400)
  const current=await send('hunt',{type:'read'})
  for(const n of [0,1,2,3])assert.equal(current.players.filter(p=>p.team===n).length,2)
  await send('hunt',{type:'winner',team:2,version:current.version})
  await send('hunt',{type:'join',name:'Late'},ticket,400)
 }
 assert.deepEqual((await send('teams')).board.teams,moved)
 console.log('Passed agenda persistence, duplicate prevention, roster transfer, paper chits, phone link tests:',!!link)
}finally{app.close()}
