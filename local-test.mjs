import assert from 'node:assert/strict'
import {localCall as act,localTeams} from './src/local.js'
import {draw,total,most} from './src/games.js'
const disk=new Map()
globalThis.localStorage={getItem:k=>disk.get(k),setItem:(k,v)=>disk.set(k,v)}
for(let i=0;i<10;i++)act('add',{name:'Player '+i,age:i===9?'Kid':'Adult',meal:'Veg'})
const ids=act('list').people.filter(p=>p.age==='Adult').map(p=>p.id)
const teams=draw(ids)
assert.equal(new Set(teams.flatMap(t=>t.members)).size,9)
assert.deepEqual(teams.map(t=>t.members.length),[3,2,2,2])
const clock=await localTeams({expected:0,changes:{teams,history:[],live:{deadline:'start'}}})
assert.ok(Math.abs(clock.board.live.deadline-Date.now()-90000)<1000)
await localTeams({expected:1,changes:{teams,history:[{winners:most([2,3,3,0]),points:20}],live:null}})
await assert.rejects(localTeams({expected:1,changes:{}}))
const reload=await import('./src/local.js?reload')
assert.equal(total((await reload.localTeams()).board.history,2),20)
assert.equal(reload.localCall('list').people.length,10)
const code=act('create')
assert.match(code,/^[1-9][0-9]{3}$/)
act('guests',{code})
act('start',{code,mafia:3,doctor:1,detective:1,count:10})
const players=act('view',{code}).players
assert.ok(players.every(p=>!p.secret&&!p.role))
const roles=players.map(({id})=>act('show',{code,id}))
assert.deepEqual(['Mafia','Doctor','Detective','Villager'].map(role=>roles.filter(x=>x===role).length),[3,1,1,5])
const args={code,id:players[0].id}
act('out',args)
act('next',{code})
assert.equal(reload.localCall('show',args),null)
assert.equal(act('view',{code}).players[0].out,1)
act('close',{code})
assert.equal(act('list').rooms.length,0)
console.log('Passed local guest, team, timer, score persistence, concurrent edits and Mafia tests.')
