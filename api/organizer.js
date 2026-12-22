import { createHmac, timingSafeEqual, randomBytes } from 'node:crypto'
import { cloud } from '../cloud.js'

const name = '__Host-kutumba'
const ttl = 8 * 3600
const ticketTtl = 7 * 86400
let verifiedKey
const failures = new Map()

function equal(a, b) {
  const x = Buffer.from(a), y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x, y)
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store')
  const fail = (status, error) => res.status(status).json({ error })
  if (req.method !== 'POST') return fail(405, 'POST required')
  if (req.headers.origin !== 'https://' + req.headers.host ||
      req.headers['content-type']?.split(';')[0] !== 'application/json') {
    return fail(403, 'Invalid origin')
  }
  const password = process.env.ORGANIZER_KEY?.trim()
  const key = process.env.KUTUMBA_ARCHIVE_KEY?.trim()
  if (!password || !key || !/^[a-f0-9]{64}$/.test(key)) {
    return fail(503, 'Organizer access is not configured.')
  }
  const { action, args = {}, secret, ticket } = req.body || {}
  const sign = (scope, value) => createHmac('sha256', key).update(scope + ':' + value).digest('hex')
  const signSession = value => sign('kutumba-session-v2:' + password, value)
  const makeTicket = (scope, exp) => exp + '.' + sign('kutumba-guest-v1:' + scope, String(exp))
  const now = Math.floor(Date.now() / 1000)

  const verifyTicket = (token, scope) => {
    if (typeof token !== 'string') return false
    const [exp, mac] = token.split('.')
    return Boolean(mac && Number(exp) > now && equal(mac, sign('kutumba-guest-v1:' + scope, exp)))
  }

  const cookie = (value, seconds) => res.setHeader(
    'Set-Cookie',
    name + '=' + value + '; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=' + seconds
  )

  if (action === 'logout') {
    cookie('', 0)
    return res.json(true)
  }

  if (action === 'login') {
    const ip = req.headers['x-real-ip'] || req.socket?.remoteAddress || 'unknown'
    const limit = failures.get(ip)
    if (limit && limit.until > now && limit.count >= 5) return fail(429, 'Please try again in five minutes.')
    try {
      if (verifiedKey !== key) { await cloud('login', {}, key); verifiedKey = key }
    } catch {
      return fail(503, 'Could not unlock the event. Check the configured key and database.')
    }
    if (typeof secret !== 'string' || !equal(secret, password)) {
      if (failures.size >= 5000) failures.delete(failures.keys().next().value)
      failures.set(ip, limit && limit.until > now ? { ...limit, count: limit.count + 1 } : { count: 1, until: now + 300 })
      return fail(401, 'Invalid organizer key.')
    }
    failures.delete(ip)
    const value = (now + ttl) + '.' + randomBytes(16).toString('hex')
    cookie(value + '.' + signSession(value), ttl)
    return res.json(true)
  }

  if (ticket) {
    try {
      if (action === 'scoreboard' && verifyTicket(ticket, 'watch')) {
        return res.json(await cloud('scoreboard', {}, key))
      }
      if (action === 'hunt' && verifyTicket(ticket, 'hunt')) {
        return res.json(await cloud('hunt', { ...args, guest: true }, key))
      }
    } catch (e) {
      return fail(400, e.message || 'Could not update event.')
    }
    return fail(403, action === 'hunt' ? 'Use the current hunt link.' : 'Open the scoreboard link from the host.')
  }

  const token = (req.headers.cookie || '').split(/; */).find(c => c.startsWith(name + '='))?.slice(name.length + 1) || ''
  const [exp, nonce, mac] = token.split('.')
  if (!mac || !(Number(exp) > now) || !equal(mac, signSession(exp + '.' + nonce))) return fail(401, 'Sign in again.')

  try {
    const result = await cloud(action, args, key)
    const base = 'https://' + req.headers.host
    if (action === 'list' && result && typeof result === 'object') {
      result.links = [base + '/#watch=' + makeTicket('watch', now + ticketTtl)]
    }
    if (action === 'hunt' && result && typeof result === 'object') {
      result.links = [base + '/#hunt=' + makeTicket('hunt', now + ticketTtl)]
    }
    return res.json(result ?? null)
  } catch (e) {
    return fail(400, e.message || 'Could not update event.')
  }
}
