export const categories = {
  all: ['Tümü', 'layout-grid', '#5147ea', '#e9e8ff'],
  home: ['Emlak', 'house', '#4755d9', '#e5eaff', 'Oda sayısı, büyüklük, kira süresi'],
  car: ['Araç', 'car-front', '#0e829f', '#dcf5fb', 'Marka, model, yıl, kilometre'],
  job: ['İş', 'briefcase-business', '#ae5c08', '#fff0d7', 'Pozisyon, çalışma şekli'],
  service: ['Hizmet', 'sparkles', '#087962', '#d9f6ef', 'Temizlik, bakım, onarım…'],
  taxi: ['Ulaşım', 'car-taxi-front', '#bd4a21', '#ffebe2', 'Nereden, nereye, ne zaman?'],
  event: ['Etkinlik', 'calendar-days', '#b53385', '#ffe5f6', 'Tarih, saat ve buluşma noktası'],
  shop: ['İşletme', 'store', '#7639d6', '#f1e6ff', 'İşletme ve çalışma saatleri'],
  class: ['Eğitim', 'graduation-cap', '#0b619c', '#e2f3ff', 'Ders, seviye veya dil'],
  market: ['Al sat', 'shopping-bag', '#096d55', '#e3f7eb', 'Ürün durumu, marka veya model'],
  money: ['Döviz', 'banknote', '#896000', '#fff4d3', 'Örn. TL ve AED için lisanslı kurum önerisi'],
  community: ['Topluluk', 'users', '#3361c4', '#edf2ff', 'İlgi alanı veya konu'],
  other: ['Diğer', 'ellipsis', '#5d657b', '#eff1f6', 'İsteğe bağlı ek bilgi'],
}
export const initialCities = ['AE:Dubai', 'AE:Abu Dhabi']
export const cityName = (id) => String(id).split(':').slice(1).join(':')
export const fold = (x) =>
  String(x ?? '')
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}+]+/gu, ' ')
    .trim()
export const unique = (a) => Array.from(new Set(a))
export const toggle = (a, x) => (a.includes(x) ? a.filter((v) => v !== x) : [...a, x])
export const isUrgent = (p) =>
  !!p.urgent && (p.sample || Date.now() - Date.parse(p.created_at) < 86400000)
export const priceText = (p) =>
  p.price == null
    ? p.kind === 'want'
      ? 'Teklif bekliyor'
      : 'Görüşülür'
    : Number(p.price) === 0
      ? 'Ücretsiz'
      : Number(p.price).toLocaleString('tr-TR', { maximumFractionDigits: 2 }) + ' ' + p.currency
