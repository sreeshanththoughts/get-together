import assert from 'node:assert/strict'
import {draw,available,nextRound,total,most} from './src/games.js'
import {agenda} from './src/agenda.js'
const ids=Array.from({length:56},(_,i)=>String(i))
const bands=Object.fromEntries(ids.map((id,i)=>[id,i<11?'Kid':i<28?'Ladies':i<37?'Youngsters':'Adult']))
for(let n=0;n<100;n++){
 const teams=draw(ids,bands)
 assert.equal(new Set(teams.flatMap(t=>t.members)).size,56)
 for(const group of new Set(Object.values(bands))){
  const sizes=teams.map(t=>t.members.filter(id=>bands[id]===group).length)
  assert(Math.max(...sizes)-Math.min(...sizes)<=1)
 }
 const history=[]
 for(const kind of [0,0,0,0,0,0,2,2,2,2,1,1,3]){
  assert.equal(nextRound(history),kind)
  const players=teams.map(t=>available(t,history).slice(0,2))
  history.push({kind,players,points:10,winners:[1]})
 }
 assert.equal(available(teams[0],history).length,2)
 assert.equal(total(history,1),130)
 assert.equal(nextRound([...history,{kind:4}]),4)
 assert.equal(nextRound([{kind:0},{kind:2}]),2)
 assert.deepEqual(most([3,9,9,0]),[1,2])
}
assert.equal(agenda[12].time,'18:00')
console.log('100 balanced draws, unique player rotation, scoring, ties and progression passed')
