import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// Use the same local preview and browser as the editor round trip.
// Every public article and route must work before any JavaScript loads.
export async function checkPublicPages(browser, base) {
  const root = 'dist/client';
  const routes = fs.readdirSync(root, { recursive: true })
    .map(name => name.split(path.sep).join('/'))
    .filter(name => !name.startsWith('admin/') && /(^|\/)index\.html$/.test(name))
    .map(name => '/' + name.slice(0, -'index.html'.length));
  assert.ok(routes.includes('/') && routes.includes('/notes/'));
  const game = '/projects/shutterbound/';
  assert.ok(routes.includes(game));
  const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 320, height: 680 } });
  const errors = [];
  page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
  page.on('requestfailed', r => errors.push(r.url()));
  page.on('request', r => { if (new URL(r.url()).origin !== base) errors.push(r.url()); });
  const links = [];
  const ids = new Map();
  try {
    for (const route of routes) {
      const response = await page.goto(base + route);
      assert.ok(response.ok(), route);
      const data = await page.evaluate(() => {
        const one = selector => document.querySelector(selector);
        const all = selector => [...document.querySelectorAll(selector)];
        return {
          titleCount: all('h1').length,
          title: one('h1')?.innerText.trim(),
          canonical: one('link[rel="canonical"]')?.href,
          schema: JSON.parse(one('script[type="application/ld+json"]').textContent),
          overflow: document.documentElement.scrollWidth - innerWidth,
          nav: all('.site-header nav a').every(link => link.getClientRects().length > 0),
          active: all('.site-header [aria-current]').length,
          ids: all('[id]').map(node => node.id),
          links: all('a[href]').map(node => node.href),
          date: one('article header time')?.dateTime,
          visible: getComputedStyle(one('main')).visibility === 'visible' && one('h1').getClientRects().length > 0,
        };
      });
      assert.ok(data.title && data.visible && data.nav, route);
      assert.equal(data.titleCount, 1, route);
      assert.equal(data.active, 1, route);
      assert.equal(data.overflow, 0, route);
      assert.equal(data.canonical, 'https://jasperjlou.me' + encodeURI(route), route);
      assert.equal(data.schema.url, data.canonical);
      if (['/', '/about/', '/projects/'].includes(route)) {
        const section = route === '/projects/' ? '#games' : 'main';
        assert.equal(await page.locator(`${section} a[href="${game}"]`).count(), 1, route);
      }
      if (route === game) {
        const shots = page.locator('.project-shots img');
        const count = await shots.count();
        assert.ok(count > 0, 'Missing gameplay screenshots');
        assert.equal(await page.locator('.project-copy + .project-shots img').count(), Math.min(2, count));
        assert.equal(await page.locator('section .project-shots img').count(), Math.max(0, count - 2));
        assert.equal(await page.locator('.project-shots figcaption').count(), count);
        assert.equal(await page.locator('.project dl:empty').count(), 0);
        for (const shot of await shots.all()) {
          const src = await shot.getAttribute('src');
          assert.equal(new URL(src, base).origin, base, 'Screenshot must be hosted by the blog');
          assert.ok((await shot.getAttribute('alt'))?.trim(), src);
          assert.equal(await shot.locator('..').getAttribute('href'), src);
          await shot.scrollIntoViewIfNeeded();
          await shot.evaluate(image => image.decode());
        }
        const source = fs.readFileSync('src/content/projects/shutterbound.md', 'utf8');
        if (/^repositoryVisibility:\s*private\s*$/m.test(source)) {
          assert.doesNotMatch(source, /^githubUrl:\s*\S/m);
          assert.equal(await page.locator('main a[href*="github.com"]').count(), 0);
        }
      }
      if (/^\/\d{4}\//.test(route)) {
        assert.equal(data.schema['@type'], 'Article');
        assert.equal(data.schema.datePublished, data.date);
      }
      ids.set(route, new Set(data.ids));
      assert.equal(ids.get(route).size, data.ids.length, route);
      for (const href of data.links) {
        const url = new URL(href);
        if (url.origin === base) links.push([route, decodeURIComponent(url.pathname), decodeURIComponent(url.hash.slice(1))]);
      }
    }
    for (const [from, to, fragment] of links) {
      assert.ok(ids.has(to) || fs.existsSync(path.join(root, to)), `${from} → ${to}`);
      if (fragment) assert.ok(ids.get(to)?.has(fragment), `${from} → ${to}#${fragment}`);
    }
    assert.deepEqual(errors, []);
    return { pages: routes.length, links: links.length };
  } finally {
    await page.close();
  }
}
