import fs from 'node:fs'
import { build } from 'esbuild'
const icons =
  'layout-grid house car-front briefcase-business sparkles car-taxi-front calendar-days store graduation-cap shopping-bag banknote users ellipsis x search check chevron-down chevron-left chevron-right map-pin heart images zap landmark arrow-right message-circle layers headphones shield-check ban toggle-right toggle-left log-out send external-link user-round messages-square share-2 pencil trash-2 info flag image-plus compass plus arrow-up-down sliders-horizontal eye-off'.split(
    ' ',
  )
const symbols = icons
  .map((name) => {
    const body = fs
      .readFileSync('node_modules/lucide-static/icons/' + name + '.svg', 'utf8')
      .split(/<svg[^>]*>/)[1]
      .split('</svg>')[0]
    return '<g id="i-' + name + '">' + body.trim() + '</g>'
  })
  .join('')
const sprite =
  '<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" style="display:none"><defs>' +
  symbols +
  '</defs></svg>'
const font = 'node_modules/@fontsource-variable/manrope/'
for (const k of ['latin', 'latin-ext'])
  fs.copyFileSync(font + 'files/manrope-' + k + '-wght-normal.woff2', 'web/media/' + k + '.woff2')
const notices = ['lucide-static', '@fontsource-variable/manrope', 'preact', '@supabase/supabase-js']
  .map((n) => n + '\n' + fs.readFileSync('node_modules/' + n + '/LICENSE', 'utf8'))
  .join('\n\n')
fs.writeFileSync(
  'web/NOTICE.txt',
  'Locality data adapted from GeoNames (https://www.geonames.org/) · CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ · filtered, localized and grouped by country.\n\n' +
    notices,
)
await build({
  entryPoints: ['src/main.jsx'],
  outfile: 'web/app.js',
  target: 'chrome100',
  jsx: 'automatic',
  jsxImportSource: 'preact',
  bundle: true,
  minify: true,
  legalComments: 'inline',
  banner: { js: 'document.body.insertAdjacentHTML("beforeend",' + JSON.stringify(sprite) + ');' },
})
