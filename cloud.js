import { hunt } from './hunt.mjs'
import { normalize } from './src/eventTools.js'
import { paymentError } from './src/payments.mjs'
import { agenda, gameKit } from './src/agenda.js'
import { names, seed } from './seed.mjs'

const encoder = new TextEncoder()
const hash = s => crypto.subtle.digest('SHA-256', encoder.encode(s))
const hex = b => Array.from(new Uint8Array(b), v => v.toString(16).padStart(2, '0')).join('')

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://hulmegaasfnsicdeuwqo.supabase.co'
const SUPABASE_KEY = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_oqzjhZgIobf-GKRHYYBMMA_wivuclGZ'

async function request(secret, extra = {}) {
  const res = await fetch(SUPABASE_URL + '/rest/v1/rpc/kutumba_host_26_v2', {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ proof: hex(await hash('auth:' + secret)), ...extra })
  })
  const data = await res.json()
  if (!res.ok) throw Error(data.message || 'Unable to load event')
  return data
}

function encode(bytes) {
  let s = ''
  for (let i = 0; i < bytes.length; i += 16384) s += String.fromCharCode(...bytes.subarray(i, i + 16384))
  return btoa(s)
}

export async function cloud(action, args = {}, secret) {
  if (!secret) throw Error('Sign in with the organizer key.')
  const key = await crypto.subtle.importKey('raw', await hash('data:' + secret), 'AES-GCM', false, ['encrypt', 'decrypt'])
  const { sealed, revision } = await request(secret)
  const buf = Uint8Array.from(atob(sealed), c => c.charCodeAt(0))
  const raw = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(0, 12) }, key, buf.slice(12))
  const state = JSON.parse(new TextDecoder().decode(raw))
  if (!state.crm) throw Error('Missing records')
  if (action === 'login') return true

  state.people ??= []
  state.rooms ??= {}
  state.revision ??= 0
  state.board ??= { teams: [], history: [], live: null }

  let changed = false
  const read = () => state
  const write = () => { changed = true }
  const uid = () => crypto.randomUUID()
  const check = (ok, message) => { if (!ok) throw Error(message) }

  function crm(crmArgs) {
    const db = read()
    if (!db.crm) {
      for (const name of names) {
        let person = db.people.find(p => p.age === 'Adult' && p.name.toLowerCase() === name.toLowerCase())
        if (!person) { person = { name, age: 'Adult', meal: 'Unknown', id: uid(), access: 'Member' }; db.people.push(person) }
        person.paid = true
      }
      db.crm = { items: seed.items, expenses: [], version: 0 }
      write()
    }
    if (!db.crm.agenda) {
      db.crm.agenda = agenda
      db.crm.items.push(...gameKit.filter(g => !db.crm.items.some(i => i.name.toLowerCase() === g.name.toLowerCase())))
      db.crm.version++
      write()
    }
    if (!db.crm.activityUpdate) {
      const plan = db.crm.agenda
      if (plan[13] && !plan[13].host) plan[13].host = 'Murali'
      if (plan[11]?.title === 'Tambola') {
        plan[11].title = 'Tambola & musical chairs'
        plan[11].detail = 'Start with Tambola, then play musical chairs. Offer a seated clapping game for anyone who prefers it.'
      }
      db.crm.activityUpdate = true
      db.crm.version++
      write()
    }
    if (crmArgs.changes) {
      check(crmArgs.expected === db.crm.version, 'Another page saved changes. Reload before editing.')
      const { people, items, expenses } = crmArgs.changes
      const valid = x => typeof x === 'string' && x.trim().length > 0
      const money = x => x == null || ((typeof x === 'string' || typeof x === 'number') && Number.isFinite(+x) && +x >= 0 && +x <= 1e9)
      for (const a of [people, items, expenses]) {
        check(Array.isArray(a) && a.every(x => valid(x.name) && money(x.amount) && money(x.cost) && ['owner', 'note', 'date', 'qty', 'meal'].every(k => x[k] == null || typeof x[k] === 'string')), 'Invalid record')
      }
      const descriptions = items.map(x => normalize(x.name))
      check(descriptions.every(Boolean) && new Set(descriptions).size === items.length, 'This supply already exists. Edit the existing item.')
      for (const item of items) { const error = paymentError(item); check(!error, error) }
      check(items.every(x => valid(x.group) && [0, 1, 2, 3].includes(x.status)) && expenses.every(x => valid(x.group) && +x.amount > 0), 'Check category, status and amount.')
      check(people.every(p => valid(p.id) && ['Adult', 'Kid'].includes(p.age) && (!p.paid || p.paid === true)) && new Set(people.map(p => p.id)).size === people.length, 'Invalid member')
      for (const team of db.board.teams) check(team.members.every(id => people.some(p => p.id === id)), 'Keep team members until games end.')
      db.people = people.map(p => ({ ...p, access: 'Member' }))
      const plan = crmArgs.changes.agenda ?? db.crm.agenda
      check(Array.isArray(plan) && plan.length === agenda.length && plan.every((a, i) => a.id === i && (a.day === 25 || a.day === 26) && valid(a.title) && typeof a.detail === 'string' && typeof a.host === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(a.time)), 'Check the schedule.')
      db.crm = { activityUpdate: true, items, expenses, agenda: plan, version: db.crm.version + 1 }
      write()
    }
    return { ...db.crm, people: db.people }
  }

  function cloudTeams({ expected, changes } = {}) {
    const db = read()
    if (changes) {
      check(expected === db.revision, 'Another tab changed the game. Refresh before scoring.')
      if (changes.live?.deadline === 'start') changes.live.deadline = Date.now() + (changes.live.seconds === 60 ? 60000 : 90000)
      db.board = changes
      db.revision++
      write()
    }
    return { board: db.board, revision: db.revision, now: Date.now() }
  }

  function scoreboard() {
    const result = cloudTeams()
    const board = structuredClone(result.board)
    if (board.live?.revealed === false) delete board.live.title
    const ids = new Set(board.teams.flatMap(t => t.members))
    const people = state.people.filter(p => ids.has(p.id)).map(({ id, name }) => ({ id, name }))
    return { ...result, board, people }
  }

  function cloudCall(act, callArgs = {}) {
    const db = read()
    const { people, rooms } = db
    const name = callArgs.name?.trim()
    if (act === 'list') return { people, rooms: Object.keys(rooms), me: { access: 'Admin', name: 'Organizer' } }
    if (act === 'add' || act === 'edit') {
      check(name, 'Enter a name.')
      if (db.crm) db.crm.version++
      const guest = { name, age: callArgs.age, meal: callArgs.meal || '', access: 'Member' }
      if (act === 'add') people.push({ ...guest, id: uid() })
      else Object.assign(people.find(p => p.id === callArgs.id), guest)
    } else if (act === 'delete') {
      check(!db.board.teams.some(t => t.members.includes(callArgs.id)), 'This guest is on a team. Keep them until the game ends.')
      if (db.crm) db.crm.version++
      db.people = people.filter(p => p.id !== callArgs.id)
    } else if (act === 'create') {
      let code
      do { code = String(1000 + Math.floor(Math.random() * 9000)) } while (rooms[code])
      rooms[code] = { host: true, round: 0, players: [] }
      write()
      return code
    } else {
      const room = rooms[callArgs.code]
      check(room, 'This game has closed.')
      const players = room.players
      const player = players.find(p => p.id === callArgs.id)
      function add(label) {
        check(label, 'Enter a player name.')
        check(!players.some(p => p.name.toLowerCase() === label.toLowerCase()), 'Use a different name for this player.')
        players.push({ name: label, id: uid(), manual: true })
      }
      switch (act) {
        case 'view': return { ...room, players: players.map(({ secret: _s, ...p }) => p) }
        case 'manual': add(name); break
        case 'guests':
          for (const label of (Array.isArray(callArgs.names) ? callArgs.names.map(x => String(x).trim()).filter(Boolean) : people.map(g => g.name))) {
            if (!players.some(p => p.name.toLowerCase() === label.toLowerCase())) add(label)
          }
          break
        case 'remove': room.players = players.filter(p => p.id !== callArgs.id); break
        case 'start': {
          const n = players.length
          const { mafia, doctor, detective } = callArgs
          check(!room.round && n === callArgs.count && n >= 4 && mafia >= 1 && doctor >= 0 && detective >= 0 && mafia + doctor + detective < n, 'Check the player and role counts.')
          const roles = players.map((_, i) => i < mafia ? 'Mafia' : i < mafia + doctor ? 'Doctor' : i < mafia + doctor + detective ? 'Detective' : 'Villager')
          for (const p of players) p.secret = roles.splice(Math.floor(Math.random() * roles.length), 1)[0]
          room.round = 1
          break
        }
        case 'show': return player && !player.out ? player.secret : null
        case 'out': player.out = room.round; break
        case 'undo': if (player.out === room.round) player.out = null; break
        case 'next': room.round++; break
        case 'close': delete rooms[callArgs.code]; break
        default: throw Error('Unavailable action.')
      }
    }
    write()
    return true
  }

  let result
  if (action === 'crm') result = crm(args)
  else if (action === 'teams') result = cloudTeams(args)
  else if (action === 'scoreboard') result = scoreboard()
  else if (action === 'hunt') {
    result = hunt(state, args.type, args, !!args.guest)
    if (args.type !== 'read') write()
  } else {
    result = cloudCall(action, args)
  }

  if (changed) {
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoder.encode(JSON.stringify(state)))
    const bytes = new Uint8Array(12 + ciphertext.byteLength)
    bytes.set(iv)
    bytes.set(new Uint8Array(ciphertext), 12)
    await request(secret, { expected: revision, replacement: encode(bytes) })
  }
  return result
}
