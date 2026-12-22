import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
process.env.PORT='36143'
const dir=process.env.EVENT_DIR=mkdtempSync(join(tmpdir(),'team-check-'))
const {app}=await import('./server.mjs')
const base='http://localhost:36143'
async function post(action,args={},ticket=''){
 const r=await fetch(base+'/api',{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:JSON.stringify({action,args,ticket})})
 return [r.status,await r.json()]
}
try{
 const page=await(await fetch(base)).text()
 assert.ok(page.includes('event-server'))
 const imgRes=await fetch(base+'/family.webp')
 assert.equal(imgRes.status,200)
 assert.equal(imgRes.headers.get('content-type'),'image/webp')
 for(const [,path] of page.matchAll(/"(\/assets\/[^"]+)"/g))assert.equal((await fetch(base+path)).status,200)
 for(let i=0;i<8;i++)await post('add',{name:'Guest '+i,age:'Adult',meal:'Veg'})
 const [,home]=await post('list')
 assert.equal(home.people.length,8)
 const ticket=home.links[0].split('#watch=')[1]
 const {draw}=await import('./src/games.js')
 const teams=draw(home.people.map(p=>p.id))
 const board={teams,history:[],live:{kind:0,title:'Bring a coin',revealed:false,points:20}}
 assert.equal((await post('teams',{expected:0,changes:board}))[0],200)
 assert.equal((await post('scoreboard',{},ticket))[1].board.live.title,undefined)
 assert.equal((await post('teams',{expected:1,changes:board},ticket))[0],403)
 board.live=null
 board.history.push({winners:[0],points:20})
 await post('teams',{expected:1,changes:board})
 const [,view]=await post('scoreboard',{},ticket)
 assert.equal(view.board.history[0].points,20)
 assert.equal(view.people.length,8)
 assert.equal(view.people[0].meal,undefined)
 const [,code]=await post('create')
 await post('guests',{code})
 await post('start',{code,count:8,mafia:2,doctor:1,detective:1})
 const [,room]=await post('view',{code})
 assert.equal(room.round,1)
 assert.equal(room.players[0].secret,undefined)
 assert.equal((await post('show',{code,id:room.players[0].id},ticket))[0],403)
 const [,pickCode]=await post('create')
 await post('guests',{code:pickCode,names:['Guest 0','Guest 2']})
 assert.deepEqual((await post('view',{code:pickCode}))[1].players.map(p=>p.name),['Guest 0','Guest 2'])
 console.log('HTTP host, assets, guests, score updates, prompt privacy, viewer permissions and Mafia passed')
}finally{app.close();rmSync(dir,{recursive:true,force:true})}
