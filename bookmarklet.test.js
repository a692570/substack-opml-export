const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');

const source = readFileSync(__dirname + '/bookmarklet.js', 'utf8').trim();
const html = readFileSync(__dirname + '/index.html', 'utf8');
const bookmark = decodeURIComponent(html.match(/href="javascript:([^"]+)"/)[1]);

function subscription(id, subdomain, extra = {}) {
  return { type: 'subscription', pub: { id, subdomain, ...extra } };
}

async function run(pages, script = source, origin = 'https://substack.com') {
  const requests = [], downloads = [], errors = [];
  const window = { alert: message => errors.push(message) };
  window.top = window;
  let file;
  await runInNewContext(script, {
    Blob, URLSearchParams, location: { origin }, window,
    console: { log() {}, error() {} },
    async fetch(path, options) {
      requests.push({ url: new URL(path, origin), options });
      const page = pages[requests.length - 1];
      if (!page) throw new Error('Unexpected request');
      return { ok: !page.status, status: page.status, json: async () => page };
    },
    URL: {
      createObjectURL(blob) { file = blob; return 'blob:local'; },
      revokeObjectURL() {}
    },
    document: { createElement: () => ({ click() { downloads.push(this.download); } }) },
    setTimeout: callback => callback()
  });
  return { requests, downloads, errors, xml: await file?.text() };
}

test('the install link contains the current console script', () => {
  assert.equal(bookmark, source, 'Run node update-bookmarklet.js');
});

test('follows cursors, ignores non-subscriptions and exports each feed once', async () => {
  const cursor = 'opaque+/=&token';
  const first = subscription(1, 'first', { name: 'News & "Views" <Today>' });
  const result = await run([
    { items: [{ type: 'label' }, first, { type: 'add_more' }], nextCursor: cursor },
    { items: [
      first, subscription(2, 'FIRST'), { type: 'recommendation', pub: { subdomain: 'other' } },
      subscription(3, 'second', { custom_domain: 'Example.org' }),
      subscription(4, null, { base_url: 'https://blog.example.org/' })
    ], nextCursor: null }
  ], bookmark);
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.downloads, ['substack-subscriptions.opml']);
  assert.equal(result.requests.length, 2);
  for (const { url, options } of result.requests) {
    assert.equal(url.origin + url.pathname, 'https://substack.com/api/v1/subscriptions/all/v2');
    assert.equal(options.mode, 'same-origin');
    assert.equal(options.credentials, 'same-origin');
    assert.equal(options.redirect, 'error');
  }
  assert.equal(result.requests[0].url.searchParams.has('cursor'), false);
  assert.equal(result.requests[1].url.searchParams.get('cursor'), cursor);
  assert.match(result.xml, /News &amp; &quot;Views&quot; &lt;Today&gt;/);
  assert.deepEqual([...result.xml.matchAll(/xmlUrl="([^"]+)"/g)].map(m => m[1]), [
    'https://first.substack.com/feed', 'https://example.org/feed', 'https://blog.example.org/feed'
  ]);
});

const page = { items: [subscription(1, 'first')] };
for (const [reason, pages, message] of [
  ['HTTP error on page two', [{ ...page, nextCursor: 'a' }, { status: 400 }], /HTTP 400/],
  ['unexpected response', [{ publications: [] }], /format/],
  ['empty list', [{ items: [] }], /No subscriptions/],
  ['missing cursor', [{ ...page, hasMore: true }], /Missing/],
  ['repeated cursor', Array(2).fill({ ...page, nextCursor: 'a' }), /repeated/],
  ['unsafe URL', [{ items: [subscription(1, null, { base_url: 'https://user@example.org/?token=x' })] }], /domain/]
]) {
  test('no partial download on ' + reason, async () => {
    const result = await run(pages);
    assert.match(result.errors[0], message);
    assert.deepEqual(result.downloads, []);
  });
}

test('checks the feed count only when configured', async () => {
  assert.equal((await run([page])).downloads.length, 1);
  const checked = source.replace('expectedCount = null', 'expectedCount = 2');
  const result = await run([page], checked);
  assert.match(result.errors[0], /Expected 2 feeds but found 1/);
  assert.deepEqual(result.downloads, []);
});

test('does not request subscriptions from another origin', async () => {
  const result = await run([page], bookmark, 'https://example.org');
  assert.equal(result.requests.length, 0);
  assert.equal(result.downloads.length, 0);
});
