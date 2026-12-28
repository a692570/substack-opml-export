/**
 * substack-opml-export
 * Exports your Substack subscriptions as an OPML file.
 *
 * Run this in your browser console at substack.com while logged in.
 * The OPML file will download automatically.
 */

(async () => {
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  try {
    const r = await fetch('/api/v1/subscriptions?tvOnly=false');
    if (!r.ok) throw new Error(r.status === 401 ? 'you are not signed in' : 'the request returned ' + r.status);
    const d = await r.json();
    const feeds = d.publications.map(p => {
      const base = esc(p.custom_domain ? `https://${p.custom_domain}` : `https://${p.subdomain}.substack.com`);
      const name = esc(p.name || p.subdomain);
      return `    <outline type="rss" text="${name}" title="${name}" htmlUrl="${base}" xmlUrl="${base}/feed" />`;
    });

    const opml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<opml version="2.0">',
      '<body>',
      '  <outline text="Substack" title="Substack">',
      ...feeds,
      '  </outline>',
      '</body>',
      '</opml>'
    ].join('\n');

    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([opml], { type: 'application/xml' }));
    a.download = 'substack-subscriptions.opml';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    console.log(`Downloaded OPML with ${feeds.length} subscriptions.`);
  } catch (e) {
    console.error('Export failed:', e);
    alert('Substack export failed: ' + e.message + '. Run it on substack.com while signed in.');
  }
})();
