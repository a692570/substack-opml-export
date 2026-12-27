/**
 * Run in a signed-in tab at https://substack.com.
 * Only publication names and public feed URLs go into the OPML.
 * Last verified working: December 2026
 */
(async () => {
  // Optionally set this to the number of publications in Substack Settings.
  const expectedCount = null;

  if (location.origin !== 'https://substack.com' || window !== window.top) {
    throw new Error('Open https://substack.com in its own tab and sign in first.');
  }

  // Accept a bare domain or site root. Never copy credentials, paths or query strings.
  function publicationHost(pub) {
    const domain = /^(?:https?:\/\/)?((?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63})\/?$/i;
    const fallback = typeof pub?.subdomain === 'string' && /^[a-z0-9-]+$/i.test(pub.subdomain)
      ? pub.subdomain + '.substack.com' : null;
    for (const value of [pub?.custom_domain, pub?.base_url, fallback]) {
      if (typeof value !== 'string') continue;
      const host = domain.exec(value.trim())?.[1].toLowerCase();
      if (host && !['substack.com', 'www.substack.com', 'open.substack.com'].includes(host)) {
        return host;
      }
    }
  }

  const feeds = new Map();
  const publicationIds = new Set();
  const cursors = new Set();
  let cursor = '';
  do {
    if (cursors.size >= 100) throw new Error('Stopped after 100 pages to avoid a loop.');
    const params = new URLSearchParams({ limit: '100' });
    if (cursor) params.set('cursor', cursor);
    const response = await fetch('/api/v1/subscriptions/all/v2?' + params, {
      mode: 'same-origin', credentials: 'same-origin', redirect: 'error', cache: 'no-store',
      headers: { Accept: 'application/json' }
    });
    if (!response.ok) throw new Error('Substack returned HTTP ' + response.status + '.');
    const page = await response.json().catch(() => null);
    if (!Array.isArray(page?.items)) throw new Error('Unexpected subscription list format.');

    for (const item of page.items) {
      // The list also contains section headings, suggestions and an Add more button.
      if (item?.type !== 'subscription') continue;
      const pub = item.pub ?? item.publication ?? item.subscription?.publication;
      const id = pub?.id ?? item.subscription?.publication_id;
      if (id != null && publicationIds.has(String(id))) continue;
      const host = publicationHost(pub);
      if (!host) throw new Error('A subscription has no usable publication domain.');
      if (id != null) publicationIds.add(String(id));
      const name = typeof pub.name === 'string' ? pub.name.trim() : '';
      if (!feeds.has(host) || feeds.get(host) === host) feeds.set(host, name || host);
    }

    const next = page.nextCursor ?? page.next_cursor ?? '';
    if (typeof next !== 'string' && typeof next !== 'number') {
      throw new Error('Invalid subscription cursor.');
    }
    cursor = String(next);
    if (!cursor && (page.hasMore || page.has_more)) throw new Error('Missing next page cursor.');
    if (cursor && cursors.has(cursor)) throw new Error('Substack repeated a page cursor.');
    if (cursor) cursors.add(cursor);
  } while (cursor);

  if (!feeds.size) throw new Error('No subscriptions found. Check your Substack account.');
  if (expectedCount !== null && feeds.size !== expectedCount) {
    throw new Error(`Expected ${expectedCount} feeds but found ${feeds.size}.`);
  }

  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' };
  const escapeXML = value => value
    .replace(/[^\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, ' ')
    .replace(/[&<>"']/g, char => entities[char]);
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<opml version="2.0">',
    '<head><title>Substack</title></head>',
    '<body>',
    '  <outline text="Substack" title="Substack">'
  ];
  for (const [host, name] of feeds) {
    const title = escapeXML(name);
    const base = 'https://' + host;
    lines.push(`    <outline type="rss" text="${title}" title="${title}" htmlUrl="${base}" xmlUrl="${base}/feed" />`);
  }
  lines.push('  </outline>', '</body>', '</opml>');

  const file = new Blob([lines.join('\n')], { type: 'application/xml' });
  const a = document.createElement('a');
  const url = URL.createObjectURL(file);
  a.href = url;
  a.download = 'substack-subscriptions.opml';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  console.log(`Downloaded OPML with ${feeds.size} subscriptions.`);
})().catch(error => {
  const message = 'Export failed. ' + error.message;
  console.error(message);
  window.alert(message);
});
