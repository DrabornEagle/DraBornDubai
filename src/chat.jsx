import { useRef, useState, useEffect } from 'preact/hooks'
import { unique } from './domain.mjs'
import {
  s,
  open,
  toast,
  run,
  me,
  need,
  set,
  close,
  go,
  table,
  userId,
  data,
  personal,
  latest,
  markSeen,
  unread,
  top,
} from './state.js'
import { Sheet, Note, NavRow, Empty, Button, Icon, I, time } from './ui.jsx'
const bubble = (id, m) =>
  unread(id, m) ? <span class="unread">Yeni</span> : <small>{time(m?.created_at)}</small>
const title = (t) => (t.guest_id === userId() ? t.post?.author || 'İlan sahibi' : t.guest)
export function Inbox() {
  const ordered = s.threads
    .map((t) => ({ t, last: latest(s.messages, (m) => t.id === m.thread_id) }))
    .filter((x) => x.last || x.t.guest_id === userId())
    .sort((a, b) =>
      (b.last?.created_at || b.t.created_at).localeCompare(a.last?.created_at || a.t.created_at),
    )
  const support = unique(s.tickets.map((m) => m.member_id))
  if (!me())
    return (
      <Empty
        icon="message-circle"
        title="Mesajlarına ulaş"
        desc="İlan sahipleriyle özel olarak konuşmak için giriş yap."
      >
        <Button action={() => need(() => go('inbox'))}>Giriş yap</Button>
      </Empty>
    )
  return (
    <section class="panel">
      <h2>Mesajlar</h2>
      <div class="list">
        {(s.admin ? support : [userId()]).map((id) => {
          const m = s.tickets.find((x) => x.member_id === id)
          return (
            <NavRow
              icon="headphones"
              title={s.admin ? 'Destek · ' + id.slice(0, 8) : 'Yöneticiyle konuş'}
              sub={m?.body || 'Sorular, grup daveti ve güvenlik'}
              end={bubble('help' + id, m)}
              action={() => open('support', { memberId: id })}
            />
          )
        })}
      </div>
      <h3>İlan sohbetleri</h3>
      {!ordered.length ? (
        <Empty
          icon="messages-square"
          title="Henüz sohbet yok"
          desc="Bir ilanın ayrıntısını aç ve “Mesaj gönder” seçeneğine dokun."
        >
          <Button style="secondary" action={() => go('discover')}>
            İlanları keşfet
          </Button>
        </Empty>
      ) : (
        <div class="list">
          {ordered.map(({ t, last }) => (
            <NavRow
              icon="message-circle"
              title={title(t) + ' · ' + (t.post?.title || 'İlan kapalı')}
              sub={last?.body || 'İlk mesajı sen yaz'}
              end={bubble(t.id, last)}
              action={() => open('chat', { thread: t })}
            />
          ))}
        </div>
      )}
    </section>
  )
}
export function Chat({ thread, memberId = userId(), prefill = '' }) {
  const t = thread && s.threads.find((x) => x.id === thread.id)
  const help = !thread,
    id = help ? 'help' + memberId : thread.id
  const [text, write] = useState(prefill),
    [past, setPast] = useState([]),
    ref = useRef(null)
  const live = (help ? s.tickets : s.messages).filter((m) =>
    help ? m.member_id === memberId : m.thread_id === id,
  )
  const list = Array.from(new Map([...past, ...live].map((m) => [m.id, m])).values()).sort((a, b) =>
    a.created_at.localeCompare(b.created_at),
  )
  const last = list.at(-1),
    current = top()
  const getMessages = () =>
    table(help ? 'support' : 'messages')
      .select('*')
      .eq(help ? 'member_id' : 'thread_id', help ? memberId : id)
      .order('created_at', { ascending: false })
  useEffect(() => {
    data(getMessages().limit(100))
      .then(setPast)
      .catch(() => toast('Mesajlar yüklenemedi.'))
  }, [id])
  useEffect(() => {
    if (current.type === 'support' || current.type === 'chat') {
      if (last) markSeen(id, last)
      if (ref.current) ref.current.scrollTop = ref.current.scrollHeight
    }
  }, [last?.id, current])
  const send = (e) => {
    e.preventDefault()
    if (!text.trim()) return
    run(async () => {
      const body = text.trim()
      const row = await data(
        table(help ? 'support' : 'messages')
          .insert(help ? { member_id: memberId, body } : { thread_id: id, body })
          .select('*')
          .single(),
      )
      write('')
      const k = help ? 'tickets' : 'messages'
      set({ [k]: [row, ...s[k].filter((m) => m.id !== row.id)] })
    })
  }
  const disabled = !help && (!t?.post || t.post.closed || t.post.hidden)
  const peer = !help && (thread.guest_id === userId() ? thread.owner_id : thread.guest_id)
  return (
    <Sheet
      title={help ? (s.admin ? 'Üye desteği' : 'Yöneticiyle konuş') : title(thread)}
      className="chat"
      foot={
        disabled ? (
          <p>Bu sohbet artık mesaj kabul etmiyor.</p>
        ) : (
          <form class="composer" onSubmit={send}>
            <input
              placeholder="Mesaj yaz…"
              aria-label="Mesaj"
              required
              value={text}
              maxLength="1200"
              onInput={(e) => write(e.target.value)}
            />
            <Button icon="send" aria-label="Gönder" type="submit" disabled={!text.trim()} />
          </form>
        )
      }
    >
      {help ? (
        <Note icon="headphones">Özel destek konuşması. Şifreni veya SMS kodunu paylaşma.</Note>
      ) : (
        <div class="spread">
          <strong>{t?.post?.title || 'İlan kapalı'}</strong>
          <Icon n="ban" label="Kullanıcıyı engelle" action={() => open('block', { peer })} />
        </div>
      )}
      {help && s.admin && (
        <Button style="secondary" action={() => open('member', { id: memberId })}>
          Üyeyi incele
        </Button>
      )}
      <div class="talk" ref={ref}>
        {list.length >= 100 && (
          <button
            class="text"
            onClick={() =>
              run(async () => {
                const rows = await data(
                  getMessages().lt('created_at', list[0].created_at).limit(100),
                )
                if (!rows.length) toast('İlk mesaja ulaştın.')
                setPast([...rows, ...past])
              })
            }
          >
            Önceki mesajlar
          </button>
        )}
        {!list.length && (
          <p class="muted">
            {help
              ? 'Yöneticiye mesaj bırakabilirsin.'
              : 'İlanla ilgili sorunu buradan sor. Ön ödeme yapma.'}
          </p>
        )}
        {list.map((m) => (
          <div key={m.id} class={'bubble ' + (m.sender_id === userId() ? 'out' : '')}>
            {m.body}
            <small>
              {new Date(m.created_at).toLocaleString('tr-TR', {
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </small>
          </div>
        ))}
      </div>
    </Sheet>
  )
}
export function Block({ peer }) {
  return (
    <Sheet title="Kullanıcı engellensin mi?">
      <div class="form">
        <p>Bu kişiyle sohbetler gizlenir. Profilinden engeli kaldırabilirsin.</p>
        <Button
          style="danger"
          action={() =>
            run(async () => {
              await data(table('blocks').insert({ blocked: peer }))
              close()
              await personal()
              toast('Kullanıcı engellendi.')
            })
          }
        >
          Engelle
        </Button>
      </div>
    </Sheet>
  )
}
