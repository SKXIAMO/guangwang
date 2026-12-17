import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  copyFileSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  renameSync,
  existsSync,
} from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { agreement, privacy, developerEmail, edition, contactTitle } from './src/documents.mjs'

process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const read = (p) => readFileSync(p, 'utf8')
const sha = (data) => createHash('sha256').update(data).digest('hex')
const tmp = mkdtempSync('./.site-')
const put = (file, data) => writeFileSync(tmp + '/' + file, data)
for (const path of ['media', 'support', 'privacy', 'terms', 'welcome']) mkdirSync(tmp + '/' + path)
const webAssets = [
  'icon.png',
  'mark.png',
  'headline.woff2',
  'wordmark.woff2',
  'text.woff2',
  'studio.webp',
  'leap.webp',
  'discover.webp',
  'rooms.webp',
  'publish.webp',
  'licenses.txt',
]
for (const asset of webAssets) copyFileSync('assets/' + asset, tmp + '/media/' + asset)

// Only the full-size studio photo needs a second request.
const photo = readFileSync('assets/welcome/leap.webp')
const photoName = 'leap-' + sha(photo).slice(0, 10) + '.webp'
put('welcome/' + photoName, photo)
const mime = { png: 'image/png', webp: 'image/webp', woff2: 'font/woff2' }
const welcome = read('src/welcome.html')
  .replaceAll('PHOTO_URL', './' + photoName)
  .replace(/INLINE\(([\w-]+)\.(png|webp|woff2)\)/g, (_, name, ext) => {
    const bytes = readFileSync('assets/welcome/' + name + '.' + ext)
    return 'data:' + mime[ext] + ';base64,' + bytes.toString('base64')
  })
  .replace(/\n[ \t]+/g, '\n')
put('welcome/index.html', welcome)
copyFileSync('assets/welcome-licenses.txt', tmp + '/welcome/licenses.txt')
put('media/site.css', read('src/site.css'))
put('media/site.js', read('src/site.js'))
const arrow = (direction = 'out') =>
  `<svg class="arrow ${direction}" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`
const spark = `<svg class="spark" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M13 0h6l-1 11 7-9 5 5-9 7 11-1v6l-11-1 9 7-5 5-7-9 1 11h-6l1-11-7 9-5-5 9-7-11 1v-6l11 1-9-7 5-5 7 9Z"/></svg>`
const features = [
  {
    title: 'Discover routines',
    info: 'Catch a detail you love, like a pause before the beat drops. Watch the full routine and follow the dancer for more.',
    image: 'discover',
    alt: 'Popular dance videos and the creator leaderboard in Vedol',
  },
  {
    title: 'Share your take',
    info: 'Post a clip from rehearsal or a finished piece. Add a caption to tell people what you tried or whose choreography inspired you.',
    image: 'publish',
    alt: 'The video picker, caption field and Save button',
  },
  {
    title: 'Join a dance room',
    info: 'Stuck on the last eight counts? Ask other dancers how they practice the transition, or start a room for your crew.',
    image: 'rooms',
    alt: 'Themed room with a host, dancers and practice notes',
  },
]
const faq = [
  [
    'Can I watch without signing up?',
    'Yes. You can explore videos as a guest. Sign in when you’re ready to share a routine, message a dancer or join a room.',
  ],
  [
    'What can I post?',
    'A few counts from practice, your own choreography or a fresh take on a routine you love. Use music and footage you have permission to share, and credit the choreographer.',
  ],
  [
    'How do I find a dancer again?',
    'Tap the dancer’s name on a video and choose Follow. You can find their profile later under Following on your own profile.',
  ],
  [
    'What happens in a dance room?',
    'Dancers share practice tips in a public conversation. Ask how to land a turn or start a room about a style you love. For a one-to-one conversation, send a direct message.',
  ],
]

const help = [
  [
    'How do I watch as a guest?',
    'Review the User Agreement and Privacy Policy. If you agree, select the checkbox and tap “I’m new” to start watching.',
  ],
  [
    'How do I post my first video?',
    'Sign in and tap + beside Popular. Tap the video icon, choose a clip from your phone and add a caption if you like. Tap Save to publish it on your profile.',
  ],
  [
    'How do I join or start a dance room?',
    'Open Chat room and pick a topic to join the conversation. Tap Create to start your own room. Everyone can read room messages. Rooms support text conversations. For voice notes, use a direct message.',
  ],
  [
    'How do I send a voice note?',
    'Open a direct conversation and switch to voice. Allow microphone access when prompted. Press and hold to record, then release to send.',
  ],
  [
    'How do I report or block someone?',
    'Open the menu on their video or profile. Choose Report to tell us what happened, or Blacklist to block the account. You can review blocked accounts in Settings under Blacklist.',
  ],
  [
    'What if I can’t sign in?',
    'Check your connection and enter the email address and password you used to sign up. If you see a warning about too many attempts, wait before trying again. Automatic password resets are unavailable. Never send your password by email.',
  ],
  [
    'How do I delete my account?',
    'Save copies of any videos you want to keep. Open your profile, tap Settings, choose Delete Account and confirm. You can’t undo this. The Privacy Policy explains what may remain after deletion.',
  ],
]
const questions = (pairs) =>
  pairs
    .map(
      ([q, a]) =>
        `<details><summary>${q}<span aria-hidden="true"></span></summary><p>${a}</p></details>`,
    )
    .join('')
