// Zero-dependency daily updater for Familiar-themed Quest log SVGs.
// Fetches public GitHub contribution calendar for LOGIN, regenerates
// assets/familiar-quest-{dark,light}.svg, and updates the Quest log alt text
// in README.md without touching any other manual edits.

import fs from 'node:fs';
import path from 'node:path';

const LOGIN = 'Fhixx';
const CREATURE = 'Fennel';
const OWNER_NAME = 'Taufik Nur Hidayah';
const ROOT = process.cwd();
const ASSETS_DIR = path.join(ROOT, 'assets');
const README_PATH = path.join(ROOT, 'README.md');

const SANS = "'Helvetica Neue', Helvetica, Arial, 'Segoe UI', ui-sans-serif, -apple-system, sans-serif";
const MONO = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
const REDUCED = `@media (prefers-reduced-motion: reduce) { * { animation: none !important; } }`;

const STAGES = [
  { name: 'Egg', level: 1, from: 0 },
  { name: 'Hatchling', level: 2, from: 1 },
  { name: 'Young', level: 3, from: 150 },
  { name: 'Grown', level: 4, from: 600 },
  { name: 'Elder', level: 5, from: 2000 },
];

const THEMES = {
  dark: {
    card: '#12142f',
    well: '#1d2047',
    wellInner: '#141736',
    line: '#343874',
    lineHi: '#4a5096',
    ink: '#f6f1ff',
    soft: '#cfc9ea',
    hi: '#ffd766',
    tealHi: '#4de2d8',
    shadow: '#090b1f',
    badgeBg: '#23275a',
    fly: '#ffe98a',
    heart: '#ff6b81',
    crownOut: '#241504',
    tiles: [
      { top: '#212550', main: '#1a1d42', bot: '#121431' },
      { top: '#318f66', main: '#1f6448', bot: '#144431' },
      { top: '#43bf7e', main: '#2a905c', bot: '#1c633f' },
      { top: '#6ff082', main: '#39d353', bot: '#218c34' },
      { top: '#fff08a', main: '#ffd766', bot: '#c48f18' },
    ],
  },
  light: {
    card: '#fbf9ef',
    well: '#efeada',
    wellInner: '#e6e0cc',
    line: '#ddd5bd',
    lineHi: '#c8be9f',
    ink: '#17342f',
    soft: '#33524b',
    hi: '#b4541c',
    tealHi: '#00b4ab',
    shadow: '#d5cdb2',
    badgeBg: '#e7e0cb',
    fly: '#f29a1f',
    heart: '#e04f6b',
    crownOut: '#3d2208',
    tiles: [
      { top: '#eae4d2', main: '#dfd8c2', bot: '#cbc2a8' },
      { top: '#b7f0bf', main: '#9be9a8', bot: '#73c782' },
      { top: '#6ee08c', main: '#40c463', bot: '#2ea04b' },
      { top: '#46c768', main: '#30a14e', bot: '#1f7035' },
      { top: '#ffe47a', main: '#f2b824', bot: '#b8820b' },
    ],
  },
};

const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmtDate = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
};

async function fetchDays() {
  const url = `https://github.com/users/${encodeURIComponent(LOGIN)}/contributions`;
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'readme-quest-updater',
      Accept: 'text/html',
    },
  });
  if (!res.ok) throw new Error(`Failed to fetch contributions: HTTP ${res.status}`);
  const html = await res.text();

  const tips = new Map();
  const tipRe = /<tool-tip[^>]*for="([^"]+)"[^>]*>([^<]+)<\/tool-tip>/g;
  let m;
  while ((m = tipRe.exec(html))) {
    const txt = m[2].trim();
    const c = /^(\d+) contribution/.exec(txt);
    tips.set(m[1], c ? Number(c[1]) : 0);
  }

  const days = [];
  const tdRe = /<td[^>]*data-date="(\d{4}-\d{2}-\d{2})"[^>]*id="([^"]+)"[^>]*data-level="(\d)"[^>]*>/g;
  while ((m = tdRe.exec(html))) {
    days.push({ date: m[1], count: tips.get(m[2]) ?? 0, level: Number(m[3]) });
  }
  days.sort((a, b) => a.date.localeCompare(b.date));

  if (days.length < 300) {
    throw new Error(`Parsed only ${days.length} days from GitHub contributions HTML — aborting to keep existing SVGs safe.`);
  }
  return days;
}

