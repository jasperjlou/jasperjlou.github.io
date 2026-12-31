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
