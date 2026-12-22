import React from 'react'
import {account} from './payments.mjs'

export default function Payments({draft,setDraft,money}){
 const {paid,due,label}=account(draft)
 const rows=draft.payments
 function update(payments){setDraft({...draft,payments})}
 function add(amount=''){update([...rows,{amount,date:'',payer:''}])}
 function edit(i,field,value){update(rows.map((p,j)=>i===j?{...p,[field]:value}:p))}
 return <div className="ledger">
  <label>Agreed total (₹)<input type="number" inputMode="decimal" min="0.01" step="0.01" placeholder="Leave blank if unknown" value={draft.price} onChange={e=>setDraft({...draft,price:e.target.value})}/></label>
  <div aria-live="polite"><b>{label}</b> · {money(paid/100)} paid
   {due>0&&<b> · {money(due/100)} due</b>}
   {due<0&&<div role="alert">Payments exceed the total by {money(-due/100)}.</div>}
  </div>
  {rows.map((p,i)=><div className="installment" key={i}>
   <div className="heading">Payment {i+1}<button type="button" className="light" onClick={()=>update(rows.filter((_,j)=>i!==j))}>Remove</button></div>
   <label>Amount paid (₹)<input type="number" inputMode="decimal" required min="0.01" step="0.01" value={p.amount} onChange={e=>edit(i,'amount',e.target.value)}/></label>
   <label>Payment date<input type="date" value={p.date} onChange={e=>edit(i,'date',e.target.value)}/></label>
   <label>Paid by<input value={p.payer} onChange={e=>edit(i,'payer',e.target.value)}/></label>
  </div>)}
  <div className="pay-actions">
   {due===null&&paid>0&&<button type="button" onClick={()=>setDraft({...draft,price:String(paid/100)})}>Mark paid in full</button>}
   {due!==0&&<button type="button" className="light" onClick={()=>add()}>{rows.length?'+ Add payment':'+ Advance / payment'}</button>}
   {due>0&&<button type="button" onClick={()=>update([...rows.filter(p=>p.amount!==''),{amount:String(due/100),date:'',payer:''}])}>{paid?'Record balance':'Paid in full'}</button>}
  </div>
  <small>Save to record payments in Expenses. No money is transferred.</small>
 </div>
}