function bevelTile(x, y, s, palette, cls = '', style = '') {
  const b = Math.max(2, Math.round(s * 0.18));
  return `<g${cls ? ` class="${cls}"` : ''}${style ? ` style="${style}"` : ''}>`
    + `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="${palette.bot}"/>`
    + `<rect x="${x}" y="${y}" width="${s}" height="${s - b}" fill="${palette.main}"/>`
    + `<rect x="${x}" y="${y}" width="${s}" height="${b}" fill="${palette.top}"/>`
    + `<rect x="${x}" y="${y}" width="${b}" height="${s - b}" fill="${palette.top}" fill-opacity="0.45"/>`
    + `</g>`;
}

function pixelStar(cx, cy, u, color, cls = '', style = '') {
  const d = `M${cx} ${cy - 2 * u}h${u}v${u}h-${u}z`
    + `M${cx - u} ${cy - u}h${3 * u}v${u}h-${3 * u}z`
    + `M${cx - 2 * u} ${cy}h${5 * u}v${u}h-${5 * u}z`
    + `M${cx - u} ${cy + u}h${3 * u}v${u}h-${3 * u}z`
    + `M${cx} ${cy + 2 * u}h${u}v${u}h-${u}z`;
  return `<path d="${d}" fill="${color}"${cls ? ` class="${cls}"` : ''}${style ? ` style="${style}"` : ''}/>`;
}

function pixelHeart(x, y, u, color) {
  const rows = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
  let d = '';
  rows.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      if (row[c] === 'X') d += `M${x + c * u} ${y + r * u}h${u}v${u}h-${u}z`;
    }
  });
  return `<path d="${d}" fill="${color}"/>`;
}

function pixelCrown(x, y, u, color, outline) {
  const rows = ['O...O...O', 'OX.OXO.XO', 'OXXOXOXXO', 'OXXXXXXXO', '.OOOOOOO.'];
  let dFill = '';
  let dOut = '';
  rows.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      if (row[c] === 'X') dFill += `M${x + c * u} ${y + r * u}h${u}v${u}h-${u}z`;
      else if (row[c] === 'O') dOut += `M${x + c * u} ${y + r * u}h${u}v${u}h-${u}z`;
    }
  });
  return `<path d="${dOut}" fill="${outline}"/><path d="${dFill}" fill="${color}"/>`;
}

function hudPill(x, y, w, h, label, value, c, accent) {
  return `<g>`
    + `<rect x="${x}" y="${y + 3}" width="${w}" height="${h}" rx="6" fill="${c.shadow}"/>`
    + `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${c.badgeBg}" stroke="${c.line}" stroke-width="2"/>`
    + `<text x="${x + 14}" y="${y + 20}" font-family="${MONO}" font-size="11" font-weight="700" fill="${c.soft}" letter-spacing="0.8">${esc(label)}</text>`
    + `<text x="${x + 14}" y="${y + 39}" font-family="${SANS}" font-size="16" font-weight="700" fill="${accent}">${esc(value)}</text>`
    + `</g>`;
}

function computeStats(days) {
  const total = days.reduce((s, d) => s + d.count, 0);
  const activeDays = days.filter((d) => d.count > 0).length;
  const restDays = days.length - activeDays;
  let peak = days[0];
  for (const d of days) if (d.count > peak.count) peak = d;

  let longest = 0;
  let run = 0;
  for (const d of days) {
    if (d.count > 0) {
      run++;
      if (run > longest) longest = run;
    } else run = 0;
  }

  const copy = [...days];
  if (copy.length && !copy[copy.length - 1].count) copy.pop();
  let currentStreak = 0;
  while (currentStreak < copy.length && copy[copy.length - 1 - currentStreak].count) currentStreak++;

  const stageIdx = STAGES.reduce((acc, s, i) => (total >= s.from ? i : acc), 0);
  const stage = STAGES[stageIdx];
  const nextStage = STAGES[stageIdx + 1] || null;
  const moodText =
    currentStreak === 0
      ? 'asleep until next push'
      : currentStreak < 3
        ? 'calm'
        : currentStreak < 14
          ? 'happy'
          : 'thriving';

  return { total, activeDays, restDays, peak, longest, currentStreak, stage, nextStage, moodText };
}

