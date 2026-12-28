#!/usr/bin/env python3
"""Put bookmarklet.js into the drag-to-bookmarks button in index.html. Run after editing bookmarklet.js."""
import pathlib
import re
import urllib.parse

root = pathlib.Path(__file__).parent
code = (root / "bookmarklet.js").read_text()
code = code[code.index("*/") + 2:].strip()
href = "javascript:" + urllib.parse.quote(code, safe="!'()*-._~")
page = root / "index.html"
new, count = re.subn(r'href="javascript:[^"]*"', lambda _: f'href="{href}"', page.read_text())
assert count == 1, count
page.write_text(new)