const contact = `<a class="email" href="mailto:${developerEmail}">${developerEmail}${arrow()}</a>`
const genres = [
  'Hip hop',
  'Ballet',
  'Freestyle',
  'Contemporary',
  'Breaking',
  'House',
  'Jazz',
  'Popping',
  'Locking',
  'Hip hop',
  'Ballet',
  'Freestyle',
]
const home = read('src/index.html')
  .replaceAll('{{arrow-out}}', arrow())
  .replace('{{arrow-down}}', arrow('down'))
  .replace('{{spark}}', spark)
  .replace('{{genres}}', genres.map((name) => '<span>' + name + '</span>' + spark).join(''))
  .replace(
    '{{steps}}',
    features
      .map(
        (feature, i) => `<details name="demo"${i === 0 ? ' open' : ''}>
            <summary><span class="index">0${i + 1}</span>${feature.title}${arrow('right')}</summary>
            <p>${feature.info}</p>
            <noscript><a href="./media/${feature.image}.webp">View screen</a></noscript>
          </details>`,
      )
      .join(''),
  )
  .replace(
    '{{previews}}',
    features
      .map(
        (feature, i) =>
          `<img width="375" height="812" src="./media/${feature.image}.webp" alt="${feature.alt}" loading="lazy" ${i ? 'hidden' : ''}>`,
      )
      .join(''),
  )
  .replace('{{questions}}', questions(faq))
put('index.html', home)

const support = `<main id="main" class="page wrap">
  <section><h1>Vedol <span>support</span></h1>
  <p>Need help with your account, a video or a dance room? Tell us what happened and what you were trying to do. Please leave out passwords and private messages.</p>
  ${contact}</section>
  <section><h2>Common questions</h2><div class="faqs">${questions(help)}</div></section>
</main>`
const policy = (doc) => `<main id="main" class="page wrap">
  <article>
    <h1>${doc.title}</h1><small>${edition}</small><p>${doc.intro}</p>
    ${doc.sections.map(([title, body]) => `<h2>${title}</h2><p>${body}</p>`).join('')}
    <h2>${contactTitle}</h2>${contact}
  </article>
</main>`
function page(path, title, description, body) {
  const base = '../'
  const logo = `<a href="${base}" class="brand" aria-label="Vedol home"><img src="${base}media/mark.png" width="44" height="30" alt="">Vedol</a>`
  put(
    path + 'index.html',
    `<!doctype html>
<html lang="en"><head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
  <title>${title}</title>
  <meta name="description" content="${description}">
  <link rel="canonical" href="https://app.8en9nd4j.link/${path}">
  <link rel="icon" type="image/png" href="${base}media/icon.png">
  <link rel="preload" as="font" type="font/woff2" crossorigin href="${base}media/headline.woff2">
  <link href="${base}media/site.css" rel="stylesheet">
  <script src="${base}media/site.js" defer></script>
</head>
<body class="document">
<a href="#main" class="skip">Skip to content</a>
<header><div class="wrap bar">
  ${logo}
  <nav aria-label="Main"><a href="${base}#features">Features</a><a href="${base}#faq">FAQ</a><a href="${base}support/" class="support" ${path === 'support/' ? 'aria-current="page"' : ''}>Support ${arrow()}</a></nav>
</div></header>
${body}
<footer><div class="wrap bar">${logo}
  <nav aria-label="Footer"><a href="${base}support/">Support</a><a href="${base}privacy/">${privacy.title}</a><a href="${base}terms/">${agreement.title}</a></nav>
  <small>© 2026 Vedol</small>
</div></footer>
</body></html>`,
  )
}
page(
  'support/',
  'Vedol Support',
  'Get help with Vedol, from posting your first routine to managing your account.',
  support,
)
page('privacy/', 'Privacy Policy — Vedol', privacy.intro, policy(privacy))
page('terms/', 'User Agreement — Vedol', agreement.intro, policy(agreement))
put('_redirects', read('src/_redirects'))
const cache = '/welcome/' + photoName + '\n  Cache-Control: public, max-age=31536000, immutable'
put('_headers', read('src/_headers') + '\n' + cache + '\n')
mkdirSync('build', { recursive: true })
if (existsSync('build/site')) rmSync('build/site', { recursive: true })
renameSync(tmp, 'build/site')
if (process.argv.includes('--zip')) {
  mkdirSync('delivery', { recursive: true })
  const zip = 'delivery/vedol-site.zip'
  const files = readdirSync('build/site', { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map(
      (e) =>
        e.parentPath.slice('build/site/'.length) +
        (e.parentPath === 'build/site' ? '' : '/') +
        e.name,
    )
    .sort()
  const output = process.cwd() + '/delivery/vedol-site-' + process.pid + '.zip'
  execFileSync('zip', ['-Xq', output, ...files], { cwd: 'build/site' })
  renameSync(output, zip)
  console.log('ZIP', sha(readFileSync(zip)))
}
