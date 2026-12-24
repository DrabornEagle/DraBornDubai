import { useState, useEffect, useRef } from 'preact/hooks'
import countries from './cities.json'
import {
  categories,
  cityName,
  fold,
  toggle,
  unique,
  isUrgent,
  priceText,
  filters,
} from './domain.mjs'
import {
  s,
  set,
  open,
  back,
  toast,
  run,
  top,
  me,
  userId,
  need,
  go,
  photoURL,
  favorite,
  locations,
  save,
} from './state.js'
export { countries }
export function I({ n, size = 20, fill = false }) {
  return (
    <svg
      class="i"
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={fill ? 'currentColor' : 'none'}
      stroke="currentColor"
      stroke-width="1.95"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <use href={'#i-' + n} />
    </svg>
  )
}
export function Button({
  icon,
  children,
  action,
  style = 'primary',
  disabled = false,
  type = 'button',
  ...rest
}) {
  return (
    <button
      class={'btn ' + style}
      type={type}
      onClick={action}
      disabled={disabled || s.working}
      {...rest}
    >
      {icon && <I n={icon} size={18} />}
      {children}
    </button>
  )
}
export function Icon({ n, label, action, cl = '', size = 21, fill = false }) {
  return (
    <button class={'icon ' + cl} onClick={action} type="button" title={label} aria-label={label}>
      <I n={n} size={size} fill={fill} />
    </button>
  )
}
export function Field({ label, children, ...props }) {
  return (
    <label class="field">
      <span>{label}</span>
      {children || <input {...props} />}
    </label>
  )
}
export const flag = (cc) =>
  String.fromCodePoint(...cc.split('').map((c) => c.charCodeAt(0) + 127397))
