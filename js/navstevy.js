// Anonymní počítání návštěv přes GoatCounter (bez cookies). Zapne se kódem účtu ve správě webu.
import { store } from './store.js';
import { config } from './config.js';
import { access } from './github.js';
import { esc, titleOf } from './util.js';

/* Vezme kód i z celé adresy, třeba https://artelier.goatcounter.com/ */
export const statsCode = (v) => {
  const m = /^(?:https?:\/\/)?([a-z0-9](?:[a-z0-9-]{0,48}[a-z0-9])?)(?:\.goatcounter\.com(?:\/.*)?)?$/i.exec(String(v ?? '').trim());
  return m ? m[1].toLowerCase() : '';
};
const base = (code) => `https://${code}.goatcounter.com`;
const sent = new Set();
function hit(path, title) {
  const code = statsCode(store.content.site.stats);
  // Zařízení přihlášené do správy se nepočítá, ať si majitelka nezvyšuje čísla sama.
  if (!code || config.demo || access.get() || sent.has(path)) return;
  sent.add(path);
  new Image().src = `${base(code)}/count?p=${encodeURIComponent(path)}&t=${encodeURIComponent(title)}&rnd=${Math.random().toString(36).slice(2, 8)}`;
}
const fromInstagram = () => {
  const source = new URLSearchParams(location.search).get('utm_source') || '';
  return /^(ig|instagram)$/i.test(source) || /^https?:\/\/([\w-]+\.)*instagram\.com(\/|$)/i.test(document.referrer) || /\bInstagram\b/.test(navigator.userAgent);
};
export function countVisit(work) {
  hit('/web', 'Návštěva webu');
  if (fromInstagram()) hit('/odkud/instagram', 'Z Instagramu');
  if (work) hit('/obraz/' + work.id, titleOf(work));
}
export const countInterest = (work) => hit('/zajem/' + work.id, 'Mám zájem: ' + titleOf(work));

const PERIODS = { 7: '7 dní', 30: '30 dní', 0: 'Celkem' };
let days = 30, run = 0;
async function read(code, path) {
  const start = days ? '?start=' + new Date(Date.now() - (days - 1) * 864e5).toISOString().slice(0, 10) : '';
  const r = await fetch(`${base(code)}/counter/${encodeURIComponent(path)}.json${start}`);
  if (r.status === 404) return 0; // na tuhle stránku ještě nikdo nepřišel
  if (!r.ok) throw new Error(String(r.status));
  return Number(String((await r.json()).count).replace(/\D/g, '')) || 0;
}
/* Po čtyřech najednou, ať počítadlo nezahltíme. */
async function readAll(code, paths) {
  const out = {}, queue = [...paths];
  await Promise.all([1, 2, 3, 4].map(async () => { while (queue.length) { const p = queue.shift(); out[p] = await read(code, p); } }));
  return out;
}

