// Rebuild the static link so the installed bookmark needs no external scripts.
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, 'bookmarklet.js'), 'utf8');
const file = path.join(__dirname, 'index.html');
const html = fs.readFileSync(file, 'utf8');
const link = /href="javascript:[^"]*"/;
if (!link.test(html)) throw new Error('Bookmarklet link missing from index.html');
fs.writeFileSync(file, html.replace(link, () => `href="javascript:${encodeURIComponent(source.trim())}"`));
