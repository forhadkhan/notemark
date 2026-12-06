#!/usr/bin/env node
/* Parse-side test for MDX and frontmatter (ui/mdx.js).
 *
 * What the page shows comes from marked with the MDX extensions; what goes back into the file is decided per block
 * by app.js, which can only keep a block's source byte for byte when the token texts tile the document exactly.
 * So for every case this checks that the tokens tile the source, that each MDX construct comes out as one
 * placeholder carrying its exact source, and that Markdown around it keeps its meaning. It also checks that with
 * the extensions switched off (a .md document) the HTML is exactly what plain marked gives.
 *
 * The DOM half (Turndown with the sentinels, the per-block sync) runs in tests/test_editor.py.
 *
 *     node tests/test_mdx.js
 */
"use strict";
const path = require("path");
const fs = require("fs");

const ROOT = path.resolve(__dirname, "..");
const { Marked, marked } = require(path.join(ROOT, "ui/vendor/marked.umd.js"));
const Chunk = require(path.join(ROOT, "ui/mdchunk.js"));
const Mdx = require(path.join(ROOT, "ui/mdx.js"));

marked.setOptions({ gfm: true, breaks: false });   // plain Markdown, as ui/app.js without the extensions
let mdxOn = true;
const mdx = new Marked({ gfm: true, breaks: false });
mdx.use({ extensions: Mdx.extensions(() => mdxOn) });

let passed = 0, failed = 0;
function ok(name, cond, detail) {
  if (cond) { passed++; return; }
  failed++;
  console.log("FAIL " + name + (detail ? "\n  " + String(detail).replace(/\n/g, "\n  ") : ""));
}

/** Top-level tokens of a whole document, the way app.js collects them (frontmatter first). */
function docTokens(src, whole) {
  const lists = [];
  const parse = s => { const t = mdx.lexer(s); lists.push(t); return mdx.parser(t); };
  const html = Mdx.render(src, parse, { lists, whole, chunk: Chunk });
  return { html, tokens: [].concat(...lists) };
}

/** The data-raw sources of the placeholders in `html`, in order, as [label, raw]. */
function raws(html) {
  const out = [], re = /data-mdx="([a-z]+)" data-raw="([^"]*)"/g;
  let m;
  while ((m = re.exec(html))) out.push([m[1], decodeURIComponent(m[2])]);
  return out;
}

function tiles(name, src, tokens) {
  const joined = tokens.map(t => t.raw).join("");
  ok(name + ": tokens tile the source", joined === src, JSON.stringify(joined.slice(0, 300)));
}

const FM = '---\ntitle: "A: b"\ntags:\n  - WordPress\n  - Open Source\n---\n';
const FM_DOC = FM + "\n# Hello\n";

// ---------- Frontmatter (md and mdx) ----------
for (const on of [false, true]) {
  mdxOn = on;
  const name = "frontmatter (" + (on ? "mdx" : "md") + ")";
  const { html, tokens } = docTokens(FM_DOC, on);
  tiles(name, FM_DOC, tokens);
  ok(name + ": first token is the frontmatter", tokens[0].type === "frontmatter" && tokens[0].raw === FM, JSON.stringify(tokens[0]));
  const r = raws(html);
  ok(name + ": one placeholder with the exact block", r.length === 1 && r[0][0] === "frontmatter" && r[0][1] === FM.slice(0, -1), JSON.stringify(r));
  ok(name + ": no <hr> or list from the YAML", !/<hr|<li/.test(html), html);
  ok(name + ": the heading still renders", /<h1[^>]*>Hello<\/h1>/.test(html), html);
}
ok("frontmatter: the card rows", JSON.stringify(Mdx.parseFrontmatter(FM.slice(0, -1))) ===
  JSON.stringify([{ key: "title", value: "A: b", list: [] }, { key: "tags", value: "", list: ["WordPress", "Open Source"] }]),
  JSON.stringify(Mdx.parseFrontmatter(FM.slice(0, -1))));
