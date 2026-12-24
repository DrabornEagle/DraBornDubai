import { useState, useRef, useEffect } from 'preact/hooks'
import { categories, cityName, priceText, isUrgent } from './domain.mjs'
import {
  s,
  open,
  close,
  go,
  run,
  need,
  toast,
  fail,
  personal,
  inquiry,
  compress,
  images,
  table,
  photoURL,
  data,
  refresh,
  share,
  userId,
  top,
} from './state.js'
import {
  Sheet,
  Field,
  Button,
  I,
  Icon,
  Heart,
  Picture,
  Note,
  Cap,
  MoneyOptions,
  BannerMoney,
  countries,
  time,
} from './ui.jsx'
export function Detail({ post }) {
  const p = [...s.posts, ...s.myPosts, ...s.mySaved].find((a) => a.id === post.id) || post
  const mine = !p.sample && userId() === p.owner_id,
    [index, select] = useState(0)
  const i = Math.min(index, Math.max(0, p.photos.length - 1))
  const toggle = () =>
    run(async () => {
      await data(table('posts').update({ closed: !p.closed }).eq('id', p.id).select('id').single())
      close()
      await refresh()
      toast(p.closed ? 'İlan yeniden yayında.' : 'İlan kapatıldı.')
    })
  return (
    <Sheet
      title="İlan ayrıntıları"
      wide
      foot={
        p.sample ? (
          <Button
            style="primary full"
            icon="plus"
            action={() => need(() => open('editor', { category: p.category }))}
          >
            Bu kategoride ilan ver
          </Button>
        ) : mine ? (
          <>
            <Button style="secondary" action={toggle}>
              {p.closed ? 'Yeniden aç' : 'İlanı kapat'}
            </Button>
            <Button style="primary grow" icon="pencil" action={() => open('editor', { post: p })}>
              Düzenle
            </Button>
          </>
        ) : (
          <Button
            style="primary full"
            icon="message-circle"
            action={() => need(() => run(() => inquiry(p)))}
          >
            Mesaj gönder
          </Button>
        )
      }
    >
      <div class="detail">
        <div class="gallery">
          <Picture p={p} i={i} />
          <Heart p={p} />
          {p.photos.length > 1 && (
            <div class="galleryNav">
              <Icon
                n="chevron-left"
                label="Önceki"
                action={() => select((i + p.photos.length - 1) % p.photos.length)}
              />
              <span>
                {i + 1} / {p.photos.length}
              </span>
              <Icon
                n="chevron-right"
                label="Sonraki"
                action={() => select((i + 1) % p.photos.length)}
              />
            </div>
          )}
        </div>
        <div class="row wrap">
          <Cap p={p} />
          <b class="mini">{p.kind === 'want' ? 'Arıyorum' : 'Sunuyorum'}</b>
          {isUrgent(p) && <b class="warn">Acil</b>}
          <span class="grow" />
          {!p.sample && <Icon n="share-2" label="Paylaş" action={() => share(p)} />}
        </div>
        <h2>{p.title}</h2>
        <div class="loc">
          <I n="map-pin" size={16} />
          {[p.area, ...p.cities.map(cityName)].filter(Boolean).join(' · ')}
        </div>
        <strong class="price">
          {priceText(p)} <small>{p.price != null && p.unit}</small>
        </strong>
        {p.extra && <b>{p.extra}</b>}
        <p class="bodytext">{p.body}</p>
        <div class="identity">
          <div class="avatar">{p.author[0]}</div>
          <div>
            <strong>{p.author}</strong>
            <small>
              {p.sample ? 'Örnek profil' : time(p.created_at)}
              {s.status[p.owner_id] === 'checked' ? ' · Yönetici inceledi' : ''}
            </small>
          </div>
        </div>
        {p.category === 'money' && <BannerMoney />}
        {p.sample ? (
          <Note icon="info">Bu, uygulamayı tanıtan örnek bir ilandır. İletişime kapalıdır.</Note>
        ) : mine ? (
          <Button style="danger full" icon="trash-2" action={() => open('remove', { post: p })}>
            İlanı sil
          </Button>
        ) : (
          <>
            <Note>
              Ödeme yapmadan önce ilanı ve karşı tarafı kontrol et. Şifreni ve doğrulama kodunu
              paylaşma.
            </Note>
            <div class="row wrap">
              <Button
                style="secondary"
                icon="flag"
                action={() => need(() => open('report', { post: p }))}
              >
                İlanı bildir
              </Button>
              <Button
                style="secondary"
                icon="ban"
                action={() => need(() => open('block', { peer: p.owner_id }))}
              >
                Engelle
              </Button>
            </div>
          </>
        )}
      </div>
    </Sheet>
  )
}
export function Report({ post }) {
  return (
    <Sheet title="İlanı bildir">
      <form
        class="form"
        onSubmit={(e) => {
          e.preventDefault()
          const reason = e.currentTarget.reason.value.trim()
          run(async () => {
            await data(table('reports').insert({ post_id: post.id, reason }))
            close()
            toast('Bildirimin yönetime iletildi.')
          })
        }}
      >
        <p>{post.title}</p>
        <Field label="Bildirimin nedenini yaz">
          <textarea
            required
            minLength="3"
            maxLength="500"
            name="reason"
            placeholder="Şüpheli içerik veya davranış…"
          />
        </Field>
        <Button type="submit">Yönetime gönder</Button>
      </form>
    </Sheet>
  )
}
export function Remove({ post }) {
  return (
    <Sheet title="İlan silinsin mi?">
      <div class="form">
        <p>Bu ilan ve ilana ait mesajlar kalıcı olarak silinir.</p>
        <Button
          style="danger full"
          action={() =>
            run(async () => {
              await data(table('posts').delete().eq('id', post.id).select('id').single())
              close()
              if (post.photos.length) await images.remove(post.photos)
              await refresh()
              toast('İlan silindi.')
            })
          }
        >
          Kalıcı olarak sil
        </Button>
      </div>
    </Sheet>
  )
}
export function Editor({ post: p, category }) {
  const [kind, kindOf] = useState(p?.kind || 'offer'),
    [cat, categorize] = useState(
      p?.category || category || (s.category !== 'all' ? s.category : 'home'),
    )
  const [cities, pick] = useState(p?.cities || s.cities.slice(0, 1))
  const [pictures, show] = useState(
    (p?.photos || []).map((path, i) => ({ path, src: photoURL(p, i) })),
  )
  const urls = useRef([])
  useEffect(() => () => urls.current.forEach((x) => URL.revokeObjectURL(x)), [])
  const [currency, setCurrency] = useState(
    p?.currency || countries[cities[0].slice(0, 2)]?.[1] || 'AED',
  )
  const money = cat === 'money'
  const onFiles = (e) => {
    const files = [...e.currentTarget.files]
    e.currentTarget.value = ''
    run(async () => {
      if (files.length + pictures.length > 3) fail('En fazla 3 fotoğraf ekleyebilirsin.')
      const next = [...pictures]
      for (const file of files) {
        const blob = await compress(file)
        const src = URL.createObjectURL(blob)
        urls.current.push(src)
        next.push({ src, blob })
      }
      show(next)
    })
  }
  const submit = (e) => {
    e.preventDefault()
    const d = Object.fromEntries(new FormData(e.currentTarget))
    run(async () => {
      const values = {
        author: s.settings.nickname,
        kind: money ? 'want' : kind,
        category: cat,
        title: d.title.trim(),
        body: d.body.trim(),
        cities,
        area: d.area.trim(),
        price: !money && d.price !== '' ? Number(d.price) : null,
        currency,
        unit: money ? '' : d.unit,
        extra: d.extra.trim(),
        urgent: d.urgent === 'on',
      }
      if (values.title.length < 5 || values.body.length < 12)
        fail('Başlık en az 5, açıklama en az 12 karakter olmalı.')
      if (/(\d[ ().-]*){10,}/.test([d.title, d.body, d.area, d.extra].join(' ')))
        fail('Telefonunu ilanda paylaşma. Özel sohbeti kullan.')
      if (money && /boza(ca|rı)|takas|elden|iban|alım satım/i.test(d.title + ' ' + d.body))
        fail('Yalnızca lisanslı kurum tavsiyesi isteyebilirsin.')
      const uploaded = [],
        photos = []
      try {
        for (const pic of pictures) {
          if (pic.path) photos.push(pic.path)
          else {
            const path = userId() + '/' + crypto.randomUUID() + '.jpg'
            await data(images.upload(path, pic.blob, { contentType: 'image/jpeg', upsert: false }))
            uploaded.push(path)
            photos.push(path)
          }
        }
        values.photos = photos
        await data(
          (p ? table('posts').update(values).eq('id', p.id) : table('posts').insert(values))
            .select('id')
            .single(),
        )
      } catch (e) {
        if (uploaded.length) await images.remove(uploaded)
        throw e
      }
      const removed = (p?.photos || []).filter((a) => !photos.includes(a))
      if (removed.length) await images.remove(removed)
      go('mine')
      await refresh()
      toast(p ? 'Değişiklikler kaydedildi.' : 'İlanın yayında.')
    })
  }
  return (
    <Sheet
      title={p ? 'İlanı düzenle' : 'İlan ver'}
      wide
      foot={
        <Button type="submit" form="edit" style="primary full" icon="check" disabled={s.working}>
          {s.working ? 'Hazırlanıyor…' : p ? 'Kaydet' : 'İlanı yayımla'}
        </Button>
      }
    >
      <form class="form" id="edit" onSubmit={submit}>
        <div class="seg">
          {[
            ['offer', 'Sunuyorum'],
            ['want', 'Arıyorum'],
          ].map(([id, t]) => (
            <button
              type="button"
              disabled={money && id === 'offer'}
              class={(money ? 'want' : kind) === id ? 'on' : ''}
              onClick={() => kindOf(id)}
            >
              {t}
            </button>
          ))}
        </div>
        <Field label="Kategori">
          <select value={cat} onChange={(e) => categorize(e.target.value)}>
            {Object.entries(categories)
              .slice(1)
              .map(([k, [name]]) => (
                <option value={k}>{name}</option>
              ))}
          </select>
        </Field>
        {money && <BannerMoney />}
        <button
          type="button"
          class="locationfield"
          onClick={() =>
            open('places', {
              start: cities,
              confirm: (val) => {
                pick(val)
                if (val[0] !== cities[0]) setCurrency(countries[val[0].slice(0, 2)][1])
                s.stack.pop()
                toast('İlan şehirleri seçildi.')
              },
            })
          }
        >
          <I n="map-pin" />
          <span>{cities.map(cityName).join(', ')}</span>
          <I n="chevron-down" />
        </button>
        <Field
          label="Bölge veya semt"
          name="area"
          maxLength="60"
          defaultValue={p?.area || ''}
          placeholder="Açık adres yazma"
        />
        <Field
          label="İlan başlığı"
          name="title"
          minLength="5"
          maxLength="94"
          required
          defaultValue={p?.title || ''}
          placeholder="Ne sunuyor veya arıyorsun?"
        />
        <Field label="Açıklama">
          <textarea
            name="body"
            required
            minLength="12"
            maxLength="2200"
            defaultValue={p?.body || ''}
            placeholder="İhtiyacını anlat. İletişim için uygulama içi sohbeti kullan."
          />
        </Field>
        <Field
          label="Ek bilgi"
          name="extra"
          maxLength="100"
          defaultValue={p?.extra || ''}
          placeholder={categories[cat][4]}
        />
        {!money && (
          <div class="cost">
            <Field
              label="Fiyat / bütçe"
              name="price"
              type="number"
              min="0"
              max="99999999999"
              step="0.01"
              placeholder="İsteğe bağlı"
              defaultValue={p?.price ?? ''}
            />
            <Field label="Birim">
              <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
                <MoneyOptions />
              </select>
            </Field>
            <Field label="Dönem">
              <select name="unit" defaultValue={p?.unit || ''}>
                {['', '/ saat', '/ gün', '/ hafta', '/ ay', '/ yıl', '/ kişi'].map((v) => (
                  <option value={v}>{v || 'Toplam'}</option>
                ))}
              </select>
            </Field>
          </div>
        )}
        <div>
          <strong>Fotoğraf · {pictures.length}/3</strong>
          <div class="pics">
            {pictures.map((a, i) => (
              <div>
                <img src={a.src} alt={'Fotoğraf ' + (i + 1)} />
                <Icon
                  n="x"
                  size={15}
                  label="Fotoğrafı kaldır"
                  action={() => show(pictures.filter((b) => b !== a))}
                />
              </div>
            ))}
            {pictures.length < 3 && (
              <label>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={onFiles}
                  disabled={s.working}
                />
                <I n="image-plus" size={25} />
                Ekle
              </label>
            )}
          </div>
        </div>
        <label class="check">
          <input type="checkbox" name="urgent" defaultChecked={!!p?.urgent} />
          <I n="zap" size={18} />
          Acil · ilanın ilk 24 saatinde
        </label>
        <Note>
          İlan ve fotoğraflar herkese açık olacak. Kimlik, telefon, banka bilgisi veya açık adres
          paylaşma.
        </Note>
      </form>
    </Sheet>
  )
}
