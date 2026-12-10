// Drive the Canary resident app (the Flutter web build in ./mobile_web) from Playwright.
//
// Flutter web paints everything into a canvas, so there is nothing to select until its
// accessibility (semantics) tree is on. openApp() turns it on by clicking Flutter's hidden
// <flt-semantics-placeholder> ("Enable accessibility"). From then on every widget has an
// invisible DOM twin under <flt-semantics-host>: buttons and cards are role=button named by
// their text, text fields are <input aria-label="...">, bottom-nav tabs are role=tab, the
// "ana" chip is role=checkbox. The helpers find a twin by its visible text and tap the centre
// of its box with page.touchscreen (a real touch, so Flutter draws its ripple). Semantics
// only adds the invisible DOM layer; the painted pixels stay the same.
//
// This file imports nothing: pass in a browser from your own script, for example
//   import { chromium } from 'playwright';   // installed in this folder (package.json, 1.65.2)
//   import { openApp, signIn, tapByLabel, labels, LABELS } from './mobile_helpers.mjs';
//   const browser = await chromium.launch();
//   const { context, page } = await openApp(browser);   // 393x852 @3x, touch, ro-RO
//   await signIn(page, 'ana');
//   await tapByLabel(page, LABELS.householdTab);          // [RO, EN] names, role tab
//   await tapByLabel(page, 'Camerele mele');              // any visible text (exact, else substring)
//   console.log(await labels(page));                      // what can be tapped on this screen
// Self-check: node mobile_smoke.mjs (read-only on the hub; exit 0 = these helpers work).
//
// Serve the build first (from this folder):
//   python3 -m http.server 8090 --bind 127.0.0.1 --directory mobile_web
// The build has CANARY_API=http://localhost:8000 baked in; it falls back to the "find hub"
// screen when the hub does not answer there.
//
// Labels are the app's text in its current language: Romanian when the browser locale is
// ro-* (the default here), English otherwise (strings: RPISoftware/mobile/lib/l10n/app_*.arb).
// They are semantics names, which can differ from the painted text: the RO/EN toggle is
// named "Română"/"English", a room card "Bucătărie, Totul e în regulă, aproximativ 24 grade"
// where the screen shows "≈ 24 °C". Discover the names with labels(page).
//
// Hub side effects: signing in sends PATCH /api/v1/me {"language": <app language>}. ana's
// hub language is "ro", so a ro-RO browser writes the same value; an en-US browser would
// switch her notifications to English. During an incident the app opens a full-screen alarm
// whose buttons write to the hub: where-are-you ("Acasă" / "Home", "Afară", ...) and
// check-ins ("Am ieșit, sunt în siguranță", ...). "Acasă" is also the Home tab's name, so
// tap tabs with LABELS.homeTab (role tab), never the bare word. "Minimizează" only closes
// the alarm on the phone. On the Familia tab, "Părăsește apartamentul" removes ana from
// Ap. 12. Call blockWrites(context) to make a session read-only (only GETs and the sign-in
// token request reach the hub).
//
// Not handled: scrolling (use page.mouse.wheel(0, dy); a mouse drag does not scroll Flutter
// lists), and repeated names (e.g. several "Arată senzorii"): use a longer, unique part of
// the name, or labels() and tapAt().

export const APP_URL = 'http://127.0.0.1:8090/';
export const API_ORIGIN = 'http://localhost:8000';

