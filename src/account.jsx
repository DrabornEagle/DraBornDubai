import { useState, useRef, useEffect } from 'preact/hooks'
import { cleanPhone, validPhone, inviteOK, cityName, unique, fold } from './domain.mjs'
import {
  s,
  set,
  open,
  close,
  back,
  toast,
  run,
  go,
  need,
  me,
  userId,
  identify,
  refresh,
  data,
  table,
  db,
  fail,
  personal,
  management,
  unread,
  markSeen,
  latest,
  save,
  top,
} from './state.js'
import { Sheet, Button, Icon, I, Field, NavRow, Empty, Note, time, Grid } from './ui.jsx'
import { ORIGIN } from './config.js'
const rules =
  'Ad, soyad ve telefonunu yalnızca sen ve yetkili yönetici görebilir. İlanlarda görünen adın ve yüklediğin fotoğraflar herkese açıktır. Telefon ve grup üyeliği beyana dayanır.'
export function Auth({ then, mode }) {
  const [signup, flip] = useState(mode === 'signup'),
    [consent, accept] = useState(false)
  const mustMember = !s.member && (signup || s.user),
    fields = mustMember || (s.user && !s.settings)
  const submit = (e) => {
    e.preventDefault()
    const d = Object.fromEntries(new FormData(e.currentTarget))
    run(async () => {
      if (fields) {
        if (mustMember && (!validPhone(d.phone) || !d.group || !consent))
          fail('Uluslararası telefon numaranı ve üyelik seçimini kontrol et.')
        if (mustMember && ![d.first, d.last].every((x) => /^[\p{L} .’'-]{2,48}$/u.test(x.trim())))
          fail('Ad ve soyadını doğru yaz.')
        if (!d.nick || d.nick.trim().length < 2 || /\d{5}|@|https?:/i.test(d.nick))
          fail('Telefon veya bağlantı içermeyen bir görünen ad seç.')
      }
      if (!s.user) {
        const login = { email: d.email.trim(), password: d.password }
        const r = signup
          ? await db.auth.signUp({
              ...login,
              options: {
                emailRedirectTo: ORIGIN,
                data: { source_app: 'draborndubai', full_name: d.nick.trim() },
              },
            })
          : await db.auth.signInWithPassword(login)
        if (r.error) throw r.error
        if (!r.data.session) {
          flip(false)
          return toast('E-postandaki doğrulama bağlantısını açıp giriş yap.')
        }
        await identify(r.data.session.user)
      }
      if (!me() && !fields) return
      if (!s.member) {
        await data(
          table('members').insert({
            first_name: d.first.trim(),
            last_name: d.last.trim(),
            phone: cleanPhone(d.phone),
            in_group: d.group === 'yes',
          }),
        )
        s.member = { in_group: d.group === 'yes' }
      }
      if (!s.settings)
        await data(
          table('settings').insert({
            user_id: userId(),
            nickname: d.nick.trim(),
            cities: s.cities,
            saved: s.saved,
          }),
        )
      await personal()
      if (!me()) fail('Profilini tamamlamak için yeniden dene.')
      back()
      toast('Hoş geldin, ' + s.settings.nickname + '!')
      if (then) setTimeout(then, 0)
    })
  }
  return (
    <Sheet title={s.user ? 'Profilini tamamla' : signup ? 'Hesap oluştur' : 'Giriş yap'}>
      <form class="form" onSubmit={submit}>
        {!s.user && (
          <>
            <div class="seg">
              <button type="button" class={!signup ? 'on' : ''} onClick={() => flip(false)}>
                Giriş yap
              </button>
              <button type="button" class={signup ? 'on' : ''} onClick={() => flip(true)}>
                Kayıt ol
              </button>
            </div>
            <p class="muted">
              DraBorn Park / Garage hesabın varsa aynı e-posta ve şifreyi kullanabilirsin.
            </p>
            <Field
              type="email"
              required
              name="email"
              label="E-posta"
              autoComplete="email"
              placeholder="ornek@posta.com"
            />
            <Field
              type="password"
              required
              name="password"
              label="Şifre"
              minLength={signup ? 8 : 1}
              autoComplete={signup ? 'new-password' : 'current-password'}
              placeholder={signup ? 'En az 8 karakter' : 'Şifreni gir'}
            />
          </>
        )}
        {mustMember && (
          <>
            <div class="pair">
              <Field
                label="Ad"
                name="first"
                required
                minLength="2"
                maxLength="48"
                autoComplete="given-name"
              />
              <Field
                label="Soyad"
                name="last"
                required
                minLength="2"
                maxLength="48"
                autoComplete="family-name"
              />
            </div>
            <Field
              label="Telefon · ülke koduyla"
              type="tel"
              name="phone"
              autoComplete="tel"
              placeholder="+90 veya +971 ile başla"
              required
              maxLength="24"
            />
            <Field label="Dubai WhatsApp grubunda mısın?">
              <select name="group" required>
                <option value="">Üyelik durumunu seç</option>
                <option value="yes">Evet, üyeyim</option>
                <option value="no">Hayır, üye değilim</option>
              </select>
            </Field>
          </>
        )}
        {fields && (
          <Field
            label="Herkese açık görünen ad"
            name="nick"
            placeholder="Örn. Deniz K."
            minLength="2"
            maxLength="36"
            required
          />
        )}
        {mustMember && (
          <>
            <Note>{rules}</Note>
            <label class="check">
              <input
                type="checkbox"
                required
                checked={consent}
                onChange={(e) => accept(e.target.checked)}
              />
              <span>
                <button type="button" class="text" onClick={() => open('privacy')}>
                  Gizlilik açıklamasını
                </button>{' '}
                okudum ve topluluk kurallarını kabul ediyorum.
              </span>
            </label>
          </>
        )}
        <Button type="submit" icon="arrow-right" style="primary full">
          {s.working
            ? 'İşleniyor…'
            : s.user
              ? 'Profili kaydet'
              : signup
                ? 'Hesabımı oluştur'
                : 'Giriş yap'}
        </Button>
        {s.user && (
          <Button style="secondary full" action={logout}>
            Oturumu kapat
          </Button>
        )}
      </form>
    </Sheet>
  )
}
function logout() {
  run(async () => {
    const r = await db.auth.signOut({ scope: 'local' })
    if (r.error) throw r.error
    go('discover')
    await identify(null)
    toast('Oturum kapatıldı.')
  })
}
export function Privacy() {
  return (
    <Sheet title="Gizlilik ve topluluk kuralları">
      <div class="form prose">
        <h3>Kimler ne görür?</h3>
        <p>
          {rules} E-posta ve şifre ile oturum, DraBorn Park / Garage ile ortak Supabase altyapısında
          tutulur. Bu hesapla giriş yapıldığında bu hizmetlerin varsayılan profil kayıtları
          oluşabilir. Ad-soyad ve telefon, üyelik yönetimi ve ihbar incelemesi için ayrı bir tabloda
          tutulur.
        </p>
        <p>
          İlanlar ve yüklenen fotoğraflar herkese açıktır. Özel mesajlar yalnızca sohbet
          katılımcılarının, destek konuşmaları ise üye ve yöneticinin uygulama ekranında görünür.
          Kayıtlar Supabase altyapısında saklanır. Oturumun ve cihaz tercihlerin bu cihazda tutulur.
        </p>
        <h3>Güvenli iletişim</h3>
        <p>
          Telefonunu, açık adresini, kart bilgilerini veya doğrulama kodunu ilana ekleme. Kapora
          gönderme. Yüz yüze görüşmeler için halka açık yerleri seç. Acil etiketi bir acil yardım
          servisi değildir. Lisans gerektiren işlerde yetkili kuruluş kullan. Kişisel döviz takası,
          yasa dışı ürün, yanıltıcı içerik ve spam yasaktır.
        </p>
        <h3>Kontrol sende</h3>
        <p>
          İlanını silebilir, şüpheli ilanı bildirebilir ve kullanıcıyı engelleyebilirsin. İlan
          silinirse bağlı sohbetler de silinir. Hesap verilerinin düzeltilmesi veya silinmesi için
          yöneticiye yaz. Ortak hesabını herkese açık cihazlarda kapat.
        </p>
        <Button icon="message-circle" action={() => need(() => open('support'))}>
          Yöneticiye yaz
        </Button>
      </div>
    </Sheet>
  )
}
export function Profile() {
  return (
    <section class="panel">
      <h2>Profilim</h2>
      {me() ? (
        <div class="identity">
          <div class="avatar">{s.settings.nickname[0].toLocaleUpperCase('tr')}</div>
          <div>
            <h3>{s.settings.nickname}</h3>
            <span>{s.user.email}</span>
            <small>
              {s.admin
                ? 'Yönetici'
                : s.status[userId()] === 'checked'
                  ? 'Yönetici incelemesinden geçti'
                  : s.status[userId()] === 'suspended'
                    ? 'Kısıtlı hesap'
                    : 'Topluluk üyesi'}
            </small>
          </div>
        </div>
      ) : (
        <div class="welcome">
          <h3>{s.user ? 'Profilini tamamla' : 'Şehrindeki topluluğa katıl'}</h3>
          <p>İlanlarını, favorilerini ve mesajlarını iki cihazda da takip et.</p>
          <div class="row">
            <Button action={() => open('auth')}>{s.user ? 'Devam et' : 'Giriş yap'}</Button>
            {!s.user && (
              <Button style="secondary" action={() => open('auth', { mode: 'signup' })}>
                Kayıt ol
              </Button>
            )}
          </div>
        </div>
      )}
      <div class="list">
        {s.admin && me() && (
          <NavRow
            icon="shield-check"
            title="Yönetim paneli"
            sub="Üyeler, şikâyetler ve davet bağlantısı"
            action={() => open('admin')}
          />
        )}
        <NavRow
          icon="layers"
          title="İlanlarım"
          sub={me() ? s.myPosts.length + ' ilan' : 'Düzenle, kapat veya yeniden yayımla'}
          action={() => need(() => go('mine'))}
        />
        <NavRow
          icon="map-pin"
          title="Şehirlerim"
          sub={s.cities.map(cityName).join(', ')}
          action={() => open('places')}
        />
        <NavRow
          icon="message-circle"
          title="WhatsApp grubu"
          sub={me() ? (s.member.in_group ? 'Gruptayım' : 'Katılma bağlantısı') : 'Üyelik ve davet'}
          action={() => need(() => open('group'))}
        />
        <NavRow
          icon="headphones"
          title={s.admin ? 'Destek kutusu' : 'Yöneticiye mesaj gönder'}
          action={() => need(() => (s.admin ? go('inbox') : open('support')))}
        />
        {me() && !s.admin && s.status[userId()] !== 'checked' && (
          <NavRow
            icon="shield-check"
            title="Hesap incelemesi iste"
            sub="Yöneticiyle özel görüşme başlat"
            action={() =>
              open('support', {
                prefill: 'Merhaba, hesabımdaki bilgilerin incelenmesini istiyorum.',
              })
            }
          />
        )}
        <NavRow
          icon="shield-check"
          title="Gizlilik ve topluluk kuralları"
          action={() => open('privacy')}
        />
        {me() && <NavRow icon="ban" title="Engellediklerim" action={() => open('blocks')} />}
        <NavRow
          icon="images"
          title="Akış boşken örnek ilanlar"
          sub={s.demo ? 'Açık' : 'Kapalı'}
          end={<I n={s.demo ? 'toggle-right' : 'toggle-left'} size={30} />}
          action={() => {
            save('demo', !s.demo)
            set({ demo: !s.demo })
          }}
        />
        {s.user && <NavRow icon="log-out" title="Çıkış yap" action={logout} />}
      </div>
      <small>DraBornDubai · v0.1 · DrabornEagle</small>
    </section>
  )
}
export function Group() {
  return (
    <Sheet title="WhatsApp grubu">
      <div class="form">
        <h3>Dubai Türk topluluğu</h3>
        <label class="check">
          <input
            type="checkbox"
            checked={s.member.in_group}
            disabled={s.working}
            onChange={(e) => {
              const val = e.target.checked
              run(async () => {
                await data(table('members').update({ in_group: val }).eq('user_id', userId()))
                set({ member: { ...s.member, in_group: val } })
              })
            }}
          />
          Bu grupta üyeyim
        </label>
        <Note>
          Bu seçim üyelik beyanındır. WhatsApp’a katılırsan numaranı grup üyeleri görebilir.
        </Note>
        {inviteOK(s.invite) ? (
          <>
            <a class="btn primary full" href={s.invite}>
              WhatsApp’ta gruba katıl <I n="external-link" size={17} />
            </a>
            <input readOnly value={s.invite} onFocus={(e) => e.target.select()} />
          </>
        ) : (
          <>
            <p>Davet bağlantısı henüz eklenmedi.</p>
            {s.admin ? (
              <Button action={() => open('admin')}>Bağlantı ekle</Button>
            ) : (
              <Button
                icon="send"
                action={() =>
                  open('support', {
                    prefill:
                      'Merhaba, Dubai WhatsApp grubunun davet bağlantısını paylaşabilir misiniz?',
                  })
                }
              >
                Yöneticiden davet iste
              </Button>
            )}
          </>
        )}
      </div>
    </Sheet>
  )
}
export function Blocks() {
  const bs = s.blocks.filter((b) => b.user_id === userId())
  return (
    <Sheet title="Engellediklerim">
      {!bs.length && <p>Engellediğin kullanıcı yok.</p>}
      {bs.map((b) => (
        <NavRow
          icon="ban"
          title={'Üye · ' + b.blocked.slice(0, 8)}
          sub="Engeli kaldır"
          action={() =>
            run(async () => {
              await data(table('blocks').delete().eq('blocked', b.blocked).eq('user_id', userId()))
              await personal()
            })
          }
        />
      ))}
    </Sheet>
  )
}
export function Admin() {
  const [q, search] = useState(''),
    [link, setLink] = useState(s.invite)
  useEffect(() => {
    management().catch(() => toast('Yönetim verileri alınamadı.'))
  }, [])
  if (!s.admin) return null
  return (
    <Sheet title="Yönetim paneli">
      <div class="form">
        <Field
          label="WhatsApp davet bağlantısı"
          type="url"
          placeholder="https://chat.whatsapp.com/…"
          value={link}
          onInput={(e) => setLink(e.target.value)}
        />
        <Button
          action={() =>
            run(async () => {
              const clean = link.trim().split('?')[0]
              if (clean && !inviteOK(clean)) fail('Geçerli bir WhatsApp grup davet bağlantısı gir.')
              await data(table('community').update({ invite: clean }).eq('id', 1))
              set({ invite: clean })
              toast(clean ? 'Bağlantı kaydedildi.' : 'Davet kaldırıldı.')
            })
          }
        >
          Bağlantıyı kaydet
        </Button>
        <NavRow icon="headphones" title="Destek mesajları" action={() => go('inbox')} />
        <h3>Şikâyetler · {s.reports.length}</h3>
        {s.reports.map((r) => (
          <div class="report">
            <strong>{r.post?.title}</strong>
            <p>{r.post?.body}</p>
            <p>Bildirim · {r.reason}</p>
            <div class="row wrap">
              <Button style="secondary" action={() => open('member', { id: r.post.owner_id })}>
                Üye
              </Button>
              <Button
                style="danger"
                action={() =>
                  run(async () => {
                    await data(
                      table('posts').update({ hidden: !r.post.hidden }).eq('id', r.post_id),
                    )
                    await refresh()
                  })
                }
              >
                {r.post.hidden ? 'Göster' : 'Gizle'}
              </Button>
              <Button
                style="secondary"
                action={() =>
                  run(async () => {
                    await data(table('reports').delete().eq('id', r.id))
                    await management()
                  })
                }
              >
                Çözüldü
              </Button>
            </div>
          </div>
        ))}
        <h3>Üyeler</h3>
        <input
          type="search"
          placeholder="Ad veya soyad ara"
          value={q}
          onInput={(e) => search(e.target.value)}
        />
        <div class="list">
          {s.review
            .filter((m) => fold(m.first_name + ' ' + m.last_name).includes(fold(q)))
            .map((m) => (
              <NavRow
                icon="user-round"
                title={m.first_name + ' ' + m.last_name}
                sub={m.in_group ? 'WhatsApp grubunda · beyan' : 'Gruba üye değil · beyan'}
                action={() => open('member', { id: m.user_id })}
              />
            ))}
        </div>
      </div>
    </Sheet>
  )
}
export function Member({ id }) {
  const [m, show] = useState(null)
  useEffect(() => {
    if (s.admin)
      data(table('members').select('*').eq('user_id', id).single())
        .then(show)
        .catch(() => toast('Üyeye ulaşılamadı.'))
  }, [id])
  return (
    <Sheet title="Üye incelemesi">
      {s.admin && m && (
        <div class="form">
          <h3>
            {m.first_name} {m.last_name}
          </h3>
          <p>
            {m.phone} · {m.in_group ? 'Grupta' : 'Grupta değil'}
          </p>
          <Note>
            Telefon ve grup bilgisi kullanıcı beyanıdır. İnceleme etiketini yalnızca kontrol
            yaptıktan sonra ver.
          </Note>
          <Button icon="message-circle" action={() => open('support', { memberId: id })}>
            Üyeye yaz
          </Button>
          {id !== userId() &&
            [
              ['checked', 'İncelendi olarak işaretle'],
              ['suspended', 'İlan ve mesaj gönderimini durdur'],
              ['active', 'İncelemeyi ve kısıtlamayı kaldır'],
            ].map(([status, text]) => (
              <Button
                style={status === 'suspended' ? 'danger' : 'secondary'}
                disabled={s.status[id] === status}
                action={() =>
                  run(async () => {
                    await data(table('moderation').upsert({ user_id: id, status }))
                    await personal()
                    toast('Üye durumu güncellendi.')
                  })
                }
              >
                {text}
              </Button>
            ))}
        </div>
      )}
    </Sheet>
  )
}
