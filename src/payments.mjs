export const paise=value=>Math.round(Number(value||0)*100)
export function paymentsFor(item){
  return item.payments ?? (+item.cost>0 ? [{amount:String(item.cost),date:item.date||'',payer:item.owner||''}] : [])
}
export function account(item){
  const payments=paymentsFor(item)
  const paid=payments.reduce((n,p)=>n+paise(p.amount),0)
  const price=paise(item.price)
  const due=price ? price-paid : null
  const label=!price?'Total unknown':due<0?'Overpaid':!due?'Paid in full':paid?'Part paid':'Unpaid'
  return {paid,price,due,label}
}
export function paymentError(item){
  const amountOk=v=>['string','number'].includes(typeof v)&&Number.isFinite(+v)&&+v>0&&+v<=1e9&&Math.abs(+v*100-paise(v))<0.00001
  if(item.price!=null&&item.price!==''&&!amountOk(item.price))return 'Enter a positive total or leave it blank.'
  if(item.payments!=null){
    if(!Array.isArray(item.payments)||item.payments.some(p=>!p||!amountOk(p.amount)||typeof p.payer!=='string'||typeof p.date!=='string'||(p.date&&!/^\d{4}-\d{2}-\d{2}$/.test(p.date))))return 'Check the payment amounts and dates.'
    if(account(item).paid!==paise(item.cost))return 'Payment records do not match the amount paid.'
  }
  if(account(item).due<0)return 'Payments exceed the agreed total. Check the total and payments.'
  return ''
}
export function supplyExpenses(items){
  return items.flatMap(item=>paymentsFor(item).map(p=>({name:item.name,group:item.group,owner:p.payer,date:p.date,amount:p.amount,item})))
}
