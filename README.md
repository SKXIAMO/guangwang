# Vedol

This branch builds the public website for https://app.8en9nd4j.link/. It contains no mobile application bundle, account client, analytics or private service configuration.

## Build

Use Node.js 22.14 or newer. The production build uses Node's standard library. From the root of this project run

```sh
node build.mjs
node build.mjs --zip
```

The optional archive command uses the system zip utility. The publish directory is `build/site/`. The upload artifact is `delivery/vedol-site.zip`, with both HTML entry points at their final paths. Netlify builds the Vedol branch with `netlify.toml`.

## Routes

- `src/index.html` builds to `index.html` at `/` for the introduction and illustrated tour.
- `/support/` contains the support email and help topics.
- `/privacy/` and `/terms/` use public notices in `src/documents.mjs`. Review the account, sharing, microphone, retention and contact details against current app behavior before release. Keep the copy in plain English and keep deployment details out of the published pages. Legacy `/users` redirects to the agreement.
- `src/welcome.html` builds to `welcome/index.html` at `/welcome/` on the same domain. Use the trailing slash in the host to avoid a redirect. This document works independently of the tour and does not load its scripts, styles, fonts, images or data.

## Welcome screen

The initial HTML contains the styles, start handler, logo, favicon, two font subsets and a 24 × 36 preview of the original studio photo. The only separate request is the high-priority 800 × 1200 WebP in the same directory. The button works before the photo arrives and keeps its position if the image fails. The public HTML contains no personal data. Browsers can reuse it for five minutes before revalidation. The photo filename includes a content hash and can be cached for one year.

The small files in `assets/welcome/` are prepared in advance. If the title or brand changes, update the WOFF2 subsets with FontTools using the visible uppercase title and exact brand spelling. Keep the font licenses with the page. Use the same source photograph and aspect ratio for both WebP files. The regular build needs no asset conversion tools.

The start button sends the string `start` to the host's jevuStart channel, including its WKWebView form. If only ReactNativeWebView is available it sends `enter`. An ordinary browser follows the link to the feature tour. Repeated taps are suppressed while the host responds. The page accepts no destination supplied by a query parameter.

## Checks

The tests use Playwright, Chrome, Playwright WebKit and unzip. Install Playwright in the test environment. They extract the archive and intercept requests in the browser without running a server. Pass a verified production origin without a trailing slash to run the same checks online.

```sh
npm install --no-save --package-lock=false playwright
npx playwright install webkit
node build.mjs --zip
REPORT=reports/local node tests/site.mjs
REPORT=reports/live SITE_URL=https://app.8en9nd4j.link node tests/site.mjs
```

Tests cover desktop and phone layouts, keyboard and touch navigation, policy text, repeated visits, isolated resources, no-script fallback and simulated host messages. A real iOS host must register the agreed channel and perform its own end-to-end test. The website never handles sign-in or payments.
