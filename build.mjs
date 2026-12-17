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
import { agreement, privacy, developerEmail, edition, revision } from './src/documents.mjs'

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
const welcome = read('src/welcome.html').replace(/FILE\(([\w.-]+)\)/g, (_, name) => {
  const bytes = readFileSync('assets/' + name)
  const file = name.replace('.', '-' + sha(bytes).slice(0, 10) + '.')
  put('welcome/' + file, bytes)
  return './' + file
})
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
    info: 'Start with Popular. Tap a video to watch the full routine, then tap the dancer’s name to see more of their work.',
    image: 'discover',
    alt: 'Popular dance videos and the creator leaderboard in Vedol',
  },
  {
    title: 'Share your take',
    info: 'Tap + next to Popular, pick a video from your phone and add a caption. Tap Save to publish it to your profile.',
    image: 'publish',
    alt: 'The video picker, caption field and Save button',
  },
  {
    title: 'Join a dance room',
    info: 'Open Chat room and choose a topic. Ask how to land a turn, trade practice tips or start a room for your own crew.',
    image: 'rooms',
    alt: 'Themed room with a host, dancers and practice notes',
  },
]
const faq = [
  [
    'Can I watch without an account?',
    'Yes. After reviewing the terms and selecting the agreement checkbox, choose “I’m new” to browse as a guest. Sign in to publish videos, message dancers or join a room.',
  ],
  [
    'How do I post my first video?',
    'Sign in, tap + beside Popular and select the video icon. Choose a clip you have permission to share, add a caption if you like and tap Save. You’ll find the video on your profile.',
  ],
  [
    'How do dance rooms work?',
    'Select Chat room, choose a room and type a message. Tap Create to start one with your own topic. Room posts are public. Live room audio is currently unavailable.',
  ],
  [
    'Can I send a voice message?',
    'Open a private conversation, switch to voice and hold the microphone to record. Allow microphone access when prompted. Release to send.',
  ],
  [
    'How do I report or block someone?',
    'Open the menu on their video or profile. Choose Report to submit a concern or Blacklist to block the account. You can review blocked accounts in Settings.',
  ],
  [
    'What if I can’t sign in?',
    'Check your connection and use the email and password you registered with. If you see a message about too many attempts, wait before trying again. Automatic password resets are unavailable. Never email a password.',
  ],
  [
    'How do I delete my account?',
    'Open your profile, tap Settings, then Delete Account and confirm. Save a copy of any work you want to keep first. The Privacy Policy explains what may remain after deletion.',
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
const home = `<main id="main">
  <section class="hero" aria-labelledby="title">
    <picture class="scene">
      <source media="(max-width: 700px)" srcset="./media/leap.webp">
      <img src="./media/studio.webp" alt="A dancer suspended in a leap across a sunlit wooden studio" fetchpriority="high">
    </picture>
    <div class="wrap intro">
      <h1 id="title">Find your<br><span>next <span class="move">move.<svg viewBox="0 0 374 43" fill="currentColor" aria-hidden="true"><path d="M2 27Q99 -1 348 2l23 5-34 4 14 2C199 13 98 24 18 39L5 36l13-5-18 1Z"/><path d="M85 34Q209 10 315 17l-5 3Q203 21 74 41Z"/></svg></span></span></h1>
      <p>Watch short dance videos, share your choreography and meet dancers in themed chat rooms.</p>
      <a class="button" href="#features">Explore Vedol ${arrow('down')}</a>
    </div>
    <svg class="rays" viewBox="0 0 103 115" fill="currentColor" aria-hidden="true"><path d="M12 3Q15 1 21 9L48 69Q47 76 41 70L8 13Q5 6 12 3ZM72 14Q83 9 81 24L70 65Q65 70 64 64L67 23Z M2 70Q3 64 11 68L34 89Q41 98 30 95L4 79Z"/></svg>
  </section>
  <div class="tape" aria-hidden="true"><div>${['Hip hop', 'Ballet', 'Freestyle', 'Contemporary', 'Breaking', 'House', 'Jazz', 'Popping', 'Locking', 'Hip hop', 'Ballet', 'Freestyle'].map((name) => `<span>${name}</span>${spark}`).join('')}</div></div>
  <section class="showcase" id="features" aria-labelledby="features-title">
    <div class="wrap split">
      <div class="features-text">
        <h2 id="features-title">Inside <span>Vedol</span></h2>
        <div class="steps">
          ${features
            .map(
              (feature, i) => `<details name="demo"${i === 0 ? ' open' : ''}>
            <summary><span class="index">0${i + 1}</span>${feature.title}${arrow('right')}</summary>
            <p>${feature.info}</p>
            <noscript><a href="./media/${feature.image}.webp">View screen</a></noscript>
          </details>`,
            )
            .join('')}
        </div>
      </div>
      <div class="demo" data-reveal>
        <div class="disc"></div>
        ${spark}
        <div class="phone">
          ${features.map((feature, i) => `<img width="375" height="812" src="./media/${feature.image}.webp" alt="${feature.alt}" loading="lazy" ${i ? 'hidden' : ''}>`).join('')}
        </div>
        <svg class="loop" viewBox="0 0 244 145" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" aria-hidden="true"><path d="M235 121C179 153 67 121 75 65 80 30 136 55 109 83 82 112 20 67 21 14M5 50Q12 24 21 9L45 37"/></svg>
      </div>
    </div>
  </section>
  <section class="answers" id="faq" aria-labelledby="faq-title">
    <div class="wrap split" data-reveal>
      <div><h2 id="faq-title">Questions<span>?</span></h2><a class="textlink" href="./support/">Get support ${arrow('out')}</a></div>
      <div class="faqs">${questions(faq.slice(0, 4))}</div>
    </div>
  </section>
</main>`
const support = `<main id="main" class="page wrap">
  <section><h1>Vedol <span>support</span></h1>
  <p>Need help with a video, your account or a room? Email the developer with the steps you took, your device model and what happened. Leave out passwords and private messages.</p>
  ${contact}</section>
  <section><h2>Common questions</h2><div class="faqs">${questions(faq)}</div></section>
</main>`
const policy = (doc) => `<main id="main" class="page wrap">
  <article data-revision="${revision}">
    <h1>${doc.title}</h1><small>Vedol &nbsp; / &nbsp; ${edition}</small><p>${doc.intro}</p>
    ${doc.sections.map(([title, body]) => `<h2>${title}</h2><p>${body}</p>`).join('')}
    <h2>Contact the developer</h2>${contact}
  </article>
</main>`
function page(path, title, description, body) {
  const base = path ? '../' : './'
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
<body class="${path ? 'document' : 'landing'}">
<a href="#main" class="skip">Skip to content</a>
<header><div class="wrap bar">
  ${logo}
  <nav aria-label="Main"><a href="${base}#features">Features</a><a href="${base}#faq">FAQ</a><a href="${base}support/" class="support" ${path === 'support/' ? 'aria-current="page"' : ''}>Support ${arrow()}</a></nav>
</div></header>
${body}
<footer><div class="wrap bar">${logo}
  <nav aria-label="Footer"><a href="${base}support/">Support</a><a href="${base}privacy/">Privacy Policy</a><a href="${base}terms/">User Agreement</a></nav>
  <small>© 2026 Vedol</small>
</div></footer>
</body></html>`,
  )
}
page(
  '',
  'Vedol — Find your next move',
  'Discover short dance videos, publish your own choreography and swap practice tips in themed dance rooms.',
  home,
)
page(
  'support/',
  'Vedol Support',
  'Get help with Vedol, from posting your first routine to managing your account.',
  support,
)
page('privacy/', 'Privacy Policy — Vedol', privacy.intro, policy(privacy))
page('terms/', 'User Agreement — Vedol', agreement.intro, policy(agreement))
put('_redirects', read('src/_redirects'))
const cache = readdirSync(tmp + '/welcome')
  .filter((name) => /-[0-9a-f]{10}\./.test(name))
  .map((name) => '/welcome/' + name + '\n  Cache-Control: public, max-age=31536000, immutable')
  .join('\n')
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
