// Fetches the Notes collection at build time and writes a static page to dist/.
import { mkdir, writeFile } from "node:fs/promises";

const api = process.env.EXTATIC_API_URL;
const key = process.env.EXTATIC_BUILD_KEY;
if (!api || !key) throw new Error("EXTATIC_API_URL and EXTATIC_BUILD_KEY must be set");

const notes = [];
for (let page = 1; ; page++) {
  const res = await fetch(`${api}/collections/notes/items?page=${page}&page_size=100&sort=created_at`, {
    headers: { "X-Extatic-Secret-Key": key },
  });
  if (!res.ok) throw new Error(`Extatic ${res.status}: ${await res.text()}`);
  const body = await res.json();
  notes.push(...body.items);
  if (notes.length >= body.total || body.items.length === 0) break;
}

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const fmt = (iso) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

const list = notes.length
  ? notes
      .map(
        (n) => `      <li class="note">
        <h2>${esc(n.data.title)}</h2>
        <p>${esc(n.data.body)}</p>
        <time datetime="${esc(n.created_at)}">${esc(fmt(n.created_at))}</time>
      </li>`
      )
      .join("\n")
  : `      <li class="empty">No notes yet.</li>`;

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Notes</title>
  <style>
    :root { color-scheme: light dark; --fg: #1d1d1f; --muted: #6e6e73; --bg: #fafaf7; --card: #fff; --line: #e5e5e0; }
    @media (prefers-color-scheme: dark) { :root { --fg: #f2f2f0; --muted: #a1a1a6; --bg: #161616; --card: #1f1f1f; --line: #2c2c2c; } }
    * { box-sizing: border-box; }
    body { margin: 0; font: 16px/1.55 system-ui, -apple-system, "Segoe UI", sans-serif; color: var(--fg); background: var(--bg); }
    main { max-width: 40rem; margin: 0 auto; padding: 3rem 1.25rem; }
    header h1 { margin: 0 0 .25rem; font-size: 2rem; letter-spacing: -.01em; }
    header p { margin: 0 0 2rem; color: var(--muted); }
    ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 1rem; }
    .note { background: var(--card); border: 1px solid var(--line); border-radius: 10px; padding: 1.25rem 1.5rem; }
    .note h2 { margin: 0 0 .4rem; font-size: 1.15rem; }
    .note p { margin: 0 0 .75rem; white-space: pre-wrap; }
    .note time, .empty { color: var(--muted); font-size: .85rem; }
  </style>
</head>
<body>
  <main>
    <header>
      <h1>Notes</h1>
      <p>${notes.length} note${notes.length === 1 ? "" : "s"}</p>
    </header>
    <ul>
${list}
    </ul>
  </main>
</body>
</html>
`;

await mkdir("dist", { recursive: true });
await writeFile("dist/index.html", html);
await writeFile("dist/.nojekyll", "");
console.log(`Wrote dist/index.html with ${notes.length} notes`);