ok("frontmatter: inline list", JSON.stringify(Mdx.parseFrontmatter("---\nk: [a, 'b c']\n---")) === JSON.stringify([{ key: "k", value: "", list: ["a", "b c"] }]));
ok("frontmatter: fancy YAML falls back to raw", Mdx.parseFrontmatter("---\nk:\n  nested: map\n  - x\n---") === null ||
  Mdx.parseFrontmatter("---\n? complex\n---") === null);
ok("frontmatter: only at the very start", Mdx.frontmatterLength("\n" + FM_DOC) === 0 && Mdx.frontmatterLength("x\n" + FM_DOC) === 0);
ok("frontmatter: a lone rule is not frontmatter", Mdx.frontmatterLength("---\n\ntext\n") === 0);
ok("frontmatter: closing line at the end of the file", Mdx.frontmatterLength("---\na: 1\n---") === "---\na: 1\n---".length);

// ---------- MDX constructs ----------
mdxOn = true;
const CASES = [
  {
    name: "nested JSX with blank lines and a fence holding </Tag>",
    src: '<Tabs>\n<Tab title="a">\n\nInner **md**\n\n\n```html\n</Tabs>\n</Tab>\n```\n\n</Tab>\n</Tabs>\n\nAfter\n',
    want: [["jsx", '<Tabs>\n<Tab title="a">\n\nInner **md**\n\n\n```html\n</Tabs>\n</Tab>\n```\n\n</Tab>\n</Tabs>']],
    html: /<p>After<\/p>/,
  },
  {
    name: "comment expression with an apostrophe",
    src: "{/* don't */}\n\nText {/* don't */} more\n",
    want: [["expression", "{/* don't */}"], ["inline", "{/* don't */}"]],
    html: /Text <span[^>]*><\/span> more/,
  },
  {
    name: "escaped braces stay text",
    src: "Say \\{x\\} here\n",
    want: [],
    html: /<p>Say \{x\} here<\/p>/,
  },
  {
    name: "{x} in a code fence and a code span stays code",
    src: "```js\nconst a = {x};\n<Tag>\n```\n\nand `{x}` too\n",
    want: [],
    html: /<code class="language-js">const a = \{x\};\n&lt;Tag&gt;\n<\/code>[\s\S]*<code>\{x\}<\/code>/,
  },
  {
    name: "multi-line JSX in a blockquote",
    src: '> <Note type="tip">\n> one\n> two\n> </Note>\n\nafter\n',
    want: [["jsx", '<Note type="tip">\none\ntwo\n</Note>']],
    html: /<blockquote>\s*<div data-mdx="jsx"[\s\S]*<\/blockquote>\s*<p>after<\/p>/,
  },
  {
    name: "ESM, expressions, comments and inline JSX",
    src: "import { Chart } from './chart'\nimport X from \"x\"\n\nexport const meta = {\n  a: 1,\n\n  b: 2,\n}\n\n<!-- note\n\nmore -->\n\n{meta.a}\n\nA <Badge color=\"green\">new</Badge> chip and <br/> and {meta.b}.\n",
    want: [["esm", "import { Chart } from './chart'\nimport X from \"x\""], ["esm", "export const meta = {\n  a: 1,\n\n  b: 2,\n}"],
      ["comment", "<!-- note\n\nmore -->"], ["expression", "{meta.a}"],
      ["inline", '<Badge color="green">new</Badge>'], ["inline", "<br/>"], ["inline", "{meta.b}"]],
    html: /A <span[^>]*><\/span> chip/,
  },
  {
    name: "a list item holding JSX",
    src: "- item\n\n  <Card>\n  x\n  </Card>\n- next\n",
    want: [["jsx", "<Card>\nx\n</Card>"]],
    html: /<li><p>next<\/p>/,
  },
];
for (const c of CASES) {
  const { html, tokens } = docTokens(c.src, true);
  tiles(c.name, c.src, tokens);
  const got = raws(html);
  ok(c.name + ": placeholders", JSON.stringify(got) === JSON.stringify(c.want), "got  " + JSON.stringify(got) + "\nwant " + JSON.stringify(c.want));
  ok(c.name + ": html", c.html.test(html), html);
}

