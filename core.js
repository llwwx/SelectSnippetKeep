"use strict";
function toMarkdown({ text, title, url, includeQuery = false }) {
  if (typeof text !== "string" || !text.trim() || text.length > 100000)
    throw Error("Select 1–100000 characters first.");
  if (typeof includeQuery !== "boolean") throw Error("includeQuery must be a boolean");
  const u = new URL(url);
  if (!["http:", "https:"].includes(u.protocol)) throw Error("HTTP(S) source required");
  u.username = "";
  u.password = "";
  u.hash = "";
  if (!includeQuery) u.search = "";
  const clean = String(title || "Untitled")
    .replace(/[\r\n]/g, " ")
    .replace(/[<>]/g, "")
    .replace(/[\\[\]`*_~!|]/g, "\\$&");
  // Use fenced text, with a fence longer than any contiguous backticks.
  const ticks = Math.max(3, 1 + Math.max(0, ...(text.match(/`+/g) || []).map((x) => x.length)));
  const fence = "`".repeat(ticks);
  return (
    "# Source excerpt\n\nTitle: " +
    clean +
    "\nSource: <" +
    u.href +
    ">\n\n" +
    fence +
    "text\n" +
    text +
    "\n" +
    fence +
    "\n"
  );
}
if (typeof module !== "undefined") module.exports = { toMarkdown };
