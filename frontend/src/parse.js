// Turn the agents' plain-text output into structured items for display.

const clean = (s) => s.replace(/\*\*/g, "").replace(/__/g, "").trim();

export function toItems(text) {
  if (!text) return [];
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const items = [];
  for (const raw of lines) {
    const isItem = /^(\d+[.)]|[-*•])\s+/.test(raw);
    const line = clean(raw.replace(/^(\d+[.)]|[-*•])\s+/, ""));
    if (!line) continue;
    if (isItem || items.length === 0) items.push(line);
    else items[items.length - 1] += " " + line; // continuation of the previous item
  }
  return items;
}

export function isEmptyCategory(items) {
  return items.length === 0 || (items.length === 1 && /^no .* found\.?$/i.test(items[0]));
}

export function parseAction(item) {
  const owner = item.match(/owner\s*[:\-]\s*([^|;,\n]+?)(?=\s*(?:[-–|;,]\s*)?deadline|$)/i);
  const deadline = item.match(/deadline\s*[:\-]\s*([^|;\n]+)$/i);
  let task = item
    .replace(/[-–|;,]?\s*owner\s*[:\-].*$/i, "")
    .replace(/^task\s*[:\-]\s*/i, "")
    .trim()
    .replace(/[-–|;,]\s*$/, "")
    .trim();
  if (!task) task = item;
  return {
    task,
    owner: owner ? owner[1].trim().replace(/[-–]\s*$/, "").trim() : null,
    deadline: deadline ? deadline[1].trim() : null,
  };
}

export function summaryBlocks(text) {
  if (!text) return [];
  return text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => {
    if (/^#{1,6}\s/.test(l)) return { type: "heading", text: clean(l.replace(/^#+\s*/, "")) };
    if (/^(\d+[.)]|[-*•])\s+/.test(l)) return { type: "bullet", text: clean(l.replace(/^(\d+[.)]|[-*•])\s+/, "")) };
    if (/^\*\*.*\*\*:?$/.test(l)) return { type: "heading", text: clean(l).replace(/:$/, "") };
    return { type: "para", text: clean(l) };
  });
}
