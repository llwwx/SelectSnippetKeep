# SelectSnippetKeep

Export selected text as a local Markdown source note with page title and source URL. No background monitoring, no storage and no upload. User invokes capture explicitly; query strings and fragments are removed by default. Captured text can contain private content, so review before download.

![Actual local extension verification](assets/demo.svg)

![Actual popup UI (mock Chrome API)](assets/popup.png)

## Install

In Chromium-based browser, open the Extensions page, enable Developer mode, choose Load unpacked, select this directory. Select visible text in the top-level HTTP(S) page, click extension icon, then Capture selection. Edit the preview and download .md. Restricted pages and iframe selection are unsupported. No host permissions, just activeTab and scripting.

Tests: `npm test`. 0BSD.
Tests include a real Chromium popup DOM/download with a mocked Chrome API. Native extension host was not available in this environment; installation must be verified in a full Chromium browser.
