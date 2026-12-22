import {colors,pickChit,normalize} from './src/eventTools.js'
import {randomBytes} from 'node:crypto'
export function hunt(db,action,args,guest=false){
 const state=db.hunt??={players:[],prize:'',open:false,winner:null,version:0}
 const ensure=(ok,msg)=>{if(!ok)throw Error(msg)}
 if(guest)ensure(state.open&&['join','read'].includes(action),'Joining is closed.')
 if(action==='join'){
  const name=String(args.name||'').trim()
  ensure(normalize(name)&&name.length<=50,'Enter a short name.')
  ensure(state.winner===null,'The hunt has ended.')
  ensure(state.players.length<200,'The hunt is full.')
  ensure(!state.players.some(p=>normalize(p.name)===normalize(name)),'Already registered. Ask Murali to check your chit or add an initial.')
  const team=guest||args.team==='draw'?pickChit(state.players):Number(args.team)
  ensure(Number.isInteger(team)&&team>=0&&team<colors.length,'Choose a valid chit.')
  state.players.push({name,team,id:randomBytes(8).toString('hex')})
 }else if(action!=='read'){
  ensure(args.version===state.version,'The list changed. Try again.')
  switch(action){
   case 'prize':
    ensure(typeof args.prize==='string'&&(!args.prize||/^\d{1,7}(\.\d{1,2})?$/.test(args.prize)),'Check prize amount.')
    state.prize=args.prize;break
   case 'open':ensure(state.winner===null,'Clear the winner before reopening.');state.open=!state.open;break
   case 'remove':state.players=state.players.filter(p=>p.id!==args.id);break
   case 'winner':
    ensure(args.team===null||state.players.some(p=>p.team===args.team),'Choose a team with players.')
    state.winner=args.team;state.open=false;break
   default:throw Error('Unknown hunt action.')
  }
 }
 if(action!=='read')state.version++
 if(guest)return {prize:state.prize,team:action==='join'?state.players.at(-1).team:null}
 return state
}
