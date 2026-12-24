import { render } from 'preact'
import { useEffect, useState } from 'preact/hooks'
import { categories, cityName, filter, filters, examples } from './domain.mjs'
import {
  s,
  set,
  need,
  open,
  go,
  activePosts,
  bind,
  start,
  save,
  savedPosts,
  refresh,
  inboxUnread,
  me,
  top,
} from './state.js'
import { I, Icon, Button, Sheet, Places, Filters, Sort, Grid, Empty, BannerMoney } from './ui.jsx'
import { Profile, Admin, Member, Auth, Privacy, Blocks, Group } from './account.jsx'
import { Detail, Editor, Report, Remove } from './posts.jsx'
import { Inbox, Block, Chat } from './chat.jsx'
const nav = [
  ['discover', 'compass', 'Keşfet'],
  ['favorites', 'heart', 'Favoriler'],
  ['new', 'plus', 'İlan ver'],
  ['inbox', 'message-circle', 'Mesajlar'],
  ['profile', 'user-round', 'Profilim'],
]
const routes = {
  places: Places,
  filters: Filters,
  auth: Auth,
  privacy: Privacy,
  group: Group,
  blocks: Blocks,
  admin: Admin,
  member: Member,
  editor: Editor,
  detail: Detail,
  report: Report,
  remove: Remove,
  chat: Chat,
  support: Chat,
  block: Block,
  link: ({ url }) => (
    <Sheet title="Bağlantıyı kopyala">
      <input value={url} readOnly onFocus={(e) => e.target.select()} />
    </Sheet>
  ),
}
const post = () => need(() => open('editor'))
function Nav({ mobile = false }) {
  return (
    <nav class={mobile ? 'mobile' : 'desktop'}>
      {nav.map(([k, icon, label]) =>
        !mobile && ['new', 'profile'].includes(k) ? null : (
          <button
            key={k}
            class={(s.page === k ? 'active ' : '') + k}
            onClick={() => (k === 'new' ? post() : go(k))}
          >
            <span>
              <I n={icon} size={mobile ? (k === 'new' ? 27 : 23) : 19} />
              {k === 'inbox' && inboxUnread() && <i class="dot" />}
            </span>
            {label}
          </button>
        ),
      )}
    </nav>
  )
}
function Header() {
  return (
    <header>
      <div class="frame header">
        <button
          class="brand"
          onClick={() => {
            set({ ...filters })
            go('discover')
          }}
        >
          <img src="media/icon.png" alt="" />
          <span>
            DraBorn<b>Dubai</b>
          </span>
        </button>
        <Nav />
        <div class="grow" />
        <button class="location" onClick={() => open('places')} aria-label="Şehir seç">
          <I n="map-pin" size={18} />
          <span>{cityName(s.cities[0])}</span>
          {s.cities.length > 1 && <b>+{s.cities.length - 1}</b>}
          <I n="chevron-down" size={15} />
        </button>
        <Button style="primary addBtn" icon="plus" action={post}>
          İlan ver
        </Button>
        <button
          class={'profileIcon icon ' + (s.page === 'profile' ? 'on' : '')}
          aria-label="Profilim"
          onClick={() => go('profile')}
        >
          {me() ? s.settings.nickname[0].toLocaleUpperCase('tr') : <I n="user-round" />}
        </button>
      </div>
    </header>
  )
}
function Discover() {
  const demo = !s.loading && s.demo && !activePosts().length
  const list = filter(demo ? examples : activePosts(), s)
  const advanced = s.onlyPhoto || s.max !== '' || s.min !== '' || s.currency
  const changed = advanced || s.query || s.kind || s.category !== 'all' || s.urgent
  const reset = () => set({ ...filters, limit: 24 })
  return (
    <>
      <section class="hero">
        <div class="citybg" />
        <div class="heroInside">
          <h1>
            Şehrinde <em>ne arıyorsun?</em>
          </h1>
          <p>İhtiyacını paylaş, şehrindeki insanlarla tanış.</p>
          <form
            class="search"
            onSubmit={(e) => {
              e.preventDefault()
              e.currentTarget.query.blur()
              document.getElementById('feed').scrollIntoView({ behavior: 'smooth' })
            }}
          >
            <I n="search" size={22} />
            <input
              autoComplete="off"
              aria-label="İlan ara"
              name="query"
              value={s.query}
              placeholder="Ev, iş, taksi veya hizmet ara…"
              onInput={(e) => set({ query: e.target.value, limit: 24 })}
            />
            {s.query && <Icon n="x" label="Aramayı temizle" action={() => set({ query: '' })} />}
            <button class="searchBtn" type="submit">
              Ara
              <I n="arrow-right" size={17} />
            </button>
          </form>
        </div>
      </section>
      <section class="categories" aria-label="Kategoriler">
        {Object.entries(categories).map(([k, [name, n, color, background]]) => (
          <button
            aria-pressed={s.category === k}
            class={s.category === k ? 'active' : ''}
            onClick={(e) => {
              e.currentTarget.scrollIntoView({
                block: 'nearest',
                inline: 'nearest',
                behavior: 'smooth',
              })
              set({ category: k, limit: 24 })
            }}
          >
            <span style={{ color, background }}>
              <I n={n} size={25} />
            </span>
            {name}
          </button>
        ))}
      </section>
      <section id="feed">
        <div class="spread title">
          <h2>
            {s.query
              ? 'Arama sonuçları'
              : s.category === 'all'
                ? 'Şehir akışı'
                : categories[s.category][0] + ' ilanları'}
          </h2>
          <div class="row">
            <label class="sorting">
              <I n="arrow-up-down" size={16} />
              <Sort />
            </label>
            <button class={'filterBtn ' + (advanced ? 'filt' : '')} onClick={() => open('filters')}>
              <I n="sliders-horizontal" size={17} />
              Filtrele
            </button>
          </div>
        </div>
        <div class="toolbar">
          <div class="chips">
            {[
              ['', 'Tümü'],
              ['want', 'Arıyorum'],
              ['offer', 'Sunuyorum'],
            ].map(([id, t]) => (
              <button
                class={'chip ' + (s.kind === id ? 'active' : '')}
                onClick={() => set({ kind: id, limit: 24 })}
              >
                {t}
              </button>
            ))}
            <button
              class={'chip hot ' + (s.urgent ? 'selected' : '')}
              onClick={() => set({ urgent: !s.urgent, limit: 24 })}
            >
              <I n="zap" size={15} fill />
              Acil
            </button>
          </div>
          {changed ? (
            <button class="text clear" onClick={reset}>
              Temizle
            </button>
          ) : demo && list.length > 0 ? (
            <button
              class="demo"
              onClick={() => {
                save('demo', false)
                set({ demo: false })
              }}
            >
              <I n="eye-off" size={15} />
              Örnekleri gizle
            </button>
          ) : null}
        </div>
        {s.category === 'money' && <BannerMoney />}
        {list.length ? (
          <Grid list={list} />
        ) : s.loading ? (
          <div class="grid">
            {[1, 2, 3, 4].map(() => (
              <div class="skeleton" />
            ))}
          </div>
        ) : (
          <Empty
            icon="search"
            title={changed ? 'Eşleşen ilan yok' : 'Bu şehirlerde henüz ilan yok'}
            desc={
              changed
                ? 'Aramayı genişlet veya başka şehirler ekle.'
                : 'İlk ilanı sen paylaşabilir ya da başka şehirler seçebilirsin.'
            }
          >
            <div class="row">
              <Button style="secondary" action={changed ? reset : () => open('places')}>
                {changed ? 'Filtreleri temizle' : 'Şehir seç'}
              </Button>
              <Button icon="plus" action={post}>
                İlan ver
              </Button>
            </div>
          </Empty>
        )}
      </section>
    </>
  )
}
function Library({ own }) {
  const list = own ? s.myPosts : savedPosts()
  return (
    <section class="lib">
      <div class="spread">
        <h2>{own ? 'İlanlarım' : 'Favorilerim'}</h2>
        {own && (
          <Button icon="plus" action={post}>
            İlan ver
          </Button>
        )}
      </div>
      {list.length ? (
        <Grid list={list} />
      ) : (
        <Empty
          icon={own ? 'layers' : 'heart'}
          title={own ? 'Henüz bir ilan vermedin' : 'Henüz favorin yok'}
          desc={
            own
              ? 'Bir ihtiyaç paylaş veya hizmetini tanıt.'
              : 'İlanlardaki kalbe dokunarak burada saklayabilirsin.'
          }
        >
          <Button action={own ? post : () => go('discover')}>
            {own ? 'İlk ilanını ver' : 'İlanları keşfet'}
          </Button>
        </Empty>
      )}
    </section>
  )
}
function App() {
  const [, tick] = useState(0)
  bind(() => tick((n) => n + 1))
  useEffect(() => {
    start().catch(() => set({ ready: true, loading: false, offline: true }))
    setTimeout(() => document.getElementById('splash')?.remove(), 1300)
  }, [])
  useEffect(() => {
    document.body.classList.toggle('locked', !!s.stack.length)
  }, [s.stack.length])
  return (
    <>
      <Header />
      <main class="frame">
        {s.offline && (
          <div class="offline">
            Bağlantı kurulamadı.{' '}
            <button class="text" onClick={refresh}>
              Yeniden dene
            </button>
          </div>
        )}
        {s.page === 'discover' ? (
          <Discover />
        ) : s.page === 'profile' ? (
          <Profile />
        ) : s.page === 'inbox' ? (
          <Inbox />
        ) : (
          <Library own={s.page === 'mine'} />
        )}
      </main>
      <footer class="frame spread">
        <small>DraBornDubai · v0.1</small>
        <button class="text" onClick={() => open('privacy')}>
          Gizlilik ve güvenlik
        </button>
      </footer>
      <Nav mobile />
      {s.stack.map((entry, i) => {
        const Page = routes[entry.type]
        return Page ? <Page key={entry.type + i} {...entry} /> : null
      })}
      {s.toast && !s.stack.length && (
        <div class="toast" role="status">
          {s.toast}
        </div>
      )}
    </>
  )
}
render(<App />, document.getElementById('app'))
