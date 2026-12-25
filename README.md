<div align="center">

<img src="assets/banner.svg" alt="SelectSnippetKeep · Keep a quotation and its source in one Markdown file." width="960">

**Keep a quotation and its source in one Markdown file.**

<img src="assets/badges.svg" alt="Chromium MV3 · 0BSD">

**English** · [简体中文](README.zh-CN.md) · [Download ZIP](https://github.com/llwwx/SelectSnippetKeep/archive/refs/heads/main.zip) · [CI](https://github.com/llwwx/SelectSnippetKeep/actions/workflows/ci.yml) · [Issues](https://github.com/llwwx/SelectSnippetKeep/issues)

[Why it helps](#why-it-helps) · [Quick start](#quick-start) · [How it works](#how-it-works) · [Input and output](#input-and-output) · [Permissions and limits](#permissions-and-limits) · [Development](#development) · [License](#license)

</div>

## Why it helps

A pasted selection often loses the title and URL needed to retrace it. The popup lets you inspect the entire Markdown note before saving.

- A search query may disclose the terms you used.
- A fragment can point to a private location in the page.
- Quoted backticks can close a Markdown code fence prematurely.

<img src="assets/concept.svg" alt="Query retention is optional. Fragments and URL credentials are always removed." width="960">

## Quick start

1. Download and extract the repository. Open the Extensions page in a Chromium-based browser, enable **Developer mode** and select **Load unpacked**. Choose the folder containing [manifest.json](manifest.json).
2. Select visible text on an HTTP or HTTPS page. Open the extension and click **Capture selection**.
3. Decide whether to keep the query string **before editing**. Toggling the option regenerates the note from the captured selection.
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

## Input and output

```json
{
  "text": "The sample contains two records.",
  "title": "Field notes",
  "url": "https://example.org/notes?group=alpha#summary"
}
```

| Field | Rule |
| --- | --- |
| `text` | Nonblank string up to 100,000 UTF-16 code units. Newlines remain intact. |
| `title` | Falls back to `Untitled`. Line breaks become spaces and angle brackets are removed. Markdown link markers are escaped. |
| `url` | An absolute HTTP(S) URL. Credentials and fragments are always removed. |
| `includeQuery` | Boolean, default `false`. A query survives only when explicitly enabled. |

The return value is a Markdown string. The downloaded file contains your final preview, including any manual edits.

## Permissions and limits

The manifest requests `activeTab` and `scripting`. There is no background process, persistent storage, host permission list or upload. Restricted browser pages and selections inside iframes are unsupported. The title, path and selected text can still contain sensitive details. Review them before sharing.

## Development

[CI](.github/workflows/ci.yml) runs the [tests](tests/core.test.cjs) on Node.js 22 and 24 across Linux, Windows and macOS. The popup test substitutes the Chrome API. It exercises successful capture, query opt-in and a failed second capture. Testing the native permissions prompt requires loading the extension in a browser.

```sh
npm test
```

## License

[0BSD](LICENSE)
