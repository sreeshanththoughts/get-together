export const rounds=['Bring it!','Cup statue','Blind portrait','Dance & fun']
export const prompts=['Bring a ₹2 coin','Bring a spare T-shirt','Bring a blue pen','Bring a handkerchief','Bring a key ring with three keys','Bring two different coins','Bring a paper napkin folded into a fan','Bring a red bangle','Bring a family photo on paper','Bring a spoon and an empty cup','Bring a newspaper dated this week','Bring something with the letter K']
export function draw(ids){
 const pool=[...ids]
 for(let i=pool.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[pool[i],pool[j]]=[pool[j],pool[i]]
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
