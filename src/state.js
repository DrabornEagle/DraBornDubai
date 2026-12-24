import { createClient } from '@supabase/supabase-js'
import { API, KEY, ORIGIN } from './config.js'
import { filters, initialCities, unique, toggle, examples } from './domain.mjs'
export const db = createClient(API, KEY, {
  auth: { storageKey: 'dbd.01.session', detectSessionInUrl: false },
})
const storage = (key, def) => {
  try {
    return JSON.parse(localStorage.getItem('dbd.' + key)) ?? def
  } catch {
    return def
  }
}
export const save = (key, val) => {
  try {
    localStorage.setItem('dbd.' + key, JSON.stringify(val))
  } catch {}
}
const emptyAccount = () => ({
  member: null,
  settings: null,
  admin: false,
  threads: [],
  messages: [],
  tickets: [],
  blocks: [],
  review: [],
  reports: [],
  invite: '',
  status: {},
  myPosts: [],
  mySaved: [],
})
export const s = {
  ...emptyAccount(),
  ...filters,
  user: null,
  cities: storage('cities', initialCities),
  saved: storage('guest-saved', []),
  page: 'discover',
  stack: [],
  posts: [],
  loading: true,
  offline: false,
  working: false,
  ready: false,
  limit: 24,
  toast: '',
  seen: storage('last-seen', {}),
  demo: storage('demo', true),
}
let paint = () => {},
  timer,
  channel,
  version = 0,
  feedRequest = 0,
  personalRequest = 0
export function bind(fn) {
  paint = fn
}
export function set(values = {}) {
  Object.assign(s, values)
  paint()
}
export function toast(message) {
  clearTimeout(timer)
  set({ toast: message })
  timer = setTimeout(() => set({ toast: '' }), 3600)
}
export const top = () => s.stack.at(-1) || {}
export function open(type, data = {}) {
  s.stack.push({ type, ...data })
  set()
}
export function back() {
  if (s.stack.length) {
    s.stack.pop()
    set()
    return true
  }
  if (s.page !== 'discover') {
    go('discover')
    return true
  }
  return false
}
export function close() {
  set({ stack: [] })
}
export function go(page) {
  set({ page, stack: [], limit: 24 })
  window.scrollTo({ top: 0, behavior: 'instant' })
}
export function need(fn) {
  if (!s.ready) return toast('Bağlantı kuruluyor.')
  if (!s.user || !s.member || !s.settings) return open('auth', { then: fn })
  fn()
}
export function showError(err) {
  const msg = err?.message || String(err)
  if (err?.local) return msg
  if (/invalid login|invalid_credentials/i.test(msg)) return 'E-posta veya şifre hatalı.'
  if (/already registered|already exists/i.test(msg))
    return 'Bu e-posta zaten kayıtlı. Giriş yapabilirsin.'
  if (/rate limit|post_limit|message_limit|too many/i.test(msg))
    return 'Çok sık deneme yaptın. Biraz bekleyip tekrar dene.'
  if (/email not confirmed/i.test(msg)) return 'E-postandaki onay bağlantısını açıp tekrar dene.'
  if (/password/i.test(msg)) return 'Daha güçlü bir şifre seç.'
  if (err.code === '23505') return 'Bu kayıt zaten mevcut.'
  if (err.code === '23514') return 'Alanları kontrol et. İlanda telefon numarası paylaşma.'
  if (err.code === '42501')
    return 'Bu işleme izin verilmiyor. Profilini veya ilan durumunu kontrol et.'
  if (/fetch|network|offline|abort|timeout/i.test(msg))
    return 'Bağlantı kurulamadı. İnternetini kontrol et.'
  return 'İşlem tamamlanamadı. Bilgileri kontrol edip tekrar dene.'
}
export function fail(message) {
  throw Object.assign(new Error(message), { local: true })
}
export async function run(fn) {
  if (s.working) return
  set({ working: true })
  try {
    await fn()
  } catch (e) {
    toast(showError(e))
  } finally {
    set({ working: false })
  }
}
export async function data(query) {
  const { data, error } = await query
  if (error) throw error
  return data
}
export const table = (name) => db.from('dbd_' + name)
export const images = db.storage.from('dbd-listings')
export const photoURL = (p, i = 0) =>
  p.sample ? p.photos[i] : images.getPublicUrl(p.photos[i]).data.publicUrl
export const shareURL = (p) => ORIGIN + '?ilan=' + encodeURIComponent(p.id)
export const userId = () => s.user?.id
export const me = () => !!(s.member && s.settings)
export const muted = (id) => s.blocks.some((b) => b.blocked === id || b.user_id === id)
export const activePosts = () =>
  s.posts.filter((p) => !muted(p.owner_id) && s.status[p.owner_id] !== 'suspended')
