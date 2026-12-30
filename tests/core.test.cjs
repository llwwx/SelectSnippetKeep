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

test("keep only requested keys while retaining order, duplicates, and encoded values", () => {
  const d = {
    text: "selection",
    url: "https://user:secret@example.org/path?id=1&q=private&id=2&title=a%20b#part",
    includeQuery: true,
  };
  const note = toMarkdown({ ...d, queryKeys: ["title", "id", "id"] });
  assert.match(note, /Source: <https:\/\/example.org\/path\?id=1&id=2&title=a\+b>/);
  assert.doesNotMatch(note, /user|private|secret|part/);
  for (const queryKeys of [[], ["other"], ["ID"]])
    assert.match(toMarkdown({ ...d, queryKeys }), /path>/);
  assert.doesNotMatch(toMarkdown({ ...d, queryKeys: ["id"], includeQuery: false }), /\?id=/);
  for (const queryKeys of [null, "id", [null], [""], [1], Array(1)])
    assert.throws(() => toMarkdown({ ...d, queryKeys }), /queryKeys/);
});
test("encoded keys, empty values and malicious titles stay in their own fields", () => {
  const s = toMarkdown({
    text: "Body",
    title: "A\r\nSource: fake",
    url: "https://example.org/p?%E6%A0%87=&other=1&%E6%A0%87=%23hi#x",
    includeQuery: true,
    queryKeys: ["标"],
  });
  assert.equal(s.split("\n")[3], "Source: <https://example.org/p?%E6%A0%87=&%E6%A0%87=%23hi>");
});
test("changing filters retains manual notes and a new capture resets all query choices", async () => {
  const vm = require("node:vm"),
    fs = require("node:fs"),
    path = require("node:path"),
    nodes = {};
  for (const id of ["preview", "capture", "query", "save", "status", "keys"])
    nodes[id] = { value: "", disabled: false, checked: false };
  const chrome = {
    tabs: { query: async () => [{ id: 1 }] },
    scripting: {
      executeScript: async () => [
        { result: { url: "https://example.org/?id=3&private=yes", text: "Body" } },
      ],
    },
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../popup.js"), "utf8"), {
    document: { getElementById: (id) => nodes[id] },
    chrome,
    toMarkdown,
  });
  await nodes.capture.onclick();
  nodes.preview.value += "My edits";
  nodes.preview.oninput();
  nodes.query.checked = true;
  nodes.query.onchange();
  nodes.keys.value = "id";
  nodes.keys.oninput();
  assert.match(nodes.preview.value, /\?id=3>/);
  assert.doesNotMatch(nodes.preview.value, /private/);
  assert.ok(nodes.preview.value.endsWith("My edits"));
  nodes.query.checked = false;
  nodes.query.onchange();
  assert.doesNotMatch(nodes.preview.value, /\?id/);
  nodes.preview.value = nodes.preview.value.replace("Source:", "Citation:");
  nodes.query.checked = true;
  nodes.query.onchange();
  assert.equal(nodes.save.disabled, true);
  assert.ok(nodes.preview.value.includes("Citation:"));
  await nodes.capture.onclick();
  assert.equal(nodes.query.checked, false);
  assert.equal(nodes.keys.value, "");
  assert.doesNotMatch(nodes.preview.value, /private|id=3|My edits/);
});

test("the popup reports UTF-8 bytes and never claims a manual source was filtered", async () => {
  const vm = require("node:vm"),
    fs = require("node:fs"),
    path = require("node:path");
  const nodes = {};
  for (const id of [
    "capture",
    "status",
    "query",
    "keys",
    "field",
    "policy",
    "save",
    "preview",
    "size",
  ])
    nodes[id] = { value: "", checked: false, disabled: false };
  const chrome = {
    tabs: { query: async () => [{ id: 1 }] },
    scripting: {
      executeScript: async () => [
        { result: { title: "Example", url: "https://example.org/?s=erase&id=1", text: "地图 🌿" } },
      ],
    },
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../popup.js"), "utf8"), {
    document: { getElementById: (id) => nodes[id] },
    chrome,
    toMarkdown,
    TextEncoder,
  });
  await nodes.capture.onclick();
  assert.equal(nodes.field.hidden, true);
  assert.equal(nodes.policy.textContent, "Query off");
  assert.equal(nodes.size.textContent, Buffer.byteLength(nodes.preview.value) + " bytes");
  nodes.query.checked = true;
  nodes.query.onchange();
  assert.equal(nodes.policy.textContent, "All names");
  assert.equal(nodes.field.hidden, false);
  nodes.keys.value = "id";
  nodes.keys.oninput();
  assert.equal(nodes.policy.textContent, "Filtered");
  assert.match(nodes.preview.value, /\?id=1>/);
  nodes.preview.value = nodes.preview.value.replace("Source:", "URL:");
  nodes.preview.oninput();
  assert.equal(nodes.policy.textContent, "Check URL");
  nodes.query.checked = false;
  nodes.query.onchange();
  assert.equal(nodes.save.disabled, true);
  assert.equal(nodes.policy.textContent, "Check URL");
  nodes.preview.value = "";
  nodes.preview.oninput();
  assert.equal(nodes.size.textContent, "0 bytes");
  assert.equal(nodes.save.disabled, true);
});