export const currencies = unique([
  'AED',
  'TRY',
  'USD',
  'EUR',
  'GBP',
  ...Object.values(countries)
    .map((c) => c[1])
    .filter((c) => /^[A-Z]{3}$/.test(c))
    .sort(),
])
export function MoneyOptions() {
  return currencies.map((c) => <option value={c}>{c}</option>)
}
export function Empty({ icon, title, desc, children }) {
  return (
    <section class="empty">
      <div class="blot">
        <I n={icon} size={28} />
      </div>
      <h3>{title}</h3>
      <p>{desc}</p>
      {children}
    </section>
  )
}
export function Note({ children, icon = 'shield-check', cl = '' }) {
  return (
    <aside class={'note ' + cl}>
      <I n={icon} size={18} />
      <div>{children}</div>
    </aside>
  )
}
export function Sheet({ title, children, wide = false, foot, className = '' }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    el?.showModal()
    return () => el?.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      class={'sheet ' + (wide ? 'wide ' : '') + className}
      onCancel={(e) => {
        e.preventDefault()
        if (!s.working) back()
      }}
      onClick={(e) => {
        if (e.target === ref.current && !s.working) back()
      }}
    >
      <div class="sheetwrap">
        <div class="sheettop">
          <h2>{title}</h2>
          <Icon n="x" label="Kapat" action={() => !s.working && back()} />
        </div>
        <div class="inside">{children}</div>
        {foot && <div class="sheetfoot">{foot}</div>}
        {s.toast && (
          <div class="toast" role="status">
            {s.toast}
          </div>
        )}
      </div>
    </dialog>
  )
}
export function NavRow({ icon, title, sub, action, end, cl = '' }) {
  return (
    <button type="button" class={'navrow ' + cl} onClick={action}>
      <span class="rowicon">
        <I n={icon} />
      </span>
      <span>
        <strong>{title}</strong>
        {sub && <small>{sub}</small>}
      </span>
      {end || <I n="chevron-right" size={17} />}
    </button>
  )
}
const priority = ['AE', 'TR', 'US', 'GB', 'DE', 'SA', 'QA']
const countryList = unique([
  ...priority,
  ...Object.keys(countries).sort((a, b) => countries[a][0].localeCompare(countries[b][0], 'tr')),
])
export function Places({ start = s.cities, confirm = locations }) {
  const [picked, pick] = useState(start),
    [cc, country] = useState(start[0]?.slice(0, 2) || 'AE'),
    [q, search] = useState('')
  const choose = (x) => {
    if (picked.length >= 16 && !picked.includes(x)) return toast('En fazla 16 şehir seçebilirsin.')
    pick(toggle(picked, x))
  }
  const all = countries[cc][2].map((c) => cc + ':' + c)
  const visible = q
    ? countryList
        .flatMap((k) =>
          countries[k][2]
            .filter((c) => fold(c + ' ' + countries[k][0]).includes(fold(q)))
            .map((c) => k + ':' + c),
        )
        .slice(0, 80)
    : all
  return (
    <Sheet
      title="Şehir seç"
      foot={
        <Button
          style="primary full"
          icon="check"
          disabled={!picked.length}
          action={() => run(() => confirm(picked))}
        >
          {picked.length ? picked.length + ' şehri seç' : 'Şehir seç'}
        </Button>
      }
    >
      <p class="muted">Farklı ülkelerden birden fazla şehir seçebilirsin.</p>
      <div class="chips chosen">
        {picked.map((id) => (
          <button type="button" class="chip active" onClick={() => choose(id)}>
            {cityName(id)} <I n="x" size={14} />
          </button>
        ))}
      </div>
      <Field label="Ülke">
        <select
          value={cc}
          onChange={(e) => {
            country(e.target.value)
            search('')
          }}
        >
          {countryList.map((k) => (
            <option value={k}>
              {flag(k)} {countries[k][0]}
            </option>
          ))}
        </select>
      </Field>
      <div class="lookup">
        <I n="search" />
        <input
          type="search"
          placeholder="Tüm ülkelerde şehir ara"
          value={q}
          onInput={(e) => search(e.target.value)}
        />
      </div>
      <div class="list citylist">
        {visible.map((id) => (
          <button
            class="choice"
            type="button"
            onClick={() => choose(id)}
            aria-pressed={picked.includes(id)}
          >
            <span>
              {cityName(id)}
              {q && <small>{countries[id.slice(0, 2)][0]}</small>}
            </span>
            <span class="tick">{picked.includes(id) && <I n="check" size={16} />}</span>
          </button>
        ))}
        {!visible.length && <p>Bu isimle bir şehir bulunamadı.</p>}
      </div>
    </Sheet>
  )
}
export function Filters() {
  const [opts, update] = useState(Object.fromEntries(Object.keys(filters).map((k) => [k, s[k]])))
  const change = (o) => update({ ...opts, ...o })
  return (
    <Sheet
      title="Filtreler"
      foot={
        <>
          <Button style="secondary" action={() => update({ ...filters })}>
            Sıfırla
          </Button>
          <Button
            style="primary grow"
            action={() => {
              if (opts.min && opts.max && +opts.min > +opts.max)
                return toast('En düşük fiyat, üst sınırı aşamaz.')
              set({ ...opts, limit: 24 })
              back()
            }}
          >
            Sonuçları göster
          </Button>
        </>
      }
    >
      <div class="form">
        <Field label="Kategori">
          <select value={opts.category} onChange={(e) => change({ category: e.target.value })}>
            {Object.entries(categories).map(([id, v]) => (
              <option value={id}>{v[0]}</option>
            ))}
          </select>
        </Field>
        <div class="seg">
          {[
            ['', 'Tümü'],
            ['want', 'Arıyorum'],
            ['offer', 'Sunuyorum'],
          ].map(([k, t]) => (
            <button
              type="button"
              class={opts.kind === k ? 'on' : ''}
              onClick={() => change({ kind: k })}
            >
              {t}
            </button>
          ))}
        </div>
        <Field label="Para birimi">
          <select value={opts.currency} onChange={(e) => change({ currency: e.target.value })}>
            <option value="">Tüm para birimleri</option>
            <MoneyOptions />
          </select>
        </Field>
        <div class="pair">
          <Field
            label="En düşük"
            type="number"
            min="0"
            placeholder="0"
            value={opts.min}
            onInput={(e) => change({ min: e.target.value })}
          />
          <Field
            label="En yüksek"
            type="number"
            min="0"
            placeholder="Sınırsız"
            value={opts.max}
            onInput={(e) => change({ max: e.target.value })}
          />
        </div>
        <label class="check">
          <input
            type="checkbox"
            checked={opts.onlyPhoto}
            onChange={(e) => change({ onlyPhoto: e.target.checked })}
          />
          Sadece fotoğraflı ilanlar
        </label>
        <label class="check">
          <input
            type="checkbox"
            checked={opts.urgent}
            onChange={(e) => change({ urgent: e.target.checked })}
          />
          Sadece acil ilanlar
        </label>
        <Field label="Sıralama">
          <Sort value={opts.sort} change={(v) => change({ sort: v })} />
        </Field>
      </div>
    </Sheet>
  )
}
export function Sort({ value = s.sort, change = (v) => set({ sort: v }) }) {
  return (
    <select aria-label="İlan sırası" value={value} onChange={(e) => change(e.target.value)}>
      {Object.entries({
        new: 'En yeni',
        urgent: 'Acil önce',
        old: 'En eski',
        asc: 'Fiyat artan',
        desc: 'Fiyat azalan',
      }).map(([v, t]) => (
        <option value={v}>{t}</option>
      ))}
    </select>
  )
}
export function time(ts) {
  if (!ts) return ''
  const mins = (Date.now() - Date.parse(ts)) / 60000
  return mins < 1
    ? 'Şimdi'
    : mins < 60
      ? Math.floor(mins) + ' dk önce'
      : mins < 1440
        ? Math.floor(mins / 60) + ' sa önce'
        : new Date(ts).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })
}
export function Cap({ p }) {
  const [name, icon, color, tint] = categories[p.category]
  return (
    <span class="cap" style={{ color, background: tint }}>
      <I n={icon} size={14} />
      {name}
    </span>
  )
}
export function Picture({ p, i = 0 }) {
  const [name, icon, color, tint] = categories[p.category]
  return p.photos[i] ? (
    <img loading="lazy" class={'scene p' + p.category} src={photoURL(p, i)} alt={p.title} />
  ) : (
    <div class="placeholder" style={{ color, background: tint }}>
      <I n={icon} size={46} />
      <span>{name}</span>
    </div>
  )
}
export function Heart({ p }) {
  const yes = s.saved.includes(p.id)
  return (
    <Icon
      n="heart"
      label={yes ? 'Favorilerden çıkar' : 'Favorilere ekle'}
      fill={yes}
      cl={'heart ' + (yes ? 'loved' : '')}
      action={() => run(() => favorite(p.id))}
    />
  )
}
export function Card({ p }) {
  return (
    <article class="card">
      <button class="cardbody" onClick={() => open('detail', { post: p })}>
        <div class="cover">
          <Picture p={p} />
          <div class="over">
            {p.hidden || p.closed ? (
              <span class="tag">{p.hidden ? 'Gizlendi' : 'Kapalı'}</span>
            ) : isUrgent(p) ? (
              <span class="tag red">
                <I n="zap" size={13} fill />
                Acil
              </span>
            ) : (
              <span class={'tag ' + p.kind}>{p.kind === 'want' ? 'Arıyorum' : 'Sunuyorum'}</span>
            )}
          </div>
          {p.photos.length > 1 && (
            <span class="mult">
              <I n="images" size={13} />
              {p.photos.length}
            </span>
          )}
        </div>
        <div class="caption">
          <div class="spread">
            <Cap p={p} />
            <small>{p.sample ? 'Örnek' : time(p.created_at)}</small>
          </div>
          <h3>{p.title}</h3>
          <span class="loc">
            <I n="map-pin" size={14} />
            {p.area ? p.area + ' · ' : ''}
            {cityName(p.cities[0])}
            {p.cities.length > 1 ? ' +' + (p.cities.length - 1) : ''}
          </span>
          <strong class="price">
            {priceText(p)} <small>{p.price != null && p.unit}</small>
          </strong>
        </div>
      </button>
      <Heart p={p} />
    </article>
  )
}
export function Grid({ list }) {
  return (
    <>
      <div class="grid">
        {list.slice(0, s.limit).map((p) => (
          <Card key={p.id} p={p} />
        ))}
      </div>
      {list.length > s.limit && (
        <center>
          <Button style="secondary" action={() => set({ limit: s.limit + 24 })}>
            Daha fazla göster
          </Button>
        </center>
      )}
    </>
  )
}
export function BannerMoney() {
  return (
    <Note icon="landmark">
      TL ve AED için lisanslı döviz bürosu önerisi isteyebilirsin. Kişiler arası takas ve para
      transferi sunulmuyor. <a href="https://centralbank.ae/en/licensing">BAE kurum sicili ↗</a>
    </Note>
  )
}
