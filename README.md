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

- `/` contains the introduction and the illustrated product tour.
- `/support/` contains the support email and help topics.
- `/privacy/` and `/terms/` use the app copy in `src/documents.mjs`. Check this file against the app's current English text and contact before each release. Legacy `/users` redirects to the agreement.
- `/welcome/` is a self-contained welcome screen. The initial document includes the button, styles and bridge script. Content-hashed files live under this path. No site-wide script, preload, service worker or API request is required.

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
