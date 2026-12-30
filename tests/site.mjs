import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { strict as assert } from 'node:assert'
import { createHash } from 'node:crypto'
import { agreement, privacy, edition, developerEmail, contactTitle } from '../src/documents.mjs'
const { chromium, webkit } = createRequire(import.meta.url)('playwright')
const remote = process.env.SITE_URL
const origin = remote || 'https://vedol.test'
const root = mkdtempSync(join(tmpdir(), 'vedol-site-'))
const output = process.env.REPORT || 'reports/' + (remote ? 'live' : 'zip')
const zip = 'delivery/vedol-site.zip'
execFileSync('unzip', ['-q', zip, '-d', root])
mkdirSync(output, { recursive: true })
const report = {
  origin,
  zip: createHash('sha256').update(readFileSync(zip)).digest('hex'),
  checks: [],
  errors: [],
}
const pass = (name) => report.checks.push(name)
const chrome = await chromium.launch({ channel: 'chrome' })
let apple
async function visit(width, height, extra = {}, browser = chrome) {
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: width < 800,
    hasTouch: width < 800,
    ...extra,
  })
  page.setDefaultTimeout(remote ? 16000 : 6000)
  page.on('pageerror', (err) => report.errors.push(err.message))
  page.on('response', (r) => {
    if (r.status() >= 400) report.errors.push(r.status() + ' ' + r.url())
  })
  if (!remote)
    await page.context().route(origin + '/**', (route) => {
      const name = new URL(route.request().url()).pathname
      const path = join(root, name + (name.endsWith('/') ? 'index.html' : ''))
      return existsSync(path) ? route.fulfill({ path }) : route.fulfill({ status: 404 })
    })
  return page
}
async function go(page, path = '/') {
  const r = await page.goto(origin + path)
  assert.equal(r.status(), 200)
  await page.evaluate(() => document.fonts.ready)
  const excess = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  assert(excess < 2, path + ' overflows by ' + excess)
}
async function shot(page, name, fullPage = false) {
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.allSettled(
      [...document.images].filter((i) => i.loading != 'lazy' || i.complete).map((i) => i.decode()),
    )
  })
  await page.screenshot({ path: join(output, name + '.png'), animations: 'disabled', fullPage })
}
async function gallery() {
  for (const [w, h] of [
    [1440, 900],
    [375, 812],
    [320, 568],
    [844, 390],
    [768, 1024],
  ]) {
    const p = await visit(w, h)
    await go(p)
    await p
      .locator('.phone img')
      .first()
      .evaluate((el) => {
        el.loading = 'eager'
        return el.decode().catch(() => {})
      })
    await shot(p, 'home-' + w, true)
    await go(p, '/welcome/')
    await shot(p, 'welcome-' + w)
    await p.close()
  }
  const p = await visit(390, 844)
  for (const route of ['privacy', 'support', 'terms']) {
    await go(p, '/' + route + '/')
    await shot(p, route)
  }
  await p.close()
}
// Check all public pages, including metadata and collapsed answers.
function checkPublicPage(html) {
  assert.doesNotMatch(html, /data-revision|\/api\/|localhost|127\.0\.0\.1|appId=|\.pages\.dev/i)
  for (const match of html.matchAll(/https?:\/\/[^\s/"'<>]+/g)) {
    assert.equal(match[0], 'https://app.8en9nd4j.link')
  }
}
async function verify() {
  const home = readFileSync(join(root, 'index.html'), 'utf8')
  const welcome = readFileSync(join(root, 'welcome/index.html'), 'utf8')
  assert.match(home, /class="landing"/)
  assert.doesNotMatch(home, /vedolStart|\{\{/)
  assert.match(welcome, /vedolStart/)
  assert.doesNotMatch(
    welcome,
    /<a\s|#features|ReactNativeWebView|setTimeout|location\.|aria-busy|role="status"/,
  )
  assert.doesNotMatch(welcome, /\/media\/|PHOTO_URL|INLINE\(/)
  pass('Two separate HTML documents with resolved asset paths')
  for (const route of ['', 'welcome/', 'support/', 'privacy/', 'terms/']) {
    checkPublicPage(readFileSync(join(root, route, 'index.html'), 'utf8'))
  }
  pass('Public page metadata and links')
  apple = await webkit.launch()
  for (const [w, h, engine] of [
    [1440, 900, chrome],
    [375, 812, chrome],
    [390, 844, apple],
    [320, 568, chrome],
    [844, 390, apple],
  ]) {
    const p = await visit(w, h, {}, engine)
    const events = []
    p.on('request', (r) => events.push(new URL(r.url()).pathname))
    await go(p, '/welcome/')
    assert.deepEqual(await p.evaluate(() => Array.from(document.fonts, (f) => f.status).sort()), [
      'loaded',
      'loaded',
    ])
    assert(await p.locator('.brand img').evaluate((img) => img.naturalWidth > 0))
    checkPublicPage(await p.content())
    const button = p.locator('.start')
    const bounds = await button.boundingBox()
    assert(bounds.y + bounds.height <= h + 1, 'Start off-screen ' + w)
    assert(
      await p
        .locator('h1')
        .evaluate((el) => el.clientHeight < parseFloat(getComputedStyle(el).lineHeight) * 2.2),
      'Wrapped title ' + w,
    )
    await shot(p, 'welcome-' + w)
    await p.reload()
    assert(
      events.every((path) => path.startsWith('/welcome/')),
      events.join(','),
    )
    assert.equal(await button.getAttribute('type'), 'button')
    const requestsBeforeTap = events.length
    await button.click()
    assert.equal(p.url(), origin + '/welcome/')
    assert.equal(events.length, requestsBeforeTap)
    assert.equal(await button.innerText(), 'Get started')
    await go(p)
    await p
      .locator('.phone img')
      .first()
      .evaluate((el) => {
        el.loading = 'eager'
        return el.decode().catch(() => {})
      })
    await p.waitForFunction(() => document.querySelector('.phone img').naturalWidth > 0)
    await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
    if (w === 1440 || w === 375) await shot(p, 'site-' + w, true)
    await shot(p, 'hero-' + w)
    if (w === 320) assert((await p.locator('.button').boundingBox()).y < h - 43)
    await p.locator('.intro .button').click()
    await p.waitForURL(origin + '/#features')
    const steps = p.locator('.steps summary')
    const preview = p.locator('.phone img:not([hidden])')
    await steps.nth(1).click()
    assert.match(await preview.getAttribute('src'), /publish/)
    await steps.nth(1).press('ArrowDown')
    assert.match(await preview.getAttribute('src'), /rooms/)
    await p
      .locator('.steps')
      .evaluate((n) => [0, 2, 0, 1, 2].forEach((i) => n.querySelectorAll('summary')[i].click()))
    assert.match(await preview.getAttribute('src'), /rooms/)
    await p.waitForFunction(() => {
      const img = document.querySelector('.phone img:not([hidden])')
      return img.complete && img.naturalWidth > 0 && img.currentSrc.endsWith('rooms.webp')
    })
    if (w === 1440 || w === 375)
      await p
        .locator('.showcase')
        .screenshot({ path: join(output, 'rooms-' + w + '.png'), animations: 'disabled' })
    checkPublicPage(await p.content())
    assert.equal(await p.locator('.answers details').count(), 5)
    assert.match(await p.locator('.answers').textContent(), /Apple in-app purchases/)
    assert.match(await p.locator('.answers').textContent(), /live voice/)
    const question = p.locator('.answers details').first()
    await question.locator('summary').click()
    assert(await question.locator('p').isVisible())
    await question.locator('summary').click()
    assert(!(await question.locator('p').isVisible()))
    await p.locator('.textlink').click()
    await p.waitForURL(origin + '/support/')
    checkPublicPage(await p.content())
    assert.equal(await p.locator('details').count(), 10)
    for (const phrase of ['Sure', 'Balance', 'Recharge', 'Apple purchase history', 'time zone']) {
      const answer = p.locator('details').filter({ hasText: phrase })
      await answer.locator('summary').click()
      assert(await answer.locator('p').isVisible())
      await answer.locator('summary').click()
    }
    const item = p.locator('details').last()
    await item.locator('summary').click()
    assert.match(await item.innerText(), /Delete Account/)
    assert.match(await item.innerText(), /recycle bin/)
    assert.match(await item.innerText(), /guest ID/)
    assert.equal(await p.locator('a.email').getAttribute('href'), 'mailto:' + developerEmail)
    if (w === 390) await shot(p, 'support', true)
    for (const [path, doc] of [
      ['privacy', privacy],
      ['terms', agreement],
    ]) {
      await p.locator('footer nav a').filter({ hasText: doc.title }).click()
      await p.waitForURL(origin + '/' + path + '/')
      await go(p, '/' + path + '/')
      await p.reload()
      checkPublicPage(await p.content())
      assert.equal(await p.locator('article > p').first().innerText(), doc.intro)
      assert.deepEqual(
        await p
          .locator('article h2 + p')
          .evaluateAll((nodes) =>
            nodes.map((node) => [node.previousElementSibling.textContent, node.textContent]),
          ),
        doc.sections,
      )
      assert.equal(await p.locator('article h1').textContent(), doc.title)
      assert.equal(await p.locator('article small').innerText(), edition)
      assert.equal(await p.locator('article h2').last().innerText(), contactTitle)
      assert.equal((await p.locator('.email').textContent()).trim(), developerEmail)
      assert.equal(await p.locator('a.email').getAttribute('href'), 'mailto:' + developerEmail)
      if (w === 390) await shot(p, path, true)
    }
    await p.locator('header .brand').click()
    await p.waitForURL(origin + '/')
    await p.close()
    pass([
      w,
      h,
      engine === chrome ? 'Chrome' : 'WebKit',
      'welcome first paint, reload, CTA, app preview, FAQ, support and legal copy',
    ])
  }
  const keyboard = await visit(375, 812)
  await go(keyboard, '/support/')
  const skip = keyboard.locator('.skip')
  assert((await skip.boundingBox()).y < 0)
  await keyboard.keyboard.press('Tab')
  assert((await skip.boundingBox()).y >= 0)
  await keyboard.keyboard.press('Enter')
  await keyboard.waitForURL(origin + '/support/#main')
  await keyboard.close()
  pass('Skip link stays out of the copy and works with a keyboard')
  const cold = await visit(375, 812)
  const cdp = await cold.context().newCDPSession(cold)
  await cdp.send('Network.enable')
  if (remote)
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 150,
      downloadThroughput: 187500,
      uploadThroughput: 93750,
    })
  const requests = []
  cold.on('request', (r) => requests.push(r.url()))
  await cold.addInitScript(() => {
    new MutationObserver((m, observer) => {
      if (document.querySelector('.start')) {
        observer.disconnect()
        requestAnimationFrame(() => {
          window.readyAt = performance.now()
        })
      }
    }).observe(document, { childList: true, subtree: true })
  })
  await go(cold, '/welcome/')
  await cold.waitForFunction(() => window.readyAt > 0)
  await cold.waitForTimeout(300)
  const perf = () =>
    cold.evaluate(() => {
      const all = [
        ...performance.getEntriesByType('navigation'),
        ...performance.getEntriesByType('resource'),
      ].filter((r) => r.name.startsWith(location.origin))
      return {
        requests: all.length,
        bytes: all.reduce((n, r) => n + r.transferSize, 0),
        firstContentMs: Math.round(
          performance.getEntriesByName('first-contentful-paint')[0]?.startTime || 0,
        ),
        buttonFrameMs: Math.round(window.readyAt),
        cached: all.filter((a) => a.transferSize === 0 && a.decodedBodySize > 0).length,
      }
    })
  report.welcome = {
    network: remote ? '150ms latency, 1.5 Mbps down' : 'intercepted ZIP',
    cold: await perf(),
  }
  assert.equal(requests.length, 2, JSON.stringify(requests))
  assert.equal(requests[0], origin + '/welcome/')
  assert.match(requests[1].slice(origin.length), /^\/welcome\/leap-[0-9a-f]{10}\.webp$/)
  assert.equal(report.welcome.cold.requests, 2)
  assert(report.welcome.cold.bytes <= 64 * 1024, 'Welcome transfer exceeds 64 KiB')
  await go(cold, '/welcome/')
  await cold.waitForTimeout(300)
  report.welcome.repeat = await perf()
  report.welcome.externalRequests = requests.filter(
    (name) => !name.startsWith(origin + '/welcome/'),
  ).length
  assert.equal(report.welcome.externalRequests, 0)
  await cold.close()
  pass('Welcome requests only its document and cacheable photo within 64 KiB')

  // Hold the large photo until the visitor has already used the start button.
  const slow = await visit(375, 812)
  const photo = Promise.withResolvers()
  await slow.addInitScript(() => {
    window.calls = []
    window.vedolStart = { postMessage: (m) => window.calls.push(m) }
  })
  await slow.route('**/welcome/*.webp', async (r) => {
    await photo.promise
    await r.fallback()
  })
  const start = slow.locator('.start')
  let before
  try {
    await slow.goto(origin + '/welcome/', { waitUntil: 'domcontentloaded' })
    await slow.evaluate(() => document.fonts.ready)
    assert.equal(await slow.evaluate(() => document.readyState), 'interactive')
    before = await start.boundingBox()
    assert(before && before.y + before.height <= 812)
    await shot(slow, 'welcome-placeholder-375')
    await start.tap()
    await start.tap()
    assert.deepEqual(await slow.evaluate(() => window.calls), ['start'])
  } finally {
    photo.resolve()
  }
  await slow.waitForLoadState('load')
  await start.tap()
  assert.deepEqual(await slow.evaluate(() => window.calls), ['start'])
  assert.deepEqual(await start.boundingBox(), before)
  await slow.close()
  pass('Start works before photo arrival without layout shift or duplicate handoff')
  for (const engine of [chrome, apple]) {
    const p = await visit(375, 812, {}, engine)
    await p.addInitScript(() => {
      window.calls = []
      window.webkit = {
        messageHandlers: {
          vedolStart: {
            postMessage: (...args) => window.calls.push(args),
          },
        },
      }
      window.ReactNativeWebView = { postMessage: () => window.calls.push(['unexpected']) }
    })
    const urls = []
    p.on('request', (r) => urls.push(r.url()))
    await p.route('**/welcome/*.webp', (r) => r.abort())
    await go(p, '/welcome/')
    assert.deepEqual(await p.evaluate(() => window.calls), [])
    const beforeClick = urls.length
    const button = p.locator('.start')
    const label = await button.innerText()
    await button.tap()
    await button.tap()
    await button.press('Enter')
    assert.deepEqual(await p.evaluate(() => window.calls), [['start']])
    assert.equal(p.url(), origin + '/welcome/')
    assert.equal(urls.length, beforeClick)
    assert.equal(await button.innerText(), label)
    await p.close()
    pass(
      'Only one vedolStart message, no navigation or extra requests in ' +
        engine.browserType().name(),
    )
  }
  const jsOff = await visit(375, 812, { javaScriptEnabled: false })
  await go(jsOff)
  await jsOff.locator('.intro .button').click()
  await jsOff.locator('.steps summary').nth(1).click()
  assert(await jsOff.locator('.steps details').nth(1).locator('p').isVisible())
  await go(jsOff, '/welcome/')
  await jsOff.locator('.start').click()
  assert.equal(jsOff.url(), origin + '/welcome/')
  await jsOff.close()
  const quiet = await visit(375, 812, { reducedMotion: 'reduce' })
  for (const path of ['/', '/welcome/']) {
    await go(quiet, path)
    assert.equal(await quiet.evaluate(() => document.getAnimations().length), 0)
  }
  await quiet.close()
  pass('No welcome navigation without scripts, reduced motion')
  const motion = await visit(1440, 900)
  await motion.addInitScript(() => {
    window.motion = []
    document.addEventListener('animationstart', (e) => window.motion.push(e.animationName))
  })
  await go(motion)
  await motion.locator('.intro .button').click()
  await motion.locator('.steps summary').nth(1).click()
  await motion.waitForFunction(() =>
    ['enter', 'rise', 'reveal', 'screen'].every((x) => window.motion.includes(x)),
  )
  await motion.close()
  pass('Hero entry, scroll reveal and preview transitions')
  if (remote) {
    const p = await visit(375, 812)
    for (const path of [
      '/users',
      '/users/',
      '/agreement',
      '/terms.html',
      '/privacy.html',
      '/privacy',
      '/welcome',
      '/support',
    ]) {
      const r = await p.goto(origin + path)
      assert.equal(r.status(), 200)
      const active = new URL(p.url()).pathname
      const terms = path.startsWith('/users') || path === '/agreement' || path === '/terms.html'
      assert.equal(active, terms ? '/terms/' : path.replace('.html', '') + '/')
      checkPublicPage(await p.content())
      if (terms || active === '/privacy/') {
        const doc = terms ? agreement : privacy
        assert.equal(await p.locator('article > p').first().innerText(), doc.intro)
      }
    }
    await p.close()
    pass('Existing URLs and clean URLs')
  }
}
try {
  if (process.env.GALLERY === '1') await gallery()
  else await verify()
  assert.deepEqual(report.errors, [])
  console.log('Passed', report.checks.length, 'groups', report.welcome || 'gallery')
} finally {
  writeFileSync(join(output, 'checks.json'), JSON.stringify(report, null, 2) + '\n')
  await chrome.close()
  if (apple) await apple.close()
  rmSync(root, { recursive: true, force: true })
}