const form = (code) => `<form class="stats-form"><div class="field"><label for="stats-code">Kód z GoatCounteru</label><input id="stats-code" value="${esc(code)}" placeholder="artelier" autocapitalize="none" autocorrect="off" spellcheck="false"><small>Stačí i celá adresa, třeba artelier.goatcounter.com.</small></div><p class="bad" role="alert"></p><button class="btn">${code ? 'Změnit kód' : 'Zapnout počítání'}</button></form>`;
export function statsPage() {
  const code = statsCode(store.content.site.stats);
  if (!code) return `<h1>Návštěvnost</h1><p>Tady uvidíte, kolik lidí na web přišlo a které obrazy si otevřeli. Nejdřív je potřeba jednou založit bezplatné počítadlo.</p>
  <ol class="guide"><li>Na <a href="https://www.goatcounter.com/signup" target="_blank" rel="noopener">goatcounter.com</a> si založte účet. Do pole <b>Account name</b> napište vlastní krátký název, třeba artelier. To je váš kód.</li>
  <li>Potvrďte e-mail, který vám přijde.</li><li>V GoatCounteru otevřete <b>Settings</b>, zaškrtněte <b>Allow adding visitor counts on your website</b> a uložte.</li><li>Kód napište sem a potom zveřejněte změny.</li></ol>${form('')}`;
  return `<h1>Návštěvnost</h1><div class="periods" role="group" aria-label="Období">${Object.entries(PERIODS).sort(([a], [b]) => (a === '0') - (b === '0') || a - b).map(([d, t]) => `<button type="button" class="btn ${+d === days ? '' : 'quiet'}" data-days="${d}" aria-pressed="${+d === days}">${t}</button>`).join('')}</div>
  <div data-stats aria-live="polite"><p>Načítám čísla…</p></div>
  <p class="hint">Čísla se obnovují zhruba po čtyřech hodinách. Zařízení přihlášená do správy se nepočítají a kdo má blokování reklam, v číslech nejspíš chybí.</p>
  <details><summary>Nastavení počítadla</summary>${form(code)}<button type="button" class="plain danger" data-stats-off>Vypnout počítání</button></details>`;
}
export function statsReady(root, changed, redraw) {
  const site = store.content.site, code = statsCode(site.stats);
  root.querySelector('.stats-form').onsubmit = (e) => {
    e.preventDefault();
    const next = statsCode(e.target.querySelector('input').value);
    if (!next) { e.target.querySelector('[role=alert]').textContent = 'Kód má jen písmena bez háčků a čárek, číslice a pomlčky.'; return; }
    site.stats = next; changed();
  };
  if (!code) return;
  root.querySelector('[data-stats-off]').onclick = () => { delete site.stats; changed(); };
  root.querySelectorAll('[data-days]').forEach((b) => { b.onclick = () => { days = +b.dataset.days; redraw(); root.querySelector(`[data-days="${days}"]`)?.focus(); }; });
  load(root.querySelector('[data-stats]'), code);
}
async function load(box, code) {
  const mine = ++run, works = store.content.works.filter((w) => w.image);
  let n;
  try { n = await readAll(code, ['/web', '/odkud/instagram', ...works.flatMap((w) => ['/obraz/' + w.id, '/zajem/' + w.id])]); } catch {
    if (mine === run) box.innerHTML = `<p class="bad">Čísla se nepodařilo načíst.</p><p>Zkontrolujte, že je kód <b>${esc(code)}</b> správně a že je v GoatCounteru zaškrtnuté <b>Allow adding visitor counts on your website</b>. Načtení může bránit i blokování reklam v prohlížeči.</p>`;
    return;
  }
  if (mine !== run || !box.isConnected) return;
  const rows = works.map((w) => ({ w, seen: n['/obraz/' + w.id], want: n['/zajem/' + w.id] })).sort((a, b) => b.seen - a.seen || b.want - a.want);
  const top = Math.max(1, ...rows.map((r) => r.seen)), num = (x) => x.toLocaleString('cs-CZ');
  const tile = (x, t) => `<div><dd>${num(x)}</dd><dt>${t}</dt></div>`;
  box.innerHTML = `<dl class="tiles">${tile(n['/web'], 'Návštěvy webu')}${tile(n['/odkud/instagram'], 'Z toho z Instagramu')}${tile(rows.reduce((a, r) => a + r.want, 0), 'Kliknutí na Mám zájem')}</dl>
  ${n['/web'] ? '' : '<p>Zatím tu žádné návštěvy nejsou. Počítá se od chvíle, kdy jste zapnuté počítání zveřejnili.</p>'}
  <h2>Co si lidé otevírají</h2><ul class="seen">${rows.map(({ w, seen, want }) => `<li><img src="${esc(store.img(w.thumb || w.image))}" alt="" loading="lazy"><div><strong>${esc(titleOf(w))}</strong><i style="width:${Math.round((seen / top) * 100)}%"></i></div><p><b>${num(seen)}×</b> otevřeno<br>${num(want)}× Mám zájem</p></li>`).join('')}</ul>`;
}
