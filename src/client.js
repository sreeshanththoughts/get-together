export const isLocal = !!document.querySelector('meta[name="event-server"]')

export async function request(action, args = {}, ticket = '') {
  const endpoint = isLocal ? '/api' : '/api/organizer'
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, args, ticket })
  })
  const data = await res.json()
  if (!res.ok) {
    if (!isLocal && res.status === 401 && action !== 'login' && !ticket) {
      sessionStorage.removeItem('hostSignedIn')
      location.replace('/')
    }
    throw Error(data.error || 'Request failed.')
  }
  return data
}

export async function login(secret) {
  const res = await fetch('/api/organizer', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'login', secret })
  })
  const data = await res.json()
  if (!res.ok) throw Error(data.error || 'Invalid organizer key.')
  sessionStorage.hostSignedIn = 'yes'
  return data
}

export async function logout() {
  try {
    if (!isLocal) await request('logout')
  } finally {
    sessionStorage.removeItem('hostSignedIn')
    location.replace('/')
  }
}
