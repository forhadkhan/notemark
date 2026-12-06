/* Notemark MDX and frontmatter support.
 *
 * Frontmatter (Markdown and MDX): a leading "---" ... "---" block is lifted out before parsing and shown in the
 * page as a read-only properties card; its exact text goes back into the file.
 *
 * MDX = Markdown + ESM (import/export), JSX components and {expressions}. The page cannot edit those, so marked
 * extensions (active only while the document is MDX) lift them out as placeholder elements that carry the exact
 * source in data-raw (URI-encoded); app.js shows them as read-only blocks and chips and writes them back verbatim.
 * Because marked's own lexer finds them, code fences, code spans, links, lists and quotes keep their normal meaning.
 *
 * Exposed as window.NotemarkMdx (and module.exports for the Node tests).
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.NotemarkMdx = factory();
}(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const VOID_TAGS = /^(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/i;
  const FRONTMATTER = /^---\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|$)/;

  /** Length of the frontmatter block at the start of `text` (with its closing line end), or 0. */
  function frontmatterLength(text) {
    const m = FRONTMATTER.exec(text);
    return m ? m[0].length : 0;
  }

  /** Parse one JSX tag starting at text[pos] === "<". Honours quotes and {nested} expressions. */
  function scanTag(text, pos) {
    const m = /^<(\/?)([A-Za-z][\w.-]*)?(?=[\s/>]|$)/.exec(text.slice(pos, pos + 200));
    if (!m || (!m[2] && !(m[1] === "" && text[pos + 1] === ">") && !(m[1] && text[pos + 2] === ">"))) return null;
    let i = pos + m[0].length, depth = 0, quote = "";
    for (; i < text.length; i++) {
      const c = text[i];
      if (quote) { if (c === quote) quote = ""; continue; }
      if (depth === 0 && (c === '"' || c === "'")) quote = c;
      else if (c === "{") depth++;
      else if (c === "}") depth = Math.max(0, depth - 1);
      else if (c === ">" && depth === 0) {
        const name = m[2] || "";
        return { end: i + 1, closing: !!m[1], name, selfClosing: text[i - 1] === "/" || (!m[1] && VOID_TAGS.test(name)) };
      }
    }
    return null;
  }

  /** [start, end) ranges of fenced code blocks, so tag scanning can ignore them. */
  function fenceRanges(text) {
    const ranges = [], re = /^ {0,3}(`{3,}|~{3,})[^\n]*(?:\n|$)/gm;
    let m;
    while ((m = re.exec(text))) {
      const close = new RegExp("^ {0,3}" + m[1][0] + "{" + m[1].length + ",}[ \\t]*(?:\\n|$)", "gm");
      close.lastIndex = re.lastIndex;
      const c = close.exec(text);
      const end = c ? c.index + c[0].length : text.length;
      ranges.push([m.index, end]);
      re.lastIndex = end;
    }
    return ranges;
  }

  /** End index of the element that opens at text[pos], or -1 when it never closes. */
  function scanElement(text, pos) {
    const open = scanTag(text, pos);
    if (!open || open.closing) return -1;
    if (open.selfClosing) return open.end;
    const fences = text.includes("```") || text.includes("~~~") ? fenceRanges(text) : [];
    let depth = 1, i = open.end;
    while ((i = text.indexOf("<", i)) !== -1) {
      const fence = fences.find(r => i >= r[0] && i < r[1]);
      if (fence) { i = fence[1]; continue; }
      const t = scanTag(text, i);
      if (!t) { i++; continue; }
      if (t.name === open.name && !t.selfClosing) depth += t.closing ? -1 : 1;
      i = t.end;
      if (depth === 0) return i;
    }
    return -1;
  }

  /** End index (after the closing brace) of the {expression} at text[pos], or -1. Skips JS comments and strings. */
  function scanBraces(text, pos) {
    let depth = 0, quote = "";
    for (let i = pos; i < text.length; i++) {
      const c = text[i];
      if (quote) { if (c === "\\") i++; else if (c === quote) quote = ""; continue; }
      if (c === "/" && text[i + 1] === "*") { const e = text.indexOf("*/", i + 2); if (e === -1) return -1; i = e + 1; continue; }
      if (c === "/" && text[i + 1] === "/") { const e = text.indexOf("\n", i); if (e === -1) return -1; i = e; continue; }
      if (c === '"' || c === "'" || c === "`") quote = c;
      else if (c === "{") depth++;
      else if (c === "}" && --depth === 0) return i + 1;
    }
    return -1;
  }

  /** The element marked's renderers put where an MDX construct (or the frontmatter) was. */
  function placeholder(label, raw) {
    const tag = label === "inline" ? "span" : "div";
    return "<" + tag + ' data-mdx="' + label + '" data-raw="' + encodeURIComponent(raw) + '"></' + tag + ">";
  }

  /** Block level: ESM, {expression}, <!-- comment -->, and a whole JSX element that starts a block. */
  function flowTokenizer(src) {
    const esm = /^(import|export)\s/.test(src), expr = src[0] === "{", cmt = src.startsWith("<!--");
    const jsx = !esm && !expr && !cmt && /^<(>|\/>|\/?[A-Za-z][\w.-]*(?=[\s/>]|$))/.test(src) && !!scanTag(src, 0);
    if (!esm && !expr && !cmt && !jsx) return;
    let end = -1, label = "";
    if (esm) {                                              // runs to a blank line, unless brackets are still open
      const lines = src.split("\n");
      let j = 0, depth = 0;
      for (; j < lines.length; j++) {
        depth += (lines[j].match(/[{(\[]/g) || []).length - (lines[j].match(/[})\]]/g) || []).length;
        if (depth <= 0 && (j + 1 >= lines.length || !lines[j + 1].trim())) break;
      }
      if (j >= lines.length) { j = 0; while (j + 1 < lines.length && lines[j + 1].trim()) j++; }
      end = lines.slice(0, j + 1).join("\n").length; label = "esm";
    } else if (expr) { end = scanBraces(src, 0); label = "expression"; }
    else if (cmt) { const c = src.indexOf("-->"); end = c === -1 ? -1 : c + 3; label = "comment"; }
    else {
      const open = scanTag(src, 0);
      end = open.closing ? open.end : scanElement(src, 0);
      if (end === -1) { const blank = src.search(/\n[ \t]*\n/); end = blank === -1 ? src.length : blank; }
      label = "jsx";
    }
    const tail = /^[ \t]*(?:\n|$)/.exec(src.slice(end));
    if (end <= 0 || !tail) return;                          // text follows on the last line: let the inline rule take it
    return { type: "mdxFlow", raw: src.slice(0, end + tail[0].length), text: src.slice(0, end), label };
  }

  /** Inline level: {expression}, <Tag ...>...</Tag> (or a lone tag), <!-- comment -->. */
  function textTokenizer(src) {
    let end = -1;
    if (src[0] === "{") end = scanBraces(src, 0);
    else if (src.startsWith("<!--")) { const c = src.indexOf("-->"); end = c === -1 ? -1 : c + 3; }
    else if (src[0] === "<") {
      const t = scanTag(src, 0);
      if (t) { end = t.end; if (!t.closing && !t.selfClosing) { const e = scanElement(src, 0); if (e > 0) end = e; } }
    }
    if (end > 0) return { type: "mdxText", raw: src.slice(0, end), text: src.slice(0, end) };
  }

  /** marked extensions, live only while on() is true (so plain Markdown tokenises exactly as without them). */
  function extensions(on) {
    return [
      { name: "mdxFlow", level: "block", tokenizer: src => on() ? flowTokenizer(src) : undefined,
        renderer: t => placeholder(t.label, t.text) + "\n" },
      { name: "mdxText", level: "inline", start: s => on() ? s.search(/[{<]/) : undefined,
        tokenizer: src => on() ? textTokenizer(src) : undefined, renderer: t => placeholder("inline", t.text) },
    ];
  }

  /**
   * HTML for a whole document: the frontmatter (if any) as a placeholder, then the body. `parse` turns Markdown into
   * HTML; `lists` (optional) gets [{ type: "frontmatter", raw }] first, so the token texts still tile the source.
   * MDX bodies are parsed whole: a JSX block may hold blank lines, where the chunked parse would cut.
   */
  function render(markdown, parse, opts) {
    opts = opts || {};
    const fm = frontmatterLength(markdown);
    let html = "";
    if (fm) {
      const raw = markdown.slice(0, fm);
      if (opts.lists) opts.lists.push([{ type: "frontmatter", raw }]);
      html = placeholder("frontmatter", raw.replace(/\r?\n$/, "")) + "\n";
    }
    const body = fm ? markdown.slice(fm) : markdown;
    return html + (opts.whole || !opts.chunk ? parse(body) : opts.chunk.parse(body, parse));
  }

  /** Simple YAML (key: value, folded lines, "- item" lists, [a, b]) to rows; null when it is anything fancier. */
  function parseFrontmatter(raw) {
    const unq = v => v.trim().replace(/^(["'])([\s\S]*)\1$/, "$2");
    const rows = [];
    let cur = null, m;
    for (const line of raw.replace(/\r/g, "").split("\n").slice(1, -1)) {
      if (!line.trim() || /^\s*#/.test(line)) continue;
      if ((m = /^([A-Za-z0-9_.-]+):\s*(.*)$/.exec(line))) { cur = { key: m[1], value: m[2], list: [] }; rows.push(cur); }
      else if (cur && (m = /^\s+-\s+(.*)$/.exec(line))) cur.list.push(unq(m[1]));
      else if (cur && !cur.list.length && /^\s+\S/.test(line)) cur.value += " " + line.trim();
      else return null;
    }
    for (const r of rows) {
      const inline = /^\[(.*)\]$/.exec(r.value.trim());
      if (inline && !r.list.length) { r.list = inline[1].split(",").map(unq).filter(Boolean); r.value = ""; }
      else r.value = unq(r.value);
    }
    return rows.length ? rows : null;
  }

  return { extensions, render, placeholder, frontmatterLength, parseFrontmatter, scanTag, scanElement, scanBraces };
}));
