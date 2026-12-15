// Draws every card in the profile README as an animated SVG, in light and dark.
//
//   node scripts/render.mjs
//
// Reads config.json, stats.json and assets/grid.json, writes cards/*.svg.
// No dependencies. Every number on the cards comes from stats.json, which
// scripts/fetch-stats.mjs fills from the GitHub API.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const config = JSON.parse(readFileSync(join(ROOT, "config.json"), "utf8"));
const stats = JSON.parse(readFileSync(join(ROOT, "stats.json"), "utf8"));
const grid = JSON.parse(readFileSync(join(ROOT, "assets", "grid.json"), "utf8"));

const W = 880;
const MONO = "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace";
const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

const THEMES = {
  dark: {
    bg: "#0d1117", panel: "#161b22", stroke: "#21262d",
    text: "#e6edf3", dim: "#8b949e", faint: "#30363d",
    accent: "#39d353", accent2: "#58a6ff", empty: "#1b222b",
  },
  light: {
    bg: "#ffffff", panel: "#f6f8fa", stroke: "#d8dee4",
    text: "#1f2328", dim: "#59636e", faint: "#d0d7de",
    accent: "#1a7f37", accent2: "#0965d9", empty: "#eaeef2",
  },
};

const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// ---------------------------------------------------------------- primitives

function square(x, y, size, fill, opacity, delay, dur, rx = 1.6) {
  return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${size.toFixed(1)}" height="${size.toFixed(1)}" rx="${rx}" fill="${fill}" fill-opacity="${opacity}" style="animation:build ${dur}s linear ${delay.toFixed(2)}s infinite both"/>`;
}

function line(x, y, text, opts = {}) {
  const { fill = "#000", size = 15, font = MONO, weight = 400, delay = null, dur = 10, anchor = "start", spacing = null } = opts;
  const anim = delay === null ? "" : ` style="animation:type ${dur}s linear ${delay.toFixed(2)}s infinite both"`;
  const ls = spacing === null ? "" : ` letter-spacing="${spacing}"`;
  return `<text x="${x}" y="${y}" font-family="${font}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}"${ls}${anim}>${esc(text)}</text>`;
}

