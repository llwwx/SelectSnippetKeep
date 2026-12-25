"use strict";
const $ = (id) => document.getElementById(id);
let captured = null;
function refresh() {
  try {
    $("preview").value = toMarkdown({ ...captured, includeQuery: $("query").checked });
    $("save").disabled = false;
    $("status").textContent = "Captured: review before download.";
  } catch (e) {
    $("status").textContent = e.message;
    $("preview").value = "";
    $("save").disabled = true;
  }
}
$("capture").onclick = async () => {
  if ($("capture").disabled) return;
  $("capture").disabled = true;
  $("save").disabled = true;
  $("query").disabled = true;
  $("preview").disabled = true;
  $("status").textContent = "Reading selection…";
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
    captured = result.result;
    refresh();
  } catch (e) {
    captured = null;
    $("status").textContent = e.message;
    $("preview").value = "";
    $("save").disabled = true;
  } finally {
    $("capture").disabled = false;
    $("query").disabled = false;
    $("preview").disabled = false;
  }
};
$("query").onchange = () => {
  if (captured) refresh();
};
$("preview").oninput = () => {
  $("save").disabled = !$("preview").value.trim();
};
$("save").onclick = () => {
  const url = URL.createObjectURL(
    new Blob([$("preview").value], { type: "text/markdown;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "source-excerpt.md";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
