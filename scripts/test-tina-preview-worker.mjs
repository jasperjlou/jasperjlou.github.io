import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import worker from '../cloudflare/tina-home-preview.js';

const site = 'https://jasperjlou.me';
const path = '/tina-island/home';
const asset = await readFile('dist/client/tina-preview/home.json', 'utf8');
const { form } = JSON.parse(asset);
const request = (body = '{}', headers = {}) => new Request(site + path, {
  method: 'POST',
  headers: { origin: site, 'content-type': 'application/x-tina-preview+json', ...headers },
  body,
});

test('primes the published Tina form and renders draft changes from the Pages artifact', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, `${site}/tina-preview/home.json`);
    assert.equal(options.redirect, 'manual');
    return new Response(asset);
  });
  const prime = await worker.fetch(request('{}', { 'x-tina-prime': '1' }));
  assert.equal(prime.status, 200);
  assert.equal(prime.headers.get('cache-control'), 'no-store');
  const initial = await prime.text();
  assert.match(initial, /data-tina-form="\{&quot;data&quot;:/);
  assert.match(initial, /data-tina-primary/);
  assert.match(initial, /class="display-title"/);
  assert.match(initial, /class="[^"]*\bhome-work\b[^"]*"/);
  assert.ok(initial.includes('href="/research/#'));
  assert.match(initial, /class="featured-project"/);
  assert.ok(initial.includes('href="/projects/shutterbound/"'));
  assert.match(initial, /class="latest-notes"/);
  assert.doesNotMatch(initial, /__TINA_/);

  const changes = { [form.id]: { home: { sections: [
    { _template: 'latestNotes', titleFirst: 'Reordered notes' },
    { __typename: 'HomeSectionsHero', titleFirst: '<em>Unsaved</em>', facts: [{ label: 'Added label', topic: 'agents' }, { value: 'Added value' }] },
  ] } } };
  const preview = await worker.fetch(request(JSON.stringify(changes)));
  assert.equal(preview.status, 200);
  const rendered = await preview.text();
  assert.match(rendered, /Reordered notes[\s\S]*&lt;em&gt;Unsaved&lt;\/em&gt;/);
  assert.ok(rendered.includes(`${form.id}---home.sections.1.titleFirst`));
  assert.ok(rendered.includes(`${form.id}---home.sections.1.facts.1.value`));
  assert.match(rendered, /Added label[\s\S]*Added value/);
  assert.ok(rendered.includes('href="/research/#agents"'));
  assert.doesNotMatch(rendered, /<em>Unsaved|data-reveal|data-tina-form|class="featured-project"|__TINA_/);
  assert.equal(globalThis.fetch.mock.callCount(), 2);
});

test('does not follow redirects from the public Pages artifact', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.redirect('https://example.com/'));
  assert.equal((await worker.fetch(request('{}', { 'x-tina-prime': '1' }))).status, 503);
  assert.equal(globalThis.fetch.mock.callCount(), 1);
});

test('refuses other origins, request formats and oversized drafts before reading Pages', async () => {
  assert.equal((await worker.fetch(new Request(site + path))).status, 405);
  assert.equal((await worker.fetch(request('{}', { origin: 'https://example.com' }))).status, 403);
  assert.equal((await worker.fetch(request('{}', { 'content-type': 'application/json' }))).status, 415);
  assert.equal((await worker.fetch(request('{'))).status, 400);
  assert.equal((await worker.fetch(request('x'.repeat(65537)))).status, 413);
});