export const savedPosts = () =>
  s.saved
    .map((id) => [...s.posts, ...s.mySaved, ...examples].find((p) => p.id === id))
    .filter((p) => p && !p.closed && !p.hidden && !muted(p.owner_id))
export function markSeen(id, m) {
  s.seen[id] = m?.created_at || new Date().toISOString()
  save('last-seen', s.seen)
}
export function unread(id, m) {
  return !!m && m.sender_id !== userId() && m.created_at > (s.seen[id] || '')
}
export const latest = (list, test) => list.find(test)
export const inboxUnread = () =>
  s.threads.some((t) =>
    unread(
      t.id,
      latest(s.messages, (m) => m.thread_id === t.id),
    ),
  ) || s.tickets.some((m) => unread('help' + m.member_id, m))
export async function feed() {
  const rid = ++feedRequest,
    loc = s.cities.slice()
  let list = []
  try {
    for (let i = 0; ; i += 500) {
      const a = await data(
        table('posts')
          .select('*')
          .eq('hidden', false)
          .eq('closed', false)
          .overlaps('cities', loc)
          .order('created_at', { ascending: false })
          .order('id')
          .range(i, i + 499),
      )
      if (rid !== feedRequest) return
      list.push(...a)
      if (a.length < 500) break
    }
    if (rid === feedRequest) set({ posts: list, loading: false, offline: false })
  } catch {
    if (rid === feedRequest) set({ loading: false, offline: true })
  }
}
export async function personal() {
  const uid = userId(),
    rid = ++personalRequest
  if (!uid) return
  const [member, settings, admin] = await Promise.all([
    data(table('members').select('user_id,in_group,joined_at').eq('user_id', uid).maybeSingle()),
    data(table('settings').select('*').eq('user_id', uid).maybeSingle()),
    data(table('admins').select('user_id').eq('user_id', uid).maybeSingle()),
  ])
  if (rid !== personalRequest || uid !== userId()) return
  if (!member || !settings) {
    set({ member, settings, admin: !!admin })
    return
  }
  const locChanged = JSON.stringify(s.cities) !== JSON.stringify(settings.cities)
  const ids = settings.saved.filter((k) => /^[0-9a-f-]{36}$/.test(k))
  const [threads, messages, tickets, blocks, myPosts, community, status, mySaved] =
    await Promise.all([
      data(
        table('threads')
          .select('*,post:dbd_posts(id,title,author,closed,hidden)')
          .order('created_at', { ascending: false }),
      ),
      data(table('messages').select('*').order('created_at', { ascending: false }).limit(500)),
      data(table('support').select('*').order('created_at', { ascending: false }).limit(500)),
      data(table('blocks').select('*')),
      data(
        table('posts').select('*').eq('owner_id', uid).order('created_at', { ascending: false }),
      ),
      data(table('community').select('invite').maybeSingle()),
      data(table('moderation').select('user_id,status')),
      Promise.all(
        Array.from({ length: Math.ceil(ids.length / 80) }, (_, i) =>
          data(
            table('posts')
              .select('*')
              .in('id', ids.slice(i * 80, i * 80 + 80)),
          ),
        ),
      ).then((a) => a.flat()),
    ])
  if (rid !== personalRequest || uid !== userId()) return
  set({
    member,
    settings,
    admin: !!admin,
    threads,
    messages,
    tickets,
    blocks,
    myPosts,
    mySaved,
    invite: community?.invite || '',
    status: Object.fromEntries(status.map((v) => [v.user_id, v.status])),
    cities: settings.cities,
    saved: settings.saved,
    offline: false,
  })
  if (locChanged) {
    set({ posts: [], loading: true })
    await feed()
  }
}
export async function management() {
  if (!s.admin) return
  const uid = userId()
  const [review, reports] = await Promise.all([
    data(
      table('members')
        .select('user_id,first_name,last_name,in_group,joined_at')
        .order('joined_at', { ascending: false })
        .limit(500),
    ),
    data(
      table('reports')
        .select('*,post:dbd_posts(id,title,owner_id,hidden,body)')
        .order('created_at', { ascending: false }),
    ),
  ])
  if (uid === userId() && s.admin) set({ review, reports })
}
export async function refresh() {
  try {
    await Promise.all([feed(), personal()])
    if (top().type === 'admin') await management()
  } catch {
    set({ offline: true })
  }
}
let waiting
function subscribe() {
  if (channel) db.removeChannel(channel)
  channel = db.channel('dbd-v1-' + version)
  for (const name of [
    'posts',
    ...(s.user ? ['messages', 'threads', 'settings', 'support', 'community', 'moderation'] : []),
  ]) {
    channel.on('postgres_changes', { event: '*', schema: 'public', table: 'dbd_' + name }, () => {
      clearTimeout(waiting)
      waiting = setTimeout(refresh, 200)
    })
  }
  channel.subscribe()
}
export async function identify(user) {
  if (s.ready && s.user?.id === user?.id) return
  version++
  const v = version
  set({
    ...emptyAccount(),
    user,
    ready: false,
    saved: storage('guest-saved', []),
    cities: storage('cities', initialCities),
  })
  subscribe()
  await refresh()
  if (v === version) set({ ready: true })
}
export async function start() {
  window.dbdBack = back
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') back()
  })
  window.addEventListener('online', refresh)
  window.addEventListener('offline', () => set({ offline: true }))
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refresh()
  })
  setInterval(() => {
    if (!document.hidden && !s.working) refresh()
  }, 30000)
  setInterval(() => {
    if (!document.hidden && !s.working && s.user && ['chat', 'support'].includes(top().type))
      personal().catch(() => set({ offline: true }))
  }, 6500)
  db.auth.onAuthStateChange((event, session) => {
    if (['SIGNED_OUT', 'SIGNED_IN'].includes(event))
      setTimeout(() => identify(session?.user || null), 0)
  })
  setTimeout(() => {
    if (s.loading) set({ loading: false, offline: true, ready: true })
  }, 7500)
  const session = await db.auth.getSession()
  await identify(session.data.session?.user || null)
  const id = new URLSearchParams(location.search).get('ilan')
  if (id && /^[0-9a-f-]{36}$/.test(id))
    try {
      const post = await data(
        table('posts').select('*').eq('id', id).eq('hidden', false).maybeSingle(),
      )
      if (post && !post.closed) open('detail', { post })
      else toast('İlan yayında değil.')
    } catch {
      toast('İlan yüklenemedi.')
    }
}
export async function locations(cities) {
  if (me()) await data(table('settings').update({ cities }).eq('user_id', userId()))
  else save('cities', cities)
  set({ cities, loading: true, posts: [], limit: 24 })
  back()
  await feed()
}
export async function favorite(id) {
  const saved = toggle(s.saved, id)
  if (me()) await data(table('settings').update({ saved }).eq('user_id', userId()))
  else save('guest-saved', saved)
  set({ saved })
  if (saved.includes(id))
    toast(me() ? 'Favorilerine eklendi.' : 'Bu cihazdaki favorilerine eklendi.')
}
export async function inquiry(p) {
  let t = s.threads.find((x) => x.post_id === p.id && x.guest_id === userId())
  if (!t) {
    t = await data(
      table('threads')
        .insert({ post_id: p.id, owner_id: p.owner_id, guest: s.settings.nickname })
        .select('*')
        .single(),
    )
    t.post = p
    set({ threads: [t, ...s.threads] })
  }
  open('chat', { thread: t })
}
export async function share(p) {
  const url = shareURL(p)
  if (navigator.share)
    try {
      return await navigator.share({ title: p.title, url })
    } catch (e) {
      if (e.name === 'AbortError') return
    }
  try {
    await navigator.clipboard.writeText(url)
    toast('İlan bağlantısı kopyalandı.')
  } catch {
    open('link', { url })
  }
}
export async function compress(file) {
  if (!file.type.startsWith('image/') || file.size > 15 * 1024 * 1024)
    fail('15 MB altında bir fotoğraf seç.')
  const img = new Image(),
    temp = URL.createObjectURL(file)
  img.src = temp
  try {
    await img.decode()
    const ratio = Math.min(1, 1440 / Math.max(img.naturalWidth, img.naturalHeight))
    const c = document.createElement('canvas')
    c.width = Math.max(1, Math.round(img.naturalWidth * ratio))
    c.height = Math.max(1, Math.round(img.naturalHeight * ratio))
    const g = c.getContext('2d')
    g.fillStyle = '#fff'
    g.fillRect(0, 0, c.width, c.height)
    g.drawImage(img, 0, 0, c.width, c.height)
    for (const q of [0.82, 0.67, 0.47]) {
      const blob = await new Promise((resolve) => c.toBlob(resolve, 'image/jpeg', q))
      if (blob && blob.size < 1048576) return blob
    }
    fail('Daha küçük bir fotoğraf seç.')
  } finally {
    URL.revokeObjectURL(temp)
  }
}