function card(theme, name, height, body, css = "") {
  const t = THEMES[theme];
  const h = height + 10;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${h}" viewBox="0 0 ${W} ${h}" role="img" aria-label="${esc(name)}">
<style>
  @keyframes build { 0%{opacity:0;transform:scale(.15)} 5%{opacity:1;transform:scale(1)} 88%{opacity:1;transform:scale(1)} 100%{opacity:0;transform:scale(.15)} }
  @keyframes type { 0%{opacity:0;transform:translateX(-5px)} 7%{opacity:1;transform:translateX(0)} 88%{opacity:1;transform:translateX(0)} 100%{opacity:0;transform:translateX(-5px)} }
  @keyframes grow { 0%{transform:scaleY(0)} 8%{transform:scaleY(1)} 88%{transform:scaleY(1)} 100%{transform:scaleY(0)} }
  @keyframes draw { 0%{stroke-dashoffset:var(--len)} 10%{stroke-dashoffset:0} 88%{stroke-dashoffset:0} 100%{stroke-dashoffset:var(--len)} }
  @keyframes noise { 0%{opacity:.45} 26%{opacity:.45} 34%{opacity:0} 100%{opacity:0} }
  @keyframes wash { 0%{opacity:.06} 10%{opacity:.10} 88%{opacity:.10} 100%{opacity:.06} }
  text, rect { transform-box: fill-box; transform-origin: center; }
  ${css}
  @media (prefers-reduced-motion: reduce) { * { animation: none !important; } }
</style>
<rect x="0" y="0" width="${W}" height="${h}" fill="${t.bg}"/>
<rect x="0.5" y="5.5" width="${W - 1}" height="${height - 1}" rx="12" fill="${t.panel}" stroke="${t.stroke}"/>
${body}
</svg>`;
  writeFileSync(join(ROOT, "cards", `${name}-${theme}.svg`), svg);
  return { name, height: h };
}

// -------------------------------------------------------------- 5x7 letters

const FONT = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
};

function wordWidth(word, pitch) {
  return word.length * 7 * pitch - 2 * pitch;
}

function drawWord(word, x0, y0, pitch, fill, dur, delayBase) {
  let out = "";
  let col = 0;
  for (const ch of word.toUpperCase()) {
    const glyph = FONT[ch];
    if (glyph) {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 5; c++) {
          if (glyph[r][c] === "1") {
            const d = delayBase + col * 0.012;
            out += square(x0 + (col + c) * pitch, y0 + r * pitch, pitch * 0.72, fill, 1, d, dur, 1.5);
          }
        }
      }
    }
    col += 7;
  }
  return out;
}

// ------------------------------------------------------------------- cards

function header(theme) {
  const t = THEMES[theme];
  const D = 11;
  const pitch = 5;
  const photoSize = 40 * pitch;
  const body = [];

  // portrait
  // On the dark card the portrait gets its own light panel and the light theme's
  // ink, so the face reads the way it does in light mode instead of glowing.
  const portraitInk = theme === "dark" ? THEMES.light.accent : t.accent;
  if (theme === "dark") {
    const pw = 39 * pitch + (pitch - 0.7);
    body.push(`<rect x="${32 - 6}" y="${43 - 6}" width="${(pw + 12).toFixed(1)}" height="${(pw + 12).toFixed(1)}" rx="10" fill="${THEMES.light.panel}"/>`);
  }
  for (let y = 0; y < 40; y++) {
    for (let x = 0; x < 40; x++) {
      const v = grid[y][x];
      if (v <= 0.02) continue;
      const delay = 0.02 * (x + y) + (Math.abs(x - 20) + Math.abs(y - 20)) * 0.004;
      body.push(square(32 + x * pitch, 43 + y * pitch, pitch - 0.7, portraitInk, Math.max(0.05, Math.pow(v, 0.8)), delay, D, 1));
    }
  }

  // name, spelled in squares
  const words = String(config.nameSquares || config.name.toUpperCase()).split(" ");
  const np = 9;
  const widest = Math.max(...words.map((w) => wordWidth(w, np)));
  const nx = 32 + photoSize + ((W - 32 - photoSize - 32 - widest) / 2);
  let ny = 40;
  let colIndex = 0;
  const nameBlock = [];
  for (const word of words) {
    nameBlock.push(drawWord(word, nx, ny, np, t.accent, D, D * 0.3 + colIndex * 0.012));
    colIndex += word.length + 1;
    ny += 7 * np + 12;
  }

  // static noise the name resolves out of
  let seed = 20261215;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  const noise = [];
  const blockH = words.length * 7 * np + (words.length - 1) * 14;
  for (let i = 0; i < 150; i++) {
    const gx = Math.floor(rnd() * (widest / np));
    const gy = Math.floor(rnd() * (blockH / np));
    const level = 0.12 + rnd() * 0.4;
    noise.push(
      `<rect x="${(nx + gx * np).toFixed(1)}" y="${(ny - blockH - 12 + gy * np).toFixed(1)}" width="${(np * 0.78).toFixed(1)}" height="${(np * 0.78).toFixed(1)}" rx="1.5" fill="${t.accent}" opacity="0" fill-opacity="${level.toFixed(2)}" style="animation:noise ${D}s linear 0s infinite both"/>`
    );
  }

  const tagY = 40 + words.length * (7 * np + 12) + 26;
  body.push(line(nx, tagY, config.tagline, { fill: t.text, size: 17, font: SANS, weight: 500, delay: D * 0.62, dur: D }));
  body.push(line(nx, tagY + 26, config.tagline2, { fill: t.dim, size: 14, delay: D * 0.68, dur: D }));

  return card(theme, "header", tagY + 46, [...noise, ...body, ...nameBlock].join("\n"));
}

function about(theme) {
  const t = THEMES[theme];
  const D = 12;
  const body = [];
  const x = 44;
  let y = 56;
  body.push(line(x, y, `$ git log --author="${config.name.split(" ")[0]}" --oneline`, { fill: t.dim, size: 14, delay: 0.1, dur: D }));
  y += 30;
  const startY = y;

  const lines = config.about;
  lines.forEach((text, i) => {
    const delay = 0.45 + i * 0.28;
    body.push(
      `<circle cx="${x + 5}" cy="${y - 5}" r="3.2" fill="${t.accent}" fill-opacity="0.9" style="animation:build ${D}s linear ${delay}s infinite both"/>`
    );
    body.push(line(x + 24, y, text, { fill: t.text, size: 14.5, delay, dur: D }));
    y += 34;
  });

  // the branch line, drawn down through the commits
  const len = y - 34 - startY + 12;
  body.push(
    `<line x1="${x + 5}" y1="${startY - 5}" x2="${x + 5}" y2="${startY - 5 + len}" stroke="${t.accent}" stroke-opacity="0.45" stroke-width="1.5" stroke-dasharray="${len}" style="--len:${len};animation:draw ${D}s linear 0.2s infinite both"/>`
  );
  body.push(line(x + 24, y + 6, "(main)", { fill: t.accent, size: 13.5, delay: 0.45 + lines.length * 0.28, dur: D }));

  return card(theme, "about", y + 30, body.join("\n"));
}

function project(theme, p, i) {
  const t = THEMES[theme];
  const D = 10;
  const body = [];
  const idx = String(i + 1).padStart(2, "0");

  body.push(line(36, 50, idx, { fill: t.faint, size: 13, delay: 0.05, dur: D }));
  body.push(line(72, 46, p.name, { fill: t.text, size: 19, font: SANS, weight: 600, delay: 0.12, dur: D }));

  // description, wrapped by hand at a width that fits the card
  const maxChars = 96;
  const words = p.line.split(" ");
  const rows = [];
  let cur = "";
  for (const w of words) {
    if ((cur + " " + w).trim().length > maxChars && cur) {
      rows.push(cur);
      cur = w;
    } else {
      cur = (cur + " " + w).trim();
    }
  }
  if (cur) rows.push(cur);
  rows.slice(0, 2).forEach((r, k) => {
    body.push(line(72, 72 + k * 22, r, { fill: t.dim, size: 13.5, delay: 0.24 + k * 0.06, dur: D }));
  });

  body.push(line(72, 72 + rows.slice(0, 2).length * 22 + 6, p.meta, { fill: t.accent, size: 12, delay: 0.4, dur: D }));

  // a few squares in the corner, so the card belongs to the same family
  for (let k = 0; k < 5; k++) {
    body.push(square(W - 60 + (k % 2) * 12, 34 + Math.floor(k / 2) * 12, 8, t.accent, 0.15 + k * 0.12, 0.2 + k * 0.05, D, 1.5));
  }

  const h = 72 + rows.slice(0, 2).length * 22 + 6 + 18;
  return card(theme, `project-${i + 1}`, Math.max(h, 132), body.join("\n"));
}

function stack(theme) {
  const t = THEMES[theme];
  const D = 11;
  const body = [];
  body.push(line(36, 42, "stack", { fill: t.dim, size: 13, delay: 0.05, dur: D }));

  let y = 74;
  let k = 0;
  for (const group of config.stack) {
    body.push(line(36, y + 14, group.group, { fill: t.faint, size: 12, delay: 0.1, dur: D }));
    let x = 140;
    for (const item of group.items) {
      const w = item.length * 7.6 + 22;
      body.push(
        `<rect x="${x}" y="${y - 4}" width="${w.toFixed(1)}" height="26" rx="6" fill="${t.accent}" fill-opacity="0.10" stroke="${t.accent}" stroke-opacity="0.35" style="animation:wash ${D}s linear ${(0.2 + k * 0.05).toFixed(2)}s infinite both"/>`
      );
      body.push(line(x + 11, y + 14, item, { fill: t.text, size: 13, delay: 0.24 + k * 0.05, dur: D }));
      x += w + 10;
      k++;
    }
    y += 44;
  }

  return card(theme, "stack", y + 6, body.join("\n"));
}

function statsCard(theme) {
  const t = THEMES[theme];
  const D = 11;
  const body = [];
  const items = [
    { n: stats.commits, label: "commits", note: "public, since Feb 2025" },
    { n: stats.public_repos, label: "repositories", note: "public" },
    { n: stats.pull_requests, label: "pull requests", note: "opened" },
    { n: stats.contributions, label: "contributions", note: "last 12 months" },
  ];
  const max = Math.max(...items.map((i) => i.n));
  const colW = (W - 72) / items.length;
  const baseY = 206;

  items.forEach((item, i) => {
    const cx = 36 + colW * i + colW / 2;
    const h = 20 + 118 * Math.pow(item.n / max, 0.75);
    const cols = 3;
    const s = 9;
    const gap = 3;
    const blockW = cols * (s + gap) - gap;
    const rowsCount = Math.max(1, Math.round(h / (s + gap)));
    let idx = 0;
    for (let r = 0; r < rowsCount; r++) {
      for (let c = 0; c < cols; c++) {
        const delay = 0.15 + (rowsCount - r) * 0.035 + i * 0.06;
        body.push(
          square(cx - blockW / 2 + c * (s + gap), baseY - (r + 1) * (s + gap) + gap, s, t.accent, 0.35 + 0.65 * (r / rowsCount), delay, D, 1.5)
        );
        idx++;
      }
    }
    body.push(line(cx, baseY + 34, String(item.n), { fill: t.text, size: 26, font: SANS, weight: 600, anchor: "middle", delay: 0.5 + i * 0.06, dur: D }));
    body.push(line(cx, baseY + 56, item.label, { fill: t.dim, size: 13, anchor: "middle", delay: 0.58 + i * 0.06, dur: D }));
    body.push(line(cx, baseY + 74, item.note, { fill: t.dim, size: 11.5, anchor: "middle", delay: 0.64 + i * 0.06, dur: D }));
  });

  body.push(line(36, 34, "this account, today", { fill: t.dim, size: 13, delay: 0.05, dur: D }));
  return card(theme, "stats", 320, body.join("\n"));
}

function languagesCard(theme) {
  const t = THEMES[theme];
  const D = 12;
  const body = [];
  const entries = Object.entries(stats.languages).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((s, [, v]) => s + v, 0);

  // largest remainder, so the squares add up to exactly 100
  const exact = entries.map(([k, v]) => ({ k, share: (v / total) * 100 }));
  const floors = exact.map((e) => ({ ...e, n: Math.floor(e.share), rem: e.share - Math.floor(e.share) }));
  let left = 100 - floors.reduce((s, e) => s + e.n, 0);
  const byRem = [...floors].sort((a, b) => b.rem - a.rem);
  for (let i = 0; i < left; i++) byRem[i % byRem.length].n++;

  const cells = [];
  floors.forEach((e) => {
    for (let i = 0; i < e.n; i++) cells.push(e.k);
  });

  const cols = 10;
  const s = 11;
  const gap = 3;
  const x0 = 40;
  const y0 = 46;
  cells.forEach((k, i) => {
    const c = i % cols;
    const r = Math.floor(i / cols);
    const primary = k === floors[0].k;
    const delay = 0.1 + i * 0.006;
    body.push(
      square(x0 + c * (s + gap), y0 + r * (s + gap), s, primary ? t.accent : t.accent2, primary ? 0.95 : 0.55, delay, D, 1.5)
    );
  });

  // legend
  const lx = x0 + cols * (s + gap) + 44;
  let ly = y0 + 16;
  floors.slice(0, 6).forEach((e, i) => {
    const pct = ((e.n)).toFixed(1).replace(/\.0$/, "");
    body.push(square(lx, ly - 9, 9, i === 0 ? t.accent : t.accent2, i === 0 ? 0.95 : 0.55, 0.5 + i * 0.05, D, 1.5));
    body.push(line(lx + 18, ly, e.k, { fill: t.text, size: 13.5, delay: 0.55 + i * 0.05, dur: D }));
    body.push(line(W - 40, ly, `${pct}%`, { fill: t.dim, size: 13.5, anchor: "end", delay: 0.6 + i * 0.05, dur: D }));
    ly += 26;
  });

  body.push(line(x0, y0 + 10 * (s + gap) + 30, "share of bytes across his public repos", { fill: t.dim, size: 12, delay: 0.8, dur: D }));
  return card(theme, "languages", y0 + 10 * (s + gap) + 46, body.join("\n"));
}

function links(theme) {
  const t = THEMES[theme];
  const D = 9;
  const body = [];
  const n = config.links.length;
  const gap = 12;
  const bw = (W - 72 - gap * (n - 1)) / n;

  config.links.forEach((link, i) => {
    const x = 36 + i * (bw + gap);
    body.push(
      `<rect x="${x.toFixed(1)}" y="30" width="${bw.toFixed(1)}" height="44" rx="8" fill="${t.accent}" fill-opacity="0.10" stroke="${t.accent}" stroke-opacity="0.4" style="animation:wash ${D}s linear ${(0.15 + i * 0.08).toFixed(2)}s infinite both"/>`
    );
    body.push(line(x + bw / 2, 58, link.label, { fill: t.text, size: 13.5, anchor: "middle", delay: 0.3 + i * 0.08, dur: D }));
  });

  return card(theme, "links", 104, body.join("\n"));
}

function footer(theme) {
  const t = THEMES[theme];
  const D = 10;
  const body = [];
  body.push(line(36, 58, config.footer.command, { fill: t.text, size: 14, delay: 0.1, dur: D }));

  const n = 30;
  const s = 8;
  const gap = 3;
  const startX = 36 + config.footer.command.length * 8.4 + 26;
  for (let i = 0; i < n; i++) {
    const delay = 0.3 + i * 0.035;
    body.push(square(startX + i * (s + gap), 46, s, t.accent, i < n - 1 ? 0.9 : 0.45, delay, D, 1.5));
  }
  body.push(line(W - 36, 58, config.footer.done, { fill: t.dim, size: 13, anchor: "end", delay: 0.3 + n * 0.035, dur: D }));
  return card(theme, "footer", 90, body.join("\n"));
}

// ------------------------------------------------------------------- build

mkdirSync(join(ROOT, "cards"), { recursive: true });
const made = [];
for (const theme of ["dark", "light"]) {
  made.push(header(theme));
  made.push(about(theme));
  config.projects.forEach((p, i) => made.push(project(theme, p, i)));
  made.push(stack(theme));
  made.push(statsCard(theme));
  made.push(languagesCard(theme));
  made.push(links(theme));
  made.push(footer(theme));
}
const heights = {};
for (const m of made) heights[m.name] = m.height;
writeFileSync(join(ROOT, "cards", "sizes.json"), JSON.stringify(heights, null, 2));

// ------------------------------------------------------------------ README

function picture(name, alt, link) {
  const block = `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="cards/${name}-dark.svg">
  <img src="cards/${name}-light.svg" alt="${esc(alt)}" width="880">
</picture>`;
  return link ? `<a href="${link}">\n${block}\n</a>` : block;
}

const readme = [];
readme.push(picture("header", `${config.name}, ${config.tagline}`));
readme.push(picture("about", `About ${config.name}`));
config.projects.forEach((p, i) => {
  readme.push(picture(`project-${i + 1}`, p.name, p.url));
});
readme.push(picture("stack", "The stack"));
readme.push(picture("stats", "Commits, repositories, pull requests, contributions"));
readme.push(picture("languages", "Languages by bytes"));
readme.push(picture("links", "Links"));
readme.push(picture("footer", config.footer.done));
// README.md is hand-written now: the profile README is edited by hand and this
// script only owns the cards. Leaving it unwritten keeps the workflow from
// replacing the hand-written README on every run.
// writeFileSync(join(ROOT, "README.md"), readme.join("\n\n") + "\n");

console.log(`rendered ${made.length} cards for ${config.name}`);
