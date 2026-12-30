"use strict";
const $ = (id) => document.getElementById(id);
let captured = null;
let lastGenerated = null;
const keys = $("keys");

// Display what the generated source line will keep. A hand-edited URL is outside
// that policy, so never imply that the user's own changes have been sanitized.
function updateDetails() {
  const preview = $("preview").value;
  const badge = $("policy");
  if ($("size")) {
    const bytes = new TextEncoder().encode(preview).byteLength;
    $("size").textContent = bytes.toLocaleString("en-US") + (bytes === 1 ? " byte" : " bytes");
  }
  if ($("field")) $("field").hidden = !$("query").checked;
  if (!badge) return;
  const manual =
    preview.trim() && (!lastGenerated || preview.split("\n")[3] !== lastGenerated.split("\n")[3]);
  const { includeQuery, queryKeys } = settings();
  badge.className = manual || includeQuery ? "caution" : "";
  badge.textContent = manual
    ? "Check URL"
    : !includeQuery
      ? "Query off"
      : queryKeys === undefined
        ? "All names"
        : queryKeys.length
          ? "Filtered"
          : "No names";
}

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
    $("status").textContent = "Captured. Review the source and excerpt.";
  } catch (e) {
    $("status").textContent = e.message;
    if (lastGenerated === null) $("preview").value = "";
    $("save").disabled = true;
  } finally {
    updateDetails();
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
  updateDetails();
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
  else updateDetails();
};
if (keys)
  keys.oninput = () => {
    if (captured) refresh();
    else updateDetails();
  };
$("preview").oninput = () => {
  $("save").disabled = !$("preview").value.trim();
  updateDetails();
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
