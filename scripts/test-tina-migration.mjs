import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { checkPublicPages } from './test-public-pages.mjs';

// All content changes happen in a disposable checkout, never in Tina Cloud.
const { chromium } = await import(pathToFileURL(`${process.env.RUNNER_TEMP}/tina-browser/node_modules/playwright/index.mjs`).href);
const contentPath = 'src/content/home/home.json';
const originalBytes = fs.readFileSync(contentPath);
const original = JSON.parse(originalBytes);
const chinesePath = 'src/content/home/zh.json';
const chineseBytes = fs.readFileSync(chinesePath);
const results = [], errors = [];
let child, page, phase = 'starting', uploadedAsset;
const browser = await chromium.launch({ headless: true, channel: process.env.PLAYWRIGHT_CHANNEL });
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
function begin(name) { phase = name; console.log(`ACCEPTANCE: ${name}`); }
async function waitUntil(check, message, attempts = 60) {
  for (let i = 0; i < attempts; i++) { if (await check()) return; await wait(500); }
  throw new Error(message);
}
async function saveRoundTrip(editor, file, bytes) {
  const title = editor.locator('input[name="seoTitle"]');
  const original = JSON.parse(bytes);
  const marker = original.seoTitle + ' [CI round-trip]';
  const read = () => JSON.parse(fs.readFileSync(file));
  async function save(value) {
    await title.fill(value);
    await title.blur();
    await editor.getByRole('button', { name: 'Save', exact: true }).click();
    await waitUntil(() => read().seoTitle === value, 'Save did not reach ' + file);
  }
  await title.waitFor({ state: 'visible' });
  assert.equal(await title.inputValue(), original.seoTitle);
  await save(marker);
  await editor.reload({ waitUntil: 'domcontentloaded' });
  await title.waitFor({ state: 'visible' });
  assert.equal(await title.inputValue(), marker);
  await save(original.seoTitle);
  assert.deepEqual(read(), original, 'A title edit changed other content in ' + file);
  results.push({ test: 'edit, save, reload and restore ' + file, status: 'passed' });
}
async function start(args, log, env = {}) {
  const fd = fs.openSync(log, 'w');
  child = spawn('npm', args, { detached: true, env: { ...process.env, ...env }, stdio: ['ignore', fd, fd] });
  fs.closeSync(fd);
  await waitUntil(async () => {
    if (child.exitCode !== null || child.signalCode) throw new Error(`Server exited early. See ${log}`);
    try { return (await fetch('http://localhost:4321/', { signal: AbortSignal.timeout(3000) })).ok; }
    catch { return false; }
  }, 'Server unavailable', 180);
}
async function stop() {
  if (child) { try { process.kill(-child.pid, 'SIGTERM'); } catch {} child = undefined; await wait(1500); }
}
try {
  begin('built site');
  await start(['run', 'preview'], 'evidence/preview.log', { HOST: '0.0.0.0', PORT: '4321' });
  for (const width of [1440, 390]) {
    const publicPage = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    publicPage.setDefaultTimeout(20000);
    publicPage.setDefaultNavigationTimeout(30000);
    publicPage.on('pageerror', error => errors.push(error.message));
    const response = await publicPage.goto('http://localhost:4321/', { waitUntil: 'networkidle' });
    assert.ok(response.ok());
    assert.equal(await publicPage.locator('link[rel="canonical"]').getAttribute('href'), 'https://jasperjlou.me/');
    assert.ok(await publicPage.locator('h1').count());
    assert.ok(await publicPage.locator('a[href*="projects/holistic-assistant"]').count());
    const height = await publicPage.locator('body').evaluate(element => element.scrollHeight);
    for (let y = 0; y < height; y += 650) { await publicPage.evaluate(y => scrollTo(0, y), y); await wait(150); }
    await publicPage.evaluate(() => scrollTo(0, 0));
    await wait(500);
    await publicPage.screenshot({ path: `evidence/home-${width}.png`, fullPage: true });
    results.push({ test: `built homepage, full scroll and canonical at ${width}px`, status: 'passed' });
    const changeLanguage = publicPage.locator('.site-header a.language');
    await changeLanguage.click();
    await publicPage.waitForURL('http://localhost:4321/zh/');
    assert.equal(await publicPage.locator('html').getAttribute('lang'), 'zh-CN');
    await publicPage.screenshot({ path: `evidence/home-zh-${width}.png`, fullPage: true });
    const topic = publicPage.locator('.home-work dt a').first();
    const section = new URL(await topic.getAttribute('href'), publicPage.url()).hash;
    await topic.click();
    await publicPage.waitForURL('http://localhost:4321/zh/research/' + section);
    await changeLanguage.click();
    await publicPage.waitForURL('http://localhost:4321/research/' + section);
    assert.equal(await publicPage.locator('h2:target').getAttribute('id'), section.slice(1));
    results.push({ test: `language switch and research section at ${width}px`, status: 'passed' });
    const note = '/2025/12/24/holistic-assistant-case-study/';
    await publicPage.goto('http://localhost:4321' + note);
    const headings = publicPage.locator('.prose h2');
    const middle = Math.floor((await headings.count()) / 2);
    await headings.nth(middle).evaluate(node => node.scrollIntoView());
    await changeLanguage.click();
    assert.equal(new URL(publicPage.url()).pathname, '/en' + note);
    assert.equal(await publicPage.locator('h2:target').getAttribute('id'), await headings.nth(middle).getAttribute('id'));
    await changeLanguage.click();
    assert.equal(new URL(publicPage.url()).pathname, note);
    assert.equal(await publicPage.locator('h2:target').getAttribute('id'), await headings.nth(middle).getAttribute('id'));
    results.push({ test: `switch language mid-article and return at ${width}px`, status: 'passed' });
    await publicPage.close();
  }
  begin('public pages without JavaScript');
  const coverage = await checkPublicPages(browser, 'http://localhost:4321');
  results.push({ test: 'narrow screen, metadata and internal links', status: 'passed', ...coverage });
  await stop();
  begin('editor entry');
  await start(['run', 'dev'], 'evidence/dev.log');
  page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  page.setDefaultTimeout(20000);
  page.setDefaultNavigationTimeout(30000);
  page.on('dialog', dialog => dialog.accept());
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('http://localhost:4321/admin/index.html', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Enter Edit Mode', exact: true }).click();
  const title = page.locator('input[name="seoTitle"]');
  await title.waitFor({ state: 'visible' });
  assert.equal(await title.inputValue(), original.seoTitle);
  results.push({ test: 'local edit-mode entry and populated home form', status: 'passed' });

  begin('save round-trip');
  await saveRoundTrip(page, contentPath, originalBytes);
  assert.deepEqual(fs.readFileSync(chinesePath), chineseBytes);
  await page.screenshot({ path: 'evidence/editor-saved.png', fullPage: true });

  begin('live preview');
  await page.getByRole('button', { name: '首页开场', exact: true }).click();
  const heading = page.locator('input[name$=".titleFirst"]').first();
  await heading.waitFor({ state: 'visible' });
  const oldHeading = await heading.inputValue();
  await heading.fill('CI live preview check');
  await page.frameLocator('iframe').first().locator('h1').filter({ hasText: 'CI live preview check' }).waitFor({ state: 'visible', timeout: 30000 });
  results.push({ test: 'unsaved hero edit appears in the live preview iframe', status: 'passed' });
  await page.screenshot({ path: 'evidence/live-preview.png', fullPage: true });
  await heading.fill(oldHeading);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.locator('input[name="seoTitle"]').waitFor({ state: 'visible' });

  begin('Chinese home form');
  const chinesePage = await browser.newPage();
  chinesePage.on('pageerror', error => errors.push(error.message));
  await chinesePage.goto('http://localhost:4321/admin/index.html#/collections/edit/home/~/zh', { waitUntil: 'domcontentloaded' });
  const enter = chinesePage.getByRole('button', { name: 'Enter Edit Mode', exact: true });
  await enter.or(chinesePage.locator('input[name="seoTitle"]')).first().waitFor({ state: 'visible' });
  if (await enter.isVisible()) await enter.click();
  await saveRoundTrip(chinesePage, chinesePath, chineseBytes);
  assert.deepEqual(JSON.parse(fs.readFileSync(contentPath)), original);
  await chinesePage.close();

  begin('media library');
  // These accessible names were read from the live editor DOM. Avoid positional
  // selectors: a disabled form control can precede the visible navigation icon.
  await page.getByLabel('Open navigation menu', { exact: true }).click();
  await page.getByText('Media Manager', { exact: true }).click();
  await wait(2000);
  const mediaText = await page.locator('body').innerText();
  fs.writeFileSync('evidence/media.txt', mediaText);
  await page.screenshot({ path: 'evidence/media.png', fullPage: true });
  assert.ok(/media|媒体/i.test(mediaText) && /upload|files|folder|assets|上传/i.test(mediaText), 'Media library did not render');
  const name = 'tina-ci-' + (process.env.GITHUB_RUN_ID ?? process.pid) + '.png';
  const target = 'static/assets/' + name;
  assert.ok(!fs.existsSync(target), 'Local test asset already exists');
  uploadedAsset = target;
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aFyoAAAAASUVORK5CYII=', 'base64');
  await page.locator('input[type=file]').setInputFiles({ name, mimeType: 'image/png', buffer: png });
  await waitUntil(() => fs.existsSync(target), 'Uploaded asset did not reach the isolated filesystem');
  assert.deepEqual(fs.readFileSync(target), png, 'Uploaded asset bytes differ');
  results.push({ test: 'local media listing and upload to the isolated filesystem', status: 'passed' });
  assert.deepEqual(errors, [], 'Unexpected page errors');
} catch (error) {
  if (page) {
    fs.writeFileSync('evidence/failure-dom.json', JSON.stringify({ phase, url: page.url(), text: await page.locator('body').innerText(), fields: await page.locator('input,textarea').evaluateAll(nodes => nodes.map(node => ({ name: node.name, type: node.type, value: node.value }))), errors }, null, 2));
    await page.screenshot({ path: 'evidence/failure.png', fullPage: true });
  }
  throw error;
} finally {
  await browser.close();
  await stop();
  if (uploadedAsset) fs.rmSync(uploadedAsset, { force: true });
  fs.writeFileSync(contentPath, originalBytes);
  fs.writeFileSync(chinesePath, chineseBytes);
  fs.writeFileSync('evidence/browser-results.json', JSON.stringify({ results, errors, cloudAuthenticationTested: false, productionWrites: false }, null, 2));
}
