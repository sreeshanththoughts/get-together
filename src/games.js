export const rounds=['Bring it!','Cup statue','Blind portrait','Follow the leader','Family quiz','Party / audience game']
export const prompts=['A keychain with three different keys','A ₹1 coin minted before 2015','A spare T-shirt with a number on it','A sweater or jacket with a zip and two pockets','A Rubik’s cube with one face solved','A blue pen, a coin and a paper fan together','Two coins from the same year with different values','A handkerchief folded into a triangle and a matching colour pen','A watch showing a date and a red hair tie','A handwritten team name in Telugu, signed by three generations']
export const portraits=['Couple 1','Couple 2','Kids','Open volunteers']
export const limits=[6,2,4,Infinity,Infinity,Infinity]
export const order=[0,2,1,3,4,5]
export function available(team,history){
 const used=new Set(history.filter(h=>[1,2].includes(h.kind)).flatMap(h=>h.players.flat()))
 return team.members.filter(id=>!used.has(id))
}
export function nextRound(history){
 const last=history.at(-1)?.kind??0
 const start=Math.max(0,order.indexOf(last))
 return order.slice(start).find(k=>history.filter(h=>h.kind===k).length<limits[k])??4
}
export function draw(ids,bands={}){
 const pool=[]
 for(const band of new Set(ids.map(id=>bands[id]||'Adult'))){
  const group=ids.filter(id=>(bands[id]||'Adult')===band)
  for(let i=group.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1))
   ;[group[i],group[j]]=[group[j],group[i]]
  }
  pool.push(...group)
 }
 return ['Mango','Lotus','Peacock','Sun'].map((name,i)=>{
  const members=pool.filter((_,j)=>j%4===i)
  return {name,members,captain:members[0],sound:'',gesture:''}
 })
}
export function total(history,i){
 return history.reduce((sum,h)=>sum+(h.winners.includes(i)?h.points:0),0)
}
export function most(counts){
 const best=Math.max(...counts)
 return counts.flatMap((n,i)=>n===best&&best>0?[i]:[])
}
