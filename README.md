<div align="center">

<img src="assets/banner.svg" width="100%" alt="SelectSnippetKeep · Keep the words with their source.">

**English** · [简体中文](README.zh-CN.md) · [Download ZIP](https://github.com/llwwx/SelectSnippetKeep/archive/refs/heads/main.zip) · [CI](https://github.com/llwwx/SelectSnippetKeep/actions/workflows/ci.yml) · [Issues](https://github.com/llwwx/SelectSnippetKeep/issues)

**Save selected web text as a Markdown note with its source. Preview the excerpt and choose how much of the URL to keep.**

</div>

**One-minute demo** · Archive a quotation with a reproducible source link. Try the formatter in a checkout with Node.js 22 or 24.

```sh
node -p "require('./core.js').toMarkdown(require('./examples/selection.json'))"
```

[Input](examples/selection.json) `/?group=alpha#summary` → [saved note](examples/note.md) `https://example.org/`. The extension reads selected text in the top frame of HTTP(S) pages only. Check the note for private content before sharing.

<div align="center">

[Why it helps](#why-it-helps) · [Quick start](#quick-start) · [How it works](#how-it-works) · [Input and output](#input-and-output) · [Permissions and limits](#permissions-and-limits) · [Development](#development) · [License](#license)

</div>

<p align="center"><img src="assets/popup.png" width="384" alt="The real popup loads Field notes with simulated tab APIs, removes the query and displays the Markdown size."></p>

**Before saving** · Check the cleaned source and the size of the Markdown in UTF-8 bytes. The screenshot uses the bundled selection in the popup with simulated browser APIs.

| Source badge | What to check |
| --- | --- |
| **Query off** | The generated link drops the query by default. |
| **All names** | Query retention is on. An empty names field keeps every parameter. |
| **Filtered** or **No names** | Only listed names survive. Commas or spaces alone keep none. |
| **Check URL** | You edited the source line. Check the link in the Markdown yourself. |

## Why it helps

A pasted selection often loses the title and URL needed to retrace it. The popup lets you inspect the entire Markdown note before saving.

- A search query may disclose the terms you used.
- A fragment can point to a private location in the page.
- Quoted backticks can close a Markdown code fence prematurely.

<img src="assets/concept.svg" alt="Query retention is optional. Fragments and URL credentials are always removed." width="960">

## Quick start

1. Download and extract the repository. Open the Extensions page in a Chromium-based browser, enable **Developer mode** and select **Load unpacked**. Choose the folder containing [manifest.json](manifest.json).
2. Select visible text on an HTTP or HTTPS page. Open the extension and click **Capture selection**.
3. Leave the query off, or enable **Keep URL query string** and enter just the keys you need. Check the source line in the preview.
4. Review the title, source and text. Edit the preview and choose **Download .md** to save `source-excerpt.md`.

[Popup preview with a simulated Chrome API](assets/popup.png) · [Sample input](examples/selection.json) · [Expected note](examples/note.md)

<img src="assets/demo.svg" alt="Keep a quotation and its source in one Markdown file. · Extension permissions" width="960">

## How it works

The popup requests the active tab only when you click capture. The injected function reads the selection, page title and URL from the top frame. The formatter chooses a code fence at least three backticks long and longer than every run inside the selection.

The [formatter](core.js) can also run in Node.js. Save this check at the repository root.

```js
const { toMarkdown } = require('./core.js');
const input = require('./examples/selection.json');
const expected = require('node:fs').readFileSync('examples/note.md', 'utf8');
require('node:assert/strict').equal(toMarkdown(input), expected);
console.log(toMarkdown(input));
```

### Retain a record ID and omit the search

Enable **Keep URL query string** and type `id`. The filter matches decoded, case-sensitive names in URL order and preserves repeated values. Use commas for several names. A blank field with the box checked keeps **all** parameters. Uncheck the box to strip them all. Each new capture starts with the query off.

Changing the filter updates the generated source line and preserves edits elsewhere. Moving or editing the source line prevents an automatic replacement. Review it manually or capture again. The Node API accepts a list of exact names, including names containing commas. Filtering re-encodes values with `URLSearchParams`, which may invalidate signed URLs.

```js
const { toMarkdown } = require('./core.js');
const note = toMarkdown({
  ...require('./examples/selection.json'),
  url: 'https://example.org/?id=3&search=private&id=8#top',
  includeQuery: true,
  queryKeys: ['id']
});
require('node:assert/strict').equal(note.split('\n')[3], 'Source: <https://example.org/?id=3&id=8>');
```

## Input and output

```json
{
  "text": "The sample contains two records.",
  "title": "Field notes",
  "url": "https://example.org/?group=alpha#summary"
}
```

| Field | Rule |
| --- | --- |
| `text` | Nonblank string up to 100,000 UTF-16 code units. Newlines remain intact. |
| `title` | Falls back to `Untitled`. Line breaks become spaces and angle brackets are removed. Markdown link markers are escaped. |
| `url` | An absolute HTTP(S) URL. Credentials and fragments are always removed. |
| `includeQuery` | Boolean, default `false`. A query survives only when explicitly enabled. |
| `queryKeys` | Optional array of nonempty strings. With query retention enabled, copy exact matching keys only. An empty array keeps none. |

The return value is a Markdown string. The downloaded file contains your final preview, including any manual edits.

## Permissions and limits

The manifest requests `activeTab` and `scripting`. There is no background process, persistent storage, host permission list or upload. Restricted browser pages and selections inside iframes are unsupported. The title, path and selected text can still contain sensitive details. Review them before sharing.

## Development

<img src="assets/badges.svg" alt="Chromium MV3 · 0BSD">

[CI](.github/workflows/ci.yml) runs the [tests](tests/core.test.cjs) on Node.js 22 and 24 across Linux, Windows and macOS. The popup test substitutes the Chrome API. It exercises successful capture, query opt-in and a failed second capture. Testing the native permissions prompt requires loading the extension in a browser.

```sh
npm test
```

## License

[0BSD](LICENSE)
