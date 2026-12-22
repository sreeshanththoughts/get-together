import assert from 'node:assert/strict'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
process.env.EVENT_DIR=mkdtempSync(tmpdir()+'/kutumba-')
process.env.PORT='0'
const {app}=await import('./server.mjs')
await new Promise(r=>setTimeout(r,400))
const base='http://localhost:'+app.address().port
const call=(action,args={},ticket)=>fetch(base+'/api',{method:'POST',headers:{origin:base,'content-type':'application/json'},body:JSON.stringify({action,args,ticket})})
for(const p of ['dashboard','schedule','members','kids','expenses','supplies','games','settings']){
 const r=await fetch(base+'/'+p);assert.equal(r.status,200)
 for(const [,url] of (await r.text()).matchAll(/"(\/assets\/[^"]+)"/g))assert.equal((await fetch(base+url)).status,200)
}
const {code}=await (await call('create')).json()
const d=await (await call('crm')).json()
assert.equal(d.people.length,27);assert.equal(d.items.length,43)
assert.equal(d.items.filter(x=>x.name==='Quiz gifts').length,1)
assert.equal(d.agenda.length,17)
d.agenda[12].host='Test host'
d.people[0].amount='222'
const change={expected:d.version,changes:d}
assert.equal((await call('crm',change)).status,200)
assert.equal((await call('crm',change)).status,400)
assert.equal((await (await call('crm')).json()).people[0].amount,'222')
const {account,supplyExpenses,paymentError}=await import('./src/payments.mjs')
const readCRM=async()=> (await call('crm')).json()
const storeCRM=async d=> (await call('crm',{changes:d,expected:d.version})).status
const payment=amount=>({amount,date:'2026-12-22',payer:'Test'})
let plan=await readCRM()
assert.equal(plan.agenda[12].host,'Test host')
assert.equal(plan.items.length,43)
Object.assign(plan.items[0],{price:'45000',payments:[payment('10000')],cost:10000})
assert.equal(await storeCRM(plan),200)
plan=await readCRM()
assert.deepEqual(account(plan.items[0]),{price:4500000,paid:1000000,due:3500000,label:'Part paid'})
assert.equal(supplyExpenses(plan.items).length,1)
plan.items[0].payments.push(payment('35000'))
plan.items[0].cost=45000
Object.assign(plan.items[1],{price:'2500',payments:[payment('2500')],cost:2500})
assert.equal(await storeCRM(plan),200)
plan=await readCRM()
assert.equal(account(plan.items[0]).label,'Paid in full')
assert.equal(account(plan.items[1]).due,0)
assert.equal(supplyExpenses(plan.items).reduce((s,p)=>s+Number(p.amount),0),47500)
assert.equal(supplyExpenses(plan.items).length,3)
plan.items[0].price='44999'
assert.equal(await storeCRM(plan),400)
plan.items[0].price='45000'
plan.items[0].cost=10000
assert.equal(await storeCRM(plan),400)
assert.equal(account({cost:'12.25'}).due,null)
assert.equal(supplyExpenses([{cost:'12.25'}])[0].amount,'12.25')
assert.equal(paymentError({price:'0.30',payments:[payment('0.10'),payment('0.20')],cost:0.3}),'')
console.log('Payments passed: advances, settlement, full payment, legacy cost, totals and overpayment checks')
const l=await (await call('list')).json()
assert.equal(l.rooms.length,1)
if(l.links.length)assert.equal((await call('crm',{},l.links[0].split('=')[1])).status,403)
console.log('passed, scoreboard links',l.links.length)
app.close()
