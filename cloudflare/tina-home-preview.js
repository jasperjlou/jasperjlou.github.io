const SITE = 'https://jasperjlou.me';
const ENDPOINT = '/tina-island/home';
const PREVIEW_TYPE = 'application/x-tina-preview+json';
const MAX_BODY_BYTES = 64 * 1024;
const MAX_ITEMS = 32;
const responseHeaders = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex',
};
const htmlEntities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeHtml = (text) => text.replace(/[&<>"']/g, (character) => htmlEntities[character]);
const reject = (status, message) => new Response(message, { status, headers: responseHeaders });

async function readOverlay(request) {
  const reader = request.body?.getReader();
  if (!reader) return {};
  const bytes = new Uint8Array(MAX_BODY_BYTES);
  let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) return JSON.parse(new TextDecoder().decode(bytes.subarray(0, length)));
    if (length + value.byteLength > MAX_BODY_BYTES) {
      await reader.cancel();
      throw new RangeError('Preview body too large');
    }
    bytes.set(value, length);
    length += value.byteLength;
  }
}

function renderSection(template, data, section, facts = '', fact = 0) {
  // Tina swaps the fragment after the homepage's reveal observer has run.
  const visibleTemplate = template.replace(/\sdata-reveal(?:="[^"]*")?(?=[\s>])/g, '');
  return visibleTemplate.replace(/__TINA_(section|fact|facts|value:(\w+))__/g, (_, slot, field) => {
    if (slot === 'section') return String(section);
    if (slot === 'facts') return facts;
    if (slot === 'fact') return String(fact);
    return typeof data[field] === 'string' ? escapeHtml(data[field]) : '';
  });
}

function renderHome(home, templates, factTemplate) {
  if (!Array.isArray(home.sections)) return '';
  return home.sections.slice(0, MAX_ITEMS).map((section, index) => {
    if (!section || typeof section !== 'object') return '';
    const kind = section._template ?? Object.keys(templates).find((name) =>
      typeof section.__typename === 'string' && section.__typename.endsWith(name[0].toUpperCase() + name.slice(1)),
    );
    if (!Object.hasOwn(templates, kind)) return '';
    const facts = Array.isArray(section.facts)
      ? section.facts.slice(0, MAX_ITEMS).map((fact, position) => fact && typeof fact === 'object'
        ? renderSection(factTemplate, fact, index, '', position) : '').join('')
      : '';
    return renderSection(templates[kind], section, index, facts);
  }).join('');
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.origin !== SITE || url.pathname !== ENDPOINT || url.search) return reject(404, 'Not Found');
    if (request.method !== 'POST') return reject(405, 'Method Not Allowed');
    if (request.headers.get('content-type')?.split(';')[0].trim() !== PREVIEW_TYPE) return reject(415, 'Unsupported Media Type');
    if (request.headers.get('origin') !== SITE || request.headers.get('sec-fetch-site') === 'cross-site') return reject(403, 'Forbidden');
    if (Number(request.headers.get('content-length')) > MAX_BODY_BYTES) return reject(413, 'Content Too Large');

    let overlay;
    try {
      overlay = await readOverlay(request);
      if (!overlay || typeof overlay !== 'object' || Array.isArray(overlay)) throw new TypeError('Invalid preview envelope');
    } catch (error) {
      if (error instanceof RangeError) return reject(413, 'Content Too Large');
      return reject(400, 'Invalid preview envelope');
    }

    try {
      // Reject redirects through the status check, including on older Workers compatibility dates.
      const source = await fetch(`${SITE}/tina-preview/home.json`, { redirect: 'manual' });
      if (!source.ok) return reject(503, 'Preview templates unavailable');
      const { version, form, templates, factTemplate } = await source.json();
      if (version !== 1 || !form?.data?.home || !form.id || !templates) return reject(503, 'Preview templates unavailable');
      const prime = request.headers.has('x-tina-prime');
      const home = (!prime && Object.hasOwn(overlay, form.id) && overlay[form.id]?.home) || form.data.home;
      const metadata = prime ? `<div data-tina-form="${escapeHtml(JSON.stringify(form))}" data-tina-primary hidden></div>` : '';
      const html = renderHome(home, templates, factTemplate);
      return new Response(`${metadata}<div data-tina-island="${ENDPOINT}" data-tina-island-primary data-tina-preview-active>${html}</div>`, {
        headers: { ...responseHeaders, 'Content-Type': 'text/html; charset=utf-8' },
      });
    } catch {
      return reject(503, 'Preview templates unavailable');
    }
  },
};