// Frontmatter plus MDX: the frontmatter is not mistaken for anything else and the body still tiles.
{
  const src = FM + "\nimport A from 'a'\n\n<A>\n\nx\n\n</A>\n";
  const { html, tokens } = docTokens(src, true);
  tiles("frontmatter + MDX", src, tokens);
  ok("frontmatter + MDX: placeholders", JSON.stringify(raws(html).map(r => r[0])) === '["frontmatter","esm","jsx"]', JSON.stringify(raws(html)));
}

// ---------- A long MDX document: parsed whole ----------
{
  const para = i => "Paragraph " + i + " with some *text* and `code` to fill the line out a little.\n\n";
  let head = "", tail = "";
  for (let i = 0; head.length < 6000; i++) head += para(i);
  for (let i = 0; tail.length < 4000; i++) tail += para(1000 + i);
  const jsx = "<Steps>\n<Step>\n\nFirst step\n\n\n\nStill the first step\n\n</Step>\n\n\n<Step>\n\nSecond\n\n</Step>\n</Steps>";
  const src = head + jsx + "\n\n" + tail;
  ok("long MDX: over 8 KB", src.length > Chunk.MIN_LENGTH, src.length);
  const { html, tokens } = docTokens(src, true);
  tiles("long MDX", src, tokens);
  const r = raws(html);
  ok("long MDX: the JSX block is one placeholder", r.length === 1 && r[0][0] === "jsx" && r[0][1] === jsx, JSON.stringify(r).slice(0, 300));
  // Why MDX is parsed whole: the chunker would cut inside the JSX block, at one of its blank lines.
  const parts = Chunk.split(src, 200);
  const start = src.indexOf(jsx), end = start + jsx.length;
  let cut = 0, cutsInside = 0;
  for (const p of parts || []) { cut += p.length; if (cut > start && cut < end) cutsInside++; }
  ok("long MDX: the chunker alone would cut inside the JSX block", cutsInside > 0, "cuts inside: " + cutsInside);
}

// ---------- Extensions off: plain Markdown is untouched ----------
mdxOn = false;
const plainDocs = [
  "a {x} b <Tag>c</Tag> d\n\n<div>\n\nhtml\n\n</div>\n\nimport x from 'y'\n\n{expr}\n\n<!-- c -->\n",
  fs.readFileSync(path.join(ROOT, "sample.md"), "utf8"),
  fs.readFileSync(path.join(ROOT, "README.md"), "utf8"),
];
plainDocs.forEach((src, i) => {
  ok("extensions off: same HTML as plain marked (" + i + ")", mdx.parse(src) === marked.parse(src));
  ok("extensions off: same tokens as plain marked (" + i + ")",
    JSON.stringify(mdx.lexer(src).map(t => t.raw)) === JSON.stringify(marked.lexer(src).map(t => t.raw)));
});
// A Markdown document with frontmatter still takes the chunked parse for its body, with the same result.
{
  let body = "";
  for (let i = 0; body.length < 12000; i++) body += "## H" + i + "\n\nText " + i + " here.\n\n- a\n- b\n\n";
  const src = FM + "\n" + body;
  const chunked = Mdx.render(src, s => mdx.parse(s), { chunk: Chunk });
  const whole = Mdx.render(src, s => mdx.parse(s), { whole: true });
  ok("md with frontmatter: chunked body equals the whole parse", chunked === whole);
  ok("md with frontmatter: the body is cut into chunks", (Chunk.split(src.slice(FM.length), Chunk.TARGET) || []).length > 1);
}

console.log(passed + " passed, " + failed + " failed");
process.exit(failed ? 1 : 0);
