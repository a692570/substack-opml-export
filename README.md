# substack-opml-export

Export your Substack subscriptions as an OPML file so you can follow them in any RSS reader.

---

## Why this exists

Substack has a great reader, but your subscriptions should not be locked to one platform. OPML is the universal format RSS readers use to import subscription lists. This tool generates one for you from your Substack account in about 30 seconds.

The older [SOPML bookmarklet](https://github.com/skogard/SOPML) stopped working when Substack changed their reader URL.

---

## How to export (browser console method)

You do not need to install anything. The script runs directly in your browser.

**Step 1.** Go to [substack.com](https://substack.com) and log in to your account.

**Step 2.** Open the browser developer console:
- **Chrome / Edge:** Press `Cmd + Option + J` on Mac, or `F12` on Windows. Click the **Console** tab.
- **Firefox:** Press `Cmd + Option + K` on Mac, or `F12` on Windows. Click the **Console** tab.
- **Safari:** Enable Developer Tools first (Safari menu > Preferences > Advanced > check "Show features for web developers"), then press `Cmd + Option + C`.

**Step 3.** Review and copy the entire contents of [`bookmarklet.js`](bookmarklet.js). Optionally replace `null` in `const expectedCount = null` with the number of publications in [your subscriptions](https://substack.com/settings). This stops the export if the number of unique feeds differs.

**Step 4.** Paste it into the console and press `Enter`.

**Step 5.** A file named `substack-subscriptions.opml` downloads to your computer automatically.

> **Note on `copy()` in the console:** The `copy()` command (which copies text to your clipboard from the console) only works in Chrome DevTools. In Firefox and Edge it is not available. You do not need `copy()` here — the script downloads the file directly.

---

## How to export (bookmarklet method)

If you prefer not to open the console every time:

1. Open [`index.html`](https://a692570.github.io/substack-opml-export/) in your browser.
2. Make sure your bookmarks bar is visible (`Cmd + Shift + B` on Mac).
3. Drag the orange **Export Substack OPML** button to your bookmarks bar.
4. Go to [substack.com](https://substack.com) while logged in.
5. Click the bookmarklet in your bookmarks bar. The OPML file downloads.

**Already installed an earlier version?** Drag the button to your bookmarks bar again to replace your saved copy. The bookmark contains the script itself.

---

## Importing the OPML file into your RSS reader

Once you have the `.opml` file, import it into your RSS reader of choice:

| RSS Reader | Import instructions |
|------------|-------------------|
| **Feedly** | Left sidebar > Organize > Import OPML |
| **NetNewsWire** (Mac/iOS) | File > Import Subscriptions |
| **Reeder** | Settings > Accounts, then import |
| **Inoreader** | Preferences > Subscriptions > Import |
| **Miniflux** | Settings > Import |
| **FreshRSS** | Subscription > Import |
| **NewsBlur** | Account > Import |

Most readers accept OPML under a menu named "Import", "Import Subscriptions", or "Add feeds from OPML".

---

## What is OPML?

OPML (Outline Processor Markup Language) is an XML format that stores a list of RSS feed URLs. It was designed specifically as an export/import format for feed readers, so virtually every RSS reader supports it. Your Substack subscriptions each have an RSS feed at `/feed` — this tool collects all of them into a single OPML file.

---

## How it works

The script requests `/api/v1/subscriptions/all/v2` using your signed-in Substack session. It follows each `nextCursor`, keeps only subscription entries and removes duplicates across sections and pages. This is an internal Substack endpoint and its format can change.

Your browser builds the OPML locally. Each entry contains the publication name, its public site URL and the corresponding `/feed` URL. The script only makes requests to `https://substack.com`. It does not transfer your login or paid access to your RSS reader.

---

## Troubleshooting

**HTTP error or no subscriptions found**

Open [substack.com](https://substack.com) in its own tab, check that you are signed in and try again. If the error persists, report the status code or error message. Keep your account data and network logs private.

**Fewer feeds than expected**

Check the subscription count printed in the console against your Substack settings. If you see the old `/api/v1/subscriptions` request without `/all/v2`, update your saved bookmark or copy the latest script.

**No file downloaded**
Some browsers block automatic downloads. Check for a download permission prompt in the address bar.

**Script worked but my reader shows "0 feeds imported"**
Open the `.opml` file in a text editor and verify it contains `<outline>` elements. If the file is empty, your account may have no active subscriptions, or Substack may have changed their API.

---

## Contributing

If the API endpoint changes and this stops working, open an issue or pull request with the updated approach.

Edit `bookmarklet.js` and run `node update-bookmarklet.js` to refresh the link in `index.html`. Run `node --test` with Node.js 18 or newer to check both versions against simulated responses. No account or package installation is needed for the tests.

---

## License

MIT
