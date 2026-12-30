"use strict";
const $ = (id) => document.getElementById(id);
let captured = null;
let lastGenerated = null;
const keys = $("keys");

function settings() {
  const includeQuery = $("query").checked;
  const raw = keys?.value ?? "";
  const queryKeys =
    includeQuery && raw.length
      ? raw
          .split(",")
          .map((name) => name.trim())
          .filter(Boolean)
      : undefined;
  return { includeQuery, queryKeys };
}
function refresh() {
  try {
    const note = toMarkdown({ ...captured, ...settings() });
    const preview = $("preview");
    // Replace only the generated source line. Never overwrite a manually edited excerpt.
    if (lastGenerated !== null && preview.value !== lastGenerated) {
      const prior = lastGenerated.split("\n")[3],
        next = note.split("\n")[3];
      const lines = preview.value.split("\n");
      if (lines[3] !== prior)
        throw Error("Source line changed. Review it manually or capture again.");
      lines[3] = next;
      preview.value = lines.join("\n");
    } else preview.value = note;
    lastGenerated = note;
    $("save").disabled = false;
    $("status").textContent = "Captured · review the source and text before download.";
  } catch (e) {
    $("status").textContent = e.message;
    if (lastGenerated === null) $("preview").value = "";
    $("save").disabled = true;
  }
}
$("capture").onclick = async () => {
  if ($("capture").disabled) return;
  for (const id of ["capture", "save", "query", "preview"]) $(id).disabled = true;
  captured = null;
  lastGenerated = null;
  $("query").checked = false;
  if (keys) {
    keys.value = "";
    keys.disabled = true;
  }
  $("status").textContent = "Reading selection…";
  $("preview").value = "";
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) throw Error("No active web tab");
    const [result] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => ({
        text: window.getSelection()?.toString() || "",
        title: document.title,
        url: location.href,
      }),
    });
    if (!result?.result) throw Error("Selection is unavailable on this page.");
    captured = result.result;
    refresh();
  } catch (e) {
    $("status").textContent = e.message;
  } finally {
    for (const id of ["capture", "query", "preview"]) $(id).disabled = false;
  }
};
$("query").onchange = () => {
  if (keys) keys.disabled = !$("query").checked;
  if (captured) refresh();
};
if (keys)
  keys.oninput = () => {
    if (captured) refresh();
  };
$("preview").oninput = () => {
  $("save").disabled = !$("preview").value.trim();
};
$("save").onclick = () => {
  if ($("save").disabled) return;
  const url = URL.createObjectURL(
    new Blob([$("preview").value], { type: "text/markdown;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "source-excerpt.md";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
