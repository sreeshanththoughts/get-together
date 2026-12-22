import { createHmac, timingSafeEqual, randomBytes, scryptSync } from 'node:crypto'
import { cloud } from '../cloud.js'

const name = '__Host-kutumba'
const ttl = 8 * 3600
let archiveKey
function derive(password){
  return scryptSync(password,'df2f0a12259ae639205b3dde3dd14d7b96273d524cee8059',32,{N:32768,r:8,p:3,maxmem:67108864}).toString('hex')
}
function equal(a,b) {
  const x = Buffer.from(a), y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x,y)
}
export default async function handler(req,res) {
  res.setHeader('Cache-Control','private, no-store')
  const fail = (status,error) => res.status(status).json({error})
  if (req.method !== 'POST') return fail(405,'POST required')
  if (req.headers.origin !== 'https://' + req.headers.host ||
      req.headers['content-type']?.split(';')[0] !== 'application/json') return fail(403,'Invalid origin')
  const password = process.env.ORGANIZER_KEY?.trim()
  if (!password) return fail(503,'Production organizer secret is unavailable.')
  if (password.length < 12) return fail(503,'The configured organizer secret is too short.')
  const key = archiveKey || derive(password)
  const { action, args = {}, secret } = req.body || {}
  const sign = value => createHmac('sha256',key).update('kutumba-session-v1:' + value).digest('hex')
  const cookie = (value,seconds) => res.setHeader('Set-Cookie',name+'='+value+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+seconds)
  const now = Math.floor(Date.now()/1000)
  if (action === 'logout') {
    cookie('',0)
    return res.json(true)
  }
  if (action === 'login') {
    try { if (!archiveKey) { await cloud('login',{},key); archiveKey=key } }
    catch { return fail(503,'Could not unlock the event. Check the configured key and database.') }
    if (typeof secret !== 'string' || !equal(secret,password)) return fail(401,'Invalid organizer key.')
    const value = (now+ttl)+'.'+randomBytes(16).toString('hex')
    cookie(value+'.'+sign(value),ttl)
    return res.json(true)
  }
  const token = (req.headers.cookie || '').split(/; */).find(c=>c.startsWith(name+'='))?.slice(name.length+1) || ''
  const [exp,nonce,mac] = token.split('.')
  if (!mac || !(Number(exp)>now) || !equal(mac,sign(exp+'.'+nonce))) return fail(401,'Sign in again.')
  try {
    const result = await cloud(action,args,key)
    return res.json(result ?? null)
  } catch(e) {
    return fail(400,e.message || 'Could not update event.')
  }
}