/** iPhone 15/16-sized phone: CSS 393x852 at 3x, touch input. */
export const PHONE = { viewport: { width: 393, height: 852 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };

/** [RO, EN] labels; { name, role } where the name alone is not unique. */
export const LABELS = {
  signIn: ['Conectează-mi apartamentul', 'Link my unit'],
  username: ['Utilizator', 'Username'],
  findHubRetry: ['Caută din nou', 'Search again'],
  minimizeAlarm: ['Minimizează', 'Minimize'],
  homeTab: { name: ['Acasă', 'Home'], role: 'tab' },
  householdTab: { name: ['Familia', 'Household'], role: 'tab' },
  settingsTab: { name: ['Setări', 'Settings'], role: 'tab' },
};

const TAPPABLE = ['button', 'tab', 'link', 'checkbox', 'radio', 'switch', 'menuitem', 'slider']
  .map((role) => `flt-semantics[role="${role}"]`)
  .concat('flt-semantics[flt-tappable]', 'flt-semantics input', 'flt-semantics textarea')
  .join(',');

/**
 * Opens the app in a new phone-sized context and resolves once a screen with something to
 * tap is up (sign-in, "hub not found", or the signed-in app). Options go to
 * browser.newContext (e.g. colorScheme: 'dark', locale: 'en-US', recordVideo, storageState),
 * plus `url`. A load where one of the app's own files failed (seen once: a fallback font)
 * is thrown away and opened again, so a take never renders with a missing asset.
 */
export async function openApp(browser, { url = APP_URL, timeout = 30_000, ...contextOptions } = {}) {
  const origin = new URL(url).origin;
  for (let attempt = 1; ; attempt++) {
    const context = await browser.newContext({ ...PHONE, locale: 'ro-RO', serviceWorkers: 'block', ...contextOptions });
    const page = await context.newPage();
    const failed = [];
    page.on('requestfailed', (request) => {
      if (request.url().startsWith(origin)) failed.push(request.url());
    });
    await page.goto(url);
    await enableSemantics(page, timeout);
    await waitFor(page, (items) => items.length > 0, timeout, 'a screen with something to tap');
    if (!failed.length) return { context, page };
    await context.close();
    if (attempt === 3) throw new Error(`app files failed to load 3 times, last: ${failed.join(', ')}`);
  }
}

/** Turns on Flutter's semantics tree. The placeholder ignores clicks until the engine is up, so retry. */
export async function enableSemantics(page, timeout = 30_000) {
  const deadline = Date.now() + timeout;
  while (!(await page.locator('flt-semantics').count())) {
    if (Date.now() > deadline) throw new Error('Flutter semantics did not turn on');
    await page.locator('flt-semantics-placeholder').dispatchEvent('click', {}, { timeout: 1_000 }).catch(() => {});
    await page.waitForTimeout(250);
  }
}

/** Every tappable on screen: { name, role, x, y } with x, y the centre in CSS pixels. */
export async function labels(page) {
  return (await scan(page)).map(({ names, role, x, y }) => ({ name: names[0], role, x: Math.round(x), y: Math.round(y) }));
}

/**
 * Waits until exactly one tappable matches `label` and has stopped moving, then returns
 * { name, role, x, y }. `label` is a string, a list of alternatives (e.g. [RO, EN]), or
 * { name, role } to match only that role (role as in labels(): button, tab, input, ...).
 * An exact name wins over a substring. Several matches keep it waiting (a screen
 * transition briefly shows two screens) and are named in the timeout error.
 */
export async function waitForLabel(page, label, { timeout = 30_000 } = {}) {
  let last = null;
  let hits = [];
  const hit = await waitFor(page, (items) => {
    hits = matches(items, label);
    const found = hits.length === 1 ? hits[0] : null;
    const settled = found && last && found.x === last.x && found.y === last.y;
    last = found;
    return settled ? found : null;
  }, timeout, () => `${JSON.stringify(label)}${hits.length > 1 ? ` (${hits.length} matches: ${hits.map((h) => h.names[0]).join(' | ')})` : ''}`);
  return { name: hit.names[0], role: hit.role, x: hit.x, y: hit.y };
}

/** Taps the tappable named `label` (see waitForLabel). */
export async function tapByLabel(page, label, options) {
  const hit = await waitForLabel(page, label, options);
  await page.touchscreen.tap(hit.x, hit.y);
  return hit;
}

/** Coordinate fallback: a touch at (x, y) in CSS pixels of the 393x852 viewport. */
export const tapAt = (page, x, y) => page.touchscreen.tap(x, y);

/** Replaces the text of the field labelled `label`. `delay` (ms per key) makes typing visible on video. */
export async function fillByLabel(page, label, text, { delay = 0, timeout } = {}) {
  await tapByLabel(page, label, { timeout });
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.type(text, { delay });
}

/**
 * Signs in on the sign-in screen and resolves once the next screen is up (residents: the
 * Home tab, or the full-screen alarm while an incident is active). The username field
 * starts as "ana" (onboarding_screen.dart), so "ana" is not typed.
 */
export async function signIn(page, username = 'ana', { delay = 0, timeout = 30_000 } = {}) {
  const button = await waitForLabel(page, LABELS.signIn, { timeout });
  if (username !== 'ana') await fillByLabel(page, LABELS.username, username, { delay, timeout });
  await page.touchscreen.tap(button.x, button.y);
  // While signing in the button shows a spinner (no name), so wait for the field to go too.
  await waitFor(page, (items) => items.length > 0 && !matches(items, LABELS.username).length && !matches(items, LABELS.signIn).length,
    timeout, `the screen after signing in as "${username}"`);
}

/**
 * Makes the session read-only: requests to the hub other than GET/HEAD/OPTIONS and the
 * sign-in token are aborted (the app shows its usual offline/error state for them).
 * Returns the list of blocked "METHOD url" strings. WebSocket traffic is not affected.
 */
export async function blockWrites(context, apiOrigin = API_ORIGIN) {
  const blocked = [];
  await context.route(`${apiOrigin}/**`, (route) => {
    const request = route.request();
    const method = request.method();
    if (['GET', 'HEAD', 'OPTIONS'].includes(method) || (method === 'POST' && new URL(request.url()).pathname === '/api/v1/auth/token')) {
      return route.continue();
    }
    blocked.push(`${method} ${request.url()}`);
    return route.abort('blockedbyclient');
  });
  return blocked;
}

// --- internals ---

async function scan(page) {
  return page.evaluate((selector) => [...document.querySelectorAll(selector)].flatMap((el) => {
    const box = el.getBoundingClientRect();
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    if (!box.width || !box.height || x < 0 || y < 0 || x > innerWidth || y > innerHeight) return [];
    // Name: aria-label, else the text. Flutter repeats some labels on two lines ("Română\nRomână"),
    // so each line also counts as a name.
    const text = (el.getAttribute('aria-label') || el.textContent || '').trim();
    const names = [...new Set([text.replace(/\s+/g, ' '), ...text.split('\n').map((line) => line.trim())])].filter(Boolean);
    return [{ names, role: el.getAttribute('role') || el.tagName.toLowerCase(), x, y }];
  }), TAPPABLE);
}

/** Tappables named exactly `label` (or one of its alternatives), else those containing it. */
function matches(items, label) {
  const { name, role } = typeof label === 'object' && !Array.isArray(label) ? label : { name: label };
  const wanted = [name].flat();
  const matching = (test) => items.filter((item) => (!role || item.role === role) && item.names.some((n) => wanted.some((w) => test(n, w))));
  const exact = matching((name, w) => name === w);
  return exact.length ? exact : matching((name, w) => name.includes(w));
}

/** Polls the tappables until `check(items)` returns something truthy, and returns it. */
async function waitFor(page, check, timeout, what) {
  const deadline = Date.now() + timeout;
  for (;;) {
    const items = await scan(page);
    const result = check(items);
    if (result) return result;
    if (Date.now() > deadline) {
      const target = typeof what === 'function' ? what() : what;
      throw new Error(`timed out waiting for ${target}; on screen: ${items.map((i) => i.names[0]).join(' | ') || '(nothing tappable)'}`);
    }
    await page.waitForTimeout(100);
  }
}
