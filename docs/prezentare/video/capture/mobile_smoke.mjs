// Self-check for mobile_helpers.mjs against the served resident app (see that file's header).
// Run from this folder: node mobile_smoke.mjs   (exit 0 = helpers work)
// Read-only on the hub: blockWrites() aborts every write except the sign-in token request.
// Writes ../project/public/captures/mobile/smoke_first_screen.png, smoke_home.png and,
// while an incident is active, smoke_alarm.png.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import { openApp, blockWrites, signIn, fillByLabel, tapByLabel, waitForLabel, enableSemantics, labels, LABELS, APP_URL, API_ORIGIN, PHONE } from './mobile_helpers.mjs';

const OUT = new URL('../project/public/captures/mobile/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const redact = (url) => url.replace(/token=[^&]+/, 'token=<redacted>');
const browser = await chromium.launch();

// Semantics must not change the pixels: the same screen with semantics off, then on.
{
  const context = await browser.newContext({ ...PHONE, locale: 'ro-RO', serviceWorkers: 'block' });
  const page = await context.newPage();
  await page.goto(APP_URL);
  await page.waitForTimeout(6000);
  const off = await page.screenshot();
  await enableSemantics(page);
  await page.waitForTimeout(1000);
  assert.ok(off.equals(await page.screenshot()), 'semantics changed the pixels');
  await context.close();
}

const { context, page } = await openApp(browser);
const blocked = await blockWrites(context);
const signInBodies = [];
page.on('request', (r) => {
  if (r.method() === 'POST' && r.url() === `${API_ORIGIN}/api/v1/auth/token`) signInBodies.push(r.postDataJSON());
});
page.on('websocket', (ws) => console.log('websocket', redact(ws.url())));
await page.screenshot({ path: `${OUT}smoke_first_screen.png` });
const first = await labels(page);
console.log('first screen:', first.map((l) => `${l.role}:${l.name}`).join(' | '));

if (first.some((l) => LABELS.signIn.includes(l.name))) {
  // Replace the prefilled "ana" with junk and back: the hub must receive exactly "ana", once.
  await fillByLabel(page, LABELS.username, 'zzz');
  await fillByLabel(page, LABELS.username, 'ana');
  await signIn(page, 'ana');
  assert.deepEqual(signInBodies, [{ username: 'ana' }], 'one sign-in request per tap, with the typed name');
  await page.waitForTimeout(3000); // sensor summary and live data
  if ((await labels(page)).some((l) => LABELS.minimizeAlarm.includes(l.name))) {
    await page.screenshot({ path: `${OUT}smoke_alarm.png` });
    console.log('alarm:', (await labels(page)).map((l) => l.name).join(' | '));
    await tapByLabel(page, LABELS.minimizeAlarm); // only pops the alarm route
  }
  assert.equal((await waitForLabel(page, LABELS.homeTab)).role, 'tab');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${OUT}smoke_home.png` });
  console.log('home:', (await labels(page)).map((l) => l.name).join(' | '));
  await tapByLabel(page, LABELS.householdTab);
  await waitForLabel(page, ['Invită pe cineva cu cont', 'Invite someone with an account']); // waited for, never tapped
  await tapByLabel(page, LABELS.homeTab);
}
console.log('blocked writes:', blocked);
assert.ok(blocked.every((b) => b === `PATCH ${API_ORIGIN}/api/v1/me`), 'only the language sync tried to write');
await browser.close();
console.log('OK');