function renderQuestSvg(theme, days, stats) {
  const c = THEMES[theme];
  const W = 1200;
  const H = 430;
  const { total, activeDays, restDays, peak, longest, currentStreak, stage, nextStage, moodText } = stats;
  const firstDate = fmtDate(days[0].date);
  const lastDate = fmtDate(days[days.length - 1].date);

  const label = `Quest log contribution map for ${OWNER_NAME} (${LOGIN}). ${total} contributions in the last year across ${activeDays} active days. Peak day: ${fmtDate(peak.date)} with ${peak.count} contributions. Longest streak: ${longest} days.`;

  const css = `
.pop{animation:pop .55s cubic-bezier(.16,1,.3,1) backwards}
.pulse{animation:pulse 2.2s ease-in-out infinite alternate}
.bob{animation:bob 1.5s steps(2,end) infinite alternate}
.twinkle{animation:twinkle 2.8s ease-in-out infinite alternate}
.in{animation:in .7s cubic-bezier(.16,1,.3,1) backwards}
@keyframes pop{from{opacity:0;transform:scale(0.5)}}
@keyframes in{from{opacity:0;transform:translateY(10px)}}
@keyframes pulse{from{opacity:.55}to{opacity:1}}
@keyframes bob{from{transform:translateY(0)}to{transform:translateY(-5px)}}
@keyframes twinkle{from{opacity:.2}to{opacity:1}}
${REDUCED}`;

  const cell = 16;
  const gap = 4;
  const step = cell + gap;
  const cols = 53;
  const gridH = 7 * step - gap;
  const arenaX = 36;
  const arenaY = 124;
  const arenaW = W - 72;
  const arenaH = 216;
  const gridX = arenaX + 46;
  const gridY = arenaY + 48;

  const firstDow = new Date(days[0].date + 'T00:00:00Z').getUTCDay();
  const monthMarkers = [];
  let prevMonth = -1;
  let peakPos = null;
  let peakCol = 41;

  const tilesSvg = [];
  const sparkles = [];

  days.forEach((d, idx) => {
    const offset = firstDow + idx;
    const col = Math.floor(offset / 7);
    const row = offset % 7;
    if (col >= cols) return;
    const x = gridX + col * step;
    const y = gridY + row * step;

    const dt = new Date(d.date + 'T00:00:00Z');
    const m = dt.getUTCMonth();
    const dom = dt.getUTCDate();
    if (m !== prevMonth && dom <= 7) {
      prevMonth = m;
      monthMarkers.push({ col, text: MONTHS[m] });
    }

    const lvl = Math.min(4, Math.max(0, d.level));
    const delay = (0.04 + col * 0.012).toFixed(3);
    const cls = lvl >= 2 ? 'pop pulse' : lvl === 1 ? 'pop' : '';
    const style = lvl > 0 ? `animation-delay:${delay}s;transform-box:fill-box;transform-origin:center` : '';
    tilesSvg.push(bevelTile(x, y, cell, c.tiles[lvl], cls, style));

    if (peak.count > 0 && d.date === peak.date) {
      peakPos = { x, y, col, row };
      peakCol = col;
    } else if (lvl === 3) {
      sparkles.push(pixelStar(x + 8, y + 6, 2, c.hi, 'twinkle', 'animation-delay:0.6s'));
    }
  });

  const weekdays = [
    { row: 1, text: 'Mon' },
    { row: 3, text: 'Wed' },
    { row: 5, text: 'Fri' },
  ];

  const mapIcon = `<g shape-rendering="crispEdges">`
    + `<rect x="44" y="34" width="38" height="38" rx="8" fill="${c.badgeBg}" stroke="${c.line}" stroke-width="2"/>`
    + pixelHeart(49, 41, 4, c.heart)
    + `</g>`;

  let peakOverlay = '';
  if (peakPos) {
    const px = peakPos.x;
    const py = peakPos.y;
    const tipX = Math.max(gridX, Math.min(gridX + cols * step - 80, px - 30));
    const tipY = py >= gridY + 38 ? py - 36 : py + cell + 16;
    peakOverlay = `<g>`
      + `<rect x="${px - 3}" y="${py - 3}" width="${cell + 6}" height="${cell + 6}" fill="none" stroke="${c.hi}" stroke-width="2" class="pulse"/>`
      + `<g class="bob" shape-rendering="crispEdges">${pixelCrown(px - 1, py - 14, 2, c.hi, c.crownOut)}</g>`
      + `<g class="in" style="animation-delay:0.8s">`
      + `<rect x="${tipX}" y="${tipY}" width="76" height="19" rx="5" fill="${c.card}" stroke="${c.hi}" stroke-width="1.5"/>`
      + `<text x="${tipX + 38}" y="${tipY + 13}" font-family="${MONO}" font-size="10" font-weight="700" fill="${c.hi}" text-anchor="middle">★ ${peak.count} XP</text>`
      + `</g></g>`;
  }

  const fCol1 = Math.min(cols - 2, Math.max(2, peakCol));
  const fCol2 = Math.min(cols - 2, peakCol + 5);
  const fireflies = [
    [gridX + fCol1 * step + 10, gridY - 12, '0.2s'],
    [gridX + fCol2 * step + 4, gridY + gridH + 14, '0.9s'],
    [gridX + 20 * step + 8, gridY + gridH + 14, '1.4s'],
  ]
    .map(([fx, fy, d]) => `<rect x="${fx}" y="${fy}" width="4" height="4" fill="${c.fly}" class="twinkle" style="animation-delay:${d}"/>`)
    .join('');

  const legX = W - 210;
  const legY = 372;
  const legend = `<g shape-rendering="crispEdges">`
    + `<text x="${legX - 10}" y="${legY + 12}" font-family="${MONO}" font-size="11" font-weight="700" fill="${c.soft}" text-anchor="end">LESS</text>`
    + [0, 1, 2, 3, 4].map((lv, i) => bevelTile(legX + i * 20, legY, 14, c.tiles[lv])).join('')
    + `<text x="${legX + 106}" y="${legY + 12}" font-family="${MONO}" font-size="11" font-weight="700" fill="${c.soft}">MORE</text>`
    + `</g>`;

  const corners = `<g shape-rendering="crispEdges">`
    + `<rect x="${arenaX}" y="${arenaY}" width="8" height="8" fill="${c.lineHi}"/>`
    + `<rect x="${arenaX + arenaW - 8}" y="${arenaY}" width="8" height="8" fill="${c.lineHi}"/>`
    + `<rect x="${arenaX}" y="${arenaY + arenaH - 8}" width="8" height="8" fill="${c.lineHi}"/>`
    + `<rect x="${arenaX + arenaW - 8}" y="${arenaY + arenaH - 8}" width="8" height="8" fill="${c.lineHi}"/>`
    + `</g>`;

  const hud = `<g class="in" style="animation-delay:0.15s">`
    + hudPill(656, 28, 120, 50, 'YEAR XP', `${total.toLocaleString('en-US')}`, c, c.hi)
    + hudPill(788, 28, 124, 50, 'ACTIVE DAYS', `${activeDays}`, c, c.tealHi)
    + hudPill(924, 28, 120, 50, 'BEST STREAK', `${longest}d`, c, c.ink)
    + hudPill(1056, 28, 108, 50, 'PEAK DAY', `${peak.count} XP`, c, c.hi)
    + `</g>`;

  const subProgress = nextStage ? `${nextStage.from - total} XP to ${nextStage.name}` : 'Max level reached';
  const peakText = peak.count > 0
    ? `Peak quest: ${fmtDate(peak.date)} (${peak.count} ${peak.count === 1 ? 'contribution' : 'contributions'})`
    : 'No contributions recorded in this window yet';

  const body = `<rect width="${W}" height="${H}" fill="${c.card}"/>`
    + mapIcon
    + `<g class="in">`
    + `<text x="98" y="51" font-size="27" font-weight="700" fill="${c.ink}">Quest log · ${esc(CREATURE)}’s year</text>`
    + `<text x="98" y="75" font-family="${MONO}" font-size="13" fill="${c.soft}">LVL ${stage.level} ${stage.name.toUpperCase()} · Contributions in the last year · ${subProgress}</text>`
    + `</g>`
    + hud
    + `<rect x="${arenaX}" y="${arenaY}" width="${arenaW}" height="${arenaH}" rx="12" fill="${c.well}" stroke="${c.line}" stroke-width="2"/>`
    + `<rect x="${arenaX + 6}" y="${arenaY + 6}" width="${arenaW - 12}" height="${arenaH - 12}" rx="8" fill="${c.wellInner}"/>`
    + corners
    + monthMarkers
        .map((mm) => `<text x="${gridX + mm.col * step}" y="${gridY - 14}" font-family="${MONO}" font-size="11" font-weight="700" fill="${c.soft}">${mm.text}</text>`)
        .join('')
    + weekdays
        .map((wd) => `<text x="${gridX - 10}" y="${gridY + wd.row * step + 12}" font-family="${MONO}" font-size="11" fill="${c.soft}" text-anchor="end">${wd.text}</text>`)
        .join('')
    + `<g shape-rendering="crispEdges">${tilesSvg.join('')}${sparkles.join('')}${fireflies}${peakOverlay}</g>`
    + `<g shape-rendering="crispEdges">${pixelCrown(44, 372, 2, c.hi, c.crownOut)}</g>`
    + `<text x="72" y="384" font-size="15" font-weight="600" fill="${c.ink}">${esc(peakText)}</text>`
    + `<text x="44" y="406" font-family="${MONO}" font-size="12" fill="${c.soft}">Current streak: ${currentStreak}d (${moodText}) · ${activeDays} quest days · ${restDays} rest days · ${firstDate} – ${lastDate}</text>`
    + legend
    + `<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="15" fill="none" stroke="${c.line}" stroke-width="2"/>`;

  return {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">\n<style>${css}</style>\n<defs><clipPath id="q"><rect width="${W}" height="${H}" rx="16"/></clipPath></defs>\n<g clip-path="url(#q)" font-family="${SANS}">${body}</g>\n</svg>\n`,
    label,
  };
}

function updateReadme(stats, questAlt) {
  if (!fs.existsSync(README_PATH)) return;
  let md = fs.readFileSync(README_PATH, 'utf8');
  const next = md
    .replace(
      /(<img alt=")[^"]*(" src="\.\/assets\/familiar-quest-light\.svg")/,
      `$1${esc(questAlt)}$2`
    )
    .replace(
      /(\*\*Quest log:\*\*[^\n]*peak day \()[^)]+(\)\.)/,
      `$1${fmtDate(stats.peak.date)}, ${stats.peak.count} ${stats.peak.count === 1 ? 'contribution' : 'contributions'}$2`
    );
  if (next !== md) fs.writeFileSync(README_PATH, next, 'utf8');
}

const days = await fetchDays();
const stats = computeStats(days);
fs.mkdirSync(ASSETS_DIR, { recursive: true });

let questAlt = '';
for (const theme of ['dark', 'light']) {
  const { svg, label } = renderQuestSvg(theme, days, stats);
  questAlt = label;
  fs.writeFileSync(path.join(ASSETS_DIR, `familiar-quest-${theme}.svg`), svg, 'utf8');
}
updateReadme(stats, questAlt);

console.log(
  `Updated Quest log for @${LOGIN}: ${stats.total} XP, ${stats.activeDays} active days, best streak ${stats.longest}d, current streak ${stats.currentStreak}d, peak ${fmtDate(stats.peak.date)} (${stats.peak.count}).`
);
