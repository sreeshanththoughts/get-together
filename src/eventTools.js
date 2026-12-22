export const normalize=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim()
export function ordered(plan){
 return [...plan].sort((a,b)=>a.day-b.day||a.time.localeCompare(b.time)||a.id-b.id)
}
export function reorder(plan,from,to){
 const slots=ordered(plan),list=[...slots]
 const i=list.findIndex(x=>x.id===from),j=list.findIndex(x=>x.id===to)
 if(i<0||j<0||i===j)return plan
 list.splice(j,0,...list.splice(i,1))
 const next=[...plan]
 list.forEach((x,k)=>{next[x.id]={...x,time:slots[k].time,day:slots[k].day}})
 return next
}
export function transfer(teams,id,target){
 if(!teams[target]||teams[target].members.includes(id))return teams
 return teams.map((t,i)=>{
  const members=i===target?[...t.members,id]:t.members.filter(x=>x!==id)
  return {...t,members,captain:members.includes(t.captain)?t.captain:members[0]||''}
 })
}
export const colors=['Mango','Lotus','Peacock','Sun']
export const freshTeams=()=>colors.map(name=>({name,members:[],captain:'',gesture:'',sound:''}))
export function pickChit(players){
 const sizes=colors.map((_,i)=>players.filter(x=>x.team===i).length)
 const least=colors.map((_,i)=>i).filter(i=>sizes[i]===Math.min(...sizes))
 return least[Math.floor(Math.random()*least.length)]
}