export const cleanPhone = (x) => x.replace(/[\s().-]/g, '').replace(/^00/, '+')
export const validPhone = (x) => /^\+[1-9]\d{7,14}$/.test(cleanPhone(x))
export const inviteOK = (x) => /^https:\/\/chat\.whatsapp\.com\/[\w-]{16,40}$/.test(x)
export function matches(p, q) {
  const content = fold(
    [
      p.title,
      p.body,
      p.area,
      p.author,
      p.extra,
      categories[p.category]?.[0],
      p.cities.map(cityName).join(' '),
      p.currency,
      isUrgent(p) ? 'acil' : '',
    ].join(' '),
  )
  return fold(q)
    .split(' ')
    .every((w) => content.includes(w))
}
export function filter(items, state) {
  const { category, kind, query, urgent, onlyPhoto, min, max, currency, cities, sort } = state
  const list = items.filter(
    (p) =>
      !p.closed &&
      !p.hidden &&
      p.cities.some((c) => cities.includes(c)) &&
      (category === 'all' || p.category === category) &&
      (!kind || kind === p.kind) &&
      (!urgent || isUrgent(p)) &&
      (!onlyPhoto || p.photos.length > 0) &&
      (!currency || p.currency === currency) &&
      (min === '' || (p.price != null && +p.price >= +min)) &&
      (max === '' || (p.price != null && +p.price <= +max)) &&
      matches(p, query),
  )
  if (sort === 'urgent') list.sort((a, b) => Number(isUrgent(b)) - Number(isUrgent(a)))
  if (sort === 'old') list.reverse()
  if (['asc', 'desc'].includes(sort))
    list.sort((a, b) =>
      a.price == null
        ? b.price == null
          ? 0
          : 1
        : b.price == null
          ? -1
          : a.currency.localeCompare(b.currency) ||
            (sort === 'asc' ? a.price - b.price : b.price - a.price),
    )
  return list
}
export const filters = {
  category: 'all',
  kind: '',
  query: '',
  urgent: false,
  onlyPhoto: false,
  min: '',
  max: '',
  currency: '',
  sort: 'new',
}
const demos = [
  [
    'home',
    0,
    'Dubai Marina’da eşyalı 1+1',
    'Marina manzaralı, aydınlık ve balkonlu daire. Metroya yürüyerek beş dakika. Aylık kiraya aidat dahildir.',
    'Dubai Marina',
    7400,
    '/ ay',
    '1+1 · 82 m²',
    'Dubai',
    'Ada K.',
  ],
  [
    'taxi',
    3,
    'Havalimanına taksi arıyorum',
    'İki yolcu ve iki valiz için Corniche bölgesinden havalimanına lisanslı taksi önerisi arıyorum.',
    'Corniche',
    null,
    '',
    'Corniche → AUH',
    'Abu Dhabi',
    'Can A.',
    'want',
    true,
  ],
  [
    'event',
    1,
    'Kite Beach’te plaj voleybolu',
    'Hafta sonu gün batımında sahilde buluşalım. Her seviyeden oyuncuya açığız. Top ve file bizden.',
    'Kite Beach',
    0,
    '',
    'Cumartesi · 17.30',
    'Dubai',
    'Ece Y.',
  ],
  [
    'car',
    2,
    'Sportif coupé, düşük kilometre',
    'Bakım kayıtları mevcut. Aracı yerinde görebilir, bağımsız ekspertiz yaptırabilirsiniz.',
    'Jumeirah',
    119000,
    '',
    '2023 · 24.000 km',
    'Dubai',
    'Ali E.',
  ],
  [
    'service',
    5,
    'Haftalık ev temizliği',
    'Haftada bir gün iki odalı daire için düzenli temizlik desteği arıyorum.',
    'Al Reem Island',
    190,
    '/ gün',
    'Hafta içi',
    'Abu Dhabi',
    'İpek A.',
    'want',
  ],
  [
    'shop',
    4,
    'Yeni kahve köşemize bekleriz',
    'Günlük çekilen kahve, taze kruvasan ve bahçede kahvaltı. Dizüstü bilgisayarınızla çalışabilirsiniz.',
    'Al Wasl',
    null,
    '',
    '08.00 – 20.00',
    'Dubai',
    'Bahçe Kafe',
  ],
  [
    'class',
    6,
    'Bire bir İngilizce dersleri',
    'Günlük konuşma pratiği ve iş İngilizcesi için yüz yüze veya çevrimiçi bire bir dersler.',
    'Downtown',
    120,
    '/ saat',
    'A1 – B2',
    'Dubai',
    'Selin T.',
  ],
  [
    'job',
    7,
    'Tasarım ekibimize katıl',
    'Küçük tasarım stüdyomuz için dijital tasarımcı arıyoruz. Portföyünüzü mesajla tanıtabilirsiniz.',
    'Business Bay',
    null,
    '',
    'Tam zamanlı',
    'Dubai',
    'Studio D.',
    'want',
  ],
  [
    'event',
    8,
    'Padel için iki kişi arıyoruz',
    'Yeni başlayanlar için hafta sonu padel maçı. Raketinizi yanınızda getirin.',
    'Yas Island',
    65,
    '/ kişi',
    'Pazar · 10.00',
    'Abu Dhabi',
    'Mert İ.',
    'want',
  ],
]
export const examples = demos.map(
  (
    [
      category,
      photo,
      title,
      body,
      area,
      price,
      unit,
      extra,
      city,
      author,
      kind = 'offer',
      urgent = false,
    ],
    i,
  ) => ({
    id: 'sample-' + i,
    sample: true,
    category,
    title,
    body,
    area,
    price,
    unit,
    extra,
    author,
    kind,
    urgent,
    cities: ['AE:' + city],
    currency: 'AED',
    photos: ['media/scene' + photo + '.webp'],
  }),
)
