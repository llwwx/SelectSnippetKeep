const test = require("node:test"),
  assert = require("node:assert/strict"),
  { toMarkdown } = require("../core.js");
test("default redaction and explicit query opt-in", () => {
  const x = { text: "abc", title: "Demo", url: "https://example.org/path?q=secret#part" };
  assert.match(toMarkdown(x), /https:\/\/example.org\/path>/);
  assert.doesNotMatch(toMarkdown(x), /secret|part/);
  assert.match(toMarkdown({ ...x, includeQuery: true }), /q=secret/);
});
test("fence escapes text", () => {
  const md = toMarkdown({ text: "a\n```\nb", title: "X", url: "https://example.org" });
  assert.match(md, /\n````text\na\n```\nb\n````/);
});
test("unsupported URL and empty selection", () => {
  assert.throws(() => toMarkdown({ text: "x", url: "file:///tmp/a" }));
  assert.throws(() => toMarkdown({ text: "", url: "https://example.org" }));
});

test("published note matches the full example and requires explicit opt-in", () => {
  const data = require("../examples/selection.json");
  const expected = require("node:fs").readFileSync(
    require("node:path").join(__dirname, "../examples/note.md"),
    "utf8",
  );
  assert.equal(toMarkdown(data), expected);
  assert.throws(() => toMarkdown({ ...data, includeQuery: "false" }), /boolean/);
});
test("credentials, fragments and Markdown in the title do not become active links", () => {
  const data = {
    text: "Selection",
    title: "![external](https://example.org/img)\n<tag>",
    url: "https://reader:pass@example.org/path?mode=test#private",
  };
  const md = toMarkdown({ ...data, includeQuery: true });
  assert.match(md, /Source: <https:\/\/example.org\/path\?mode=test>/);
  assert.doesNotMatch(md, /reader:|pass@|#private|!\[|<tag>/);
  assert.ok(md.includes("\\!\\[external\\]"));
});
test("selection size, supported protocols and adaptive fences", () => {
  const data = { url: "http://example.org", text: "a".repeat(100000) };
  assert.ok(toMarkdown(data).includes("Title: Untitled"));
  for (const text of [null, false, " \n\t", data.text + "a"])
    assert.throws(() => toMarkdown({ ...data, text }));
  for (const url of ["file:///example", "data:text/plain,example", "bad", "ftp://example.org"])
    assert.throws(() => toMarkdown({ ...data, url }));
  const run = "`".repeat(17),
    fence = run + "`";
  const md = toMarkdown({ ...data, text: "before\n" + run + "\nafter" });
  assert.ok(md.endsWith(fence + "text\nbefore\n" + run + "\nafter\n" + fence + "\n"));
});
test("Manifest V3 exposes a popup with only the capture permissions", () => {
  const m = require("../manifest.json");
  assert.deepEqual(m.permissions, ["activeTab", "scripting"]);
  assert.equal(m.manifest_version, 3);
  assert.equal(m.action.default_popup, "popup.html");
  for (const key of ["background", "host_permissions", "content_scripts"]) assert.ok(!(key in m));
});
test("popup clears the previous preview when a second capture fails", async () => {
  const vm = require("node:vm"),
    fs = require("node:fs"),
    path = require("node:path"),
    nodes = {};
  for (const id of ["preview", "capture", "query", "save", "status"])
    nodes[id] = { value: "", disabled: false, checked: false };
  const chrome = {
    tabs: { query: async () => [{ id: 7 }] },
    scripting: { executeScript: async () => [{ result: require("../examples/selection.json") }] },
  };
  const popup = fs.readFileSync(path.join(__dirname, "../popup.js"), "utf8");
  vm.runInNewContext(popup, {
    document: { getElementById: (id) => nodes[id] },
    chrome,
    toMarkdown,
  });
  const first = nodes.capture.onclick();
  assert.equal(nodes.capture.disabled, true);
  await first;
  assert.equal(nodes.save.disabled, false);
  assert.doesNotMatch(nodes.preview.value, /group=alpha/);
  nodes.query.checked = true;
  nodes.query.onchange();
  assert.match(nodes.preview.value, /group=alpha/);
  chrome.tabs.query = async () => [];
  await nodes.capture.onclick();
  assert.equal(nodes.preview.value, "");
  assert.equal(nodes.save.disabled, true);
  assert.equal(nodes.capture.disabled, false);
});
