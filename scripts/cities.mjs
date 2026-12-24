// Rebuild from GeoNames cities15000.txt and countryInfo.txt, CC BY 4.0.
import fs from 'node:fs'
const lines = (file) =>
  fs
    .readFileSync(file, 'utf8')
    .split('\n')
    .filter((x) => x && !x.startsWith('#'))
    .map((x) => x.split('\t'))
const places = Object.create(null),
  names = new Intl.DisplayNames(['tr'], { type: 'region' })
for (const [cc, , , , name, capital, , , , , currency] of lines(process.argv[2])) {
  if (!/^[A-Z]{2}$/.test(cc) || ['AN', 'CS', 'YU'].includes(cc)) continue
  places[cc] = [names.of(cc) || name, currency || 'USD', []]
}
for (const row of lines(process.argv[3]).sort((a, b) => +b[14] - a[14])) {
  const [id, name, ascii, , , , , feature, cc] = row,
    a = places[cc]?.[2]
  if (
    !a ||
    feature === 'PPLX' ||
    (a.length >= 25 && +row[14] < 150000 && !['PPLC', 'PPLA'].includes(feature)) ||
    /[,:{}"\\]/.test(name)
  )
    continue
  if (!a.includes(name)) a.push(name)
}
places.AE[2] = [
  'Dubai',
  'Abu Dhabi',
  'Sharjah',
  'Ajman',
  'Ras Al Khaimah',
  'Al Ain',
  'Fujairah',
  'Umm Al Quwain',
  'Khor Fakkan',
  'Hatta',
  'Dibba Al-Fujairah',
  'Kalba',
  'Al Ruwais',
  'Zayed City',
  'Dibba Al-Hisn',
]
places.TR[2] = Array.from(
  new Set([
    'İstanbul',
    'Ankara',
    'İzmir',
    'Antalya',
    'Bursa',
    'Muğla',
    'Bodrum',
    'Mersin',
    'Alanya',
    'Sakarya',
    'Kocaeli',
    ...places.TR[2],
  ]),
)
for (const k in places) if (!places[k][2].length) delete places[k]
console.log(
  Object.keys(places).length,
  Object.values(places).reduce((s, c) => s + c[2].length, 0),
)
fs.writeFileSync('src/cities.json', JSON.stringify(places))
