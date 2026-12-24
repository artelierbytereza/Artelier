// Vlastní výběr barvy: duhové kolo, jas a kód odstínu. Nahrazuje systémovou tabulku odstínů.
import { store } from './store.js';
import { config } from './config.js';
import { access } from './github.js';

const SIZE = 220;
const DROPPER = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M14 6l4 4M12.5 7.5L4 16v4h4l8.5-8.5M15 3.8a2.6 2.6 0 0 1 3.7 0l1.5 1.5a2.6 2.6 0 0 1 0 3.7L18 11.2 12.8 6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>';
const hex = (n) => Math.round(n * 255).toString(16).padStart(2, '0');
function toHex(h, s, v) {
  const f = (n) => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
  return '#' + hex(f(5)) + hex(f(3)) + hex(f(1));
}
function toHsv(c) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
  const v = Math.max(r, g, b), d = v - Math.min(r, g, b);
  const h = !d ? 0 : v === r ? ((g - b) / d + 6) % 6 : v === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, v ? d / v : 0, v];
}
function paintWheel(canvas) {
  const n = canvas.width = canvas.height = SIZE * 2, ctx = canvas.getContext('2d'), img = ctx.createImageData(n, n), r = n / 2;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = x - r, dy = y - r, d = Math.hypot(dx, dy);
    if (d > r) continue;
    const c = toHex((Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360, d / r, 1), i = (y * n + x) * 4;
    img.data.set([1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16)), i);
    img.data[i + 3] = Math.min(1, r - d) * 255;
  }
  ctx.putImageData(img, 0, 0);
}

export function openWheel(start, { onPick, onClose, onReset, title = 'Vyber barvu' } = {}) {
  document.querySelector('dialog.wheel')?.close();
  const d = document.createElement('dialog');
  d.className = 'wheel';
  d.setAttribute('aria-label', title);
  d.innerHTML = `<strong></strong>
  <div class="wheel-disc"><canvas tabindex="0" aria-label="Barevné kolo, ovládá se i šipkami"></canvas><i></i></div>
  <label>Světlost<input type="range" min="0" max="100" data-v></label>
  <label class="wheel-code"><i></i>Kód barvy<input type="text" maxlength="7" spellcheck="false" autocapitalize="none" data-hex></label>
  <button type="button" class="btn quiet" data-drop>${DROPPER} Kapátko z obrazu</button>
  <div class="wheel-actions">${onReset ? '<button type="button" class="plain" data-reset>Původní barva</button>' : '<span></span>'}<button type="button" class="btn" data-done>Hotovo</button></div>`;
  d.querySelector('strong').textContent = title;
  document.body.append(d);
  const canvas = d.querySelector('canvas'), dot = d.querySelector('.wheel-disc i'), range = d.querySelector('[data-v]'), code = d.querySelector('[data-hex]'), chip = d.querySelector('.wheel-code i');
  let [h, s, v] = toHsv(/^#[0-9a-f]{6}$/i.test(start) ? start : '#ffffff'), touched = false;
  paintWheel(canvas);
  const show = (value = toHex(h, s, v), typing = false) => {
    const a = h * Math.PI / 180;
    dot.style.left = `${50 + Math.cos(a) * s * 50}%`;
    dot.style.top = `${50 + Math.sin(a) * s * 50}%`;
    dot.style.background = chip.style.background = value;
    canvas.style.filter = `brightness(${v})`;
    range.value = Math.round(v * 100);
    if (!typing) code.value = value;
  };
  const pick = (value = toHex(h, s, v), typing = false) => { touched = true; show(value, typing); onPick?.(value); };
  const point = (e) => {
    const b = canvas.getBoundingClientRect(), r = b.width / 2, dx = e.clientX - b.left - r, dy = e.clientY - b.top - r;
    h = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360;
    s = Math.min(1, Math.hypot(dx, dy) / r);
    if (v < 0.15) v = 1; // z černé by se na kole nedalo nic vybrat
    pick();
  };
  canvas.onpointerdown = (e) => { canvas.setPointerCapture(e.pointerId); point(e); };
  canvas.onpointermove = (e) => { if (canvas.hasPointerCapture(e.pointerId)) point(e); };
  canvas.onkeydown = (e) => {
    const step = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, 0.04], ArrowDown: [0, -0.04] }[e.key];
    if (!step) return;
    e.preventDefault();
    h = (h + step[0] + 360) % 360; s = Math.min(1, Math.max(0, s + step[1]));
    pick();
  };
  range.oninput = () => { v = range.value / 100; pick(); };
  code.oninput = () => {
    const m = /^#?([0-9a-f]{6})$/i.exec(code.value.trim());
    if (m) { const value = '#' + m[1].toLowerCase(); [h, s, v] = toHsv(value); pick(value, true); }
  };
  d.querySelector('[data-drop]').onclick = () => openDropper((value) => { [h, s, v] = toHsv(value); pick(value); });
  d.querySelector('[data-done]').onclick = () => d.close();
  d.querySelector('[data-reset]')?.addEventListener('click', () => { touched = false; d.close(); onReset(); });
  d.onclick = (e) => { if (e.target === d) d.close(); };
  d.onclose = () => { d.remove(); if (touched) onClose?.(); };
  show(start);
  d.showModal();
}

// Kapátko: obraz zvětšený přes celou obrazovku, barva se bere přesně z bodu pod kurzorem.
// Vlastní, protože Safari ani iPad systémové kapátko pro weby nemají.
const load = (src) => new Promise((ok, no) => {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => ok(img);
  img.onerror = no;
  img.src = src;
});
async function picture(path) {
  try { return await load(store.img(path)); } catch (e) {
    const cred = access.get(); // právě nahraný obraz ještě nemusí být na webu
    if (!cred || !path.startsWith('images/')) throw e;
    return load(`https://raw.githubusercontent.com/${cred.repo}/${config.branch}/${path}`);
  }
}

function openDropper(done) {
  const works = store.content.works.filter((w) => w.image);
  if (!works.length) return;
  const d = document.createElement('dialog');
  d.className = 'dropper';
  d.setAttribute('aria-label', 'Kapátko');
  d.innerHTML = `<div class="drop-head"><i></i><span role="status"></span><button type="button" class="btn" data-back>Zpět</button></div>
  <div class="drop-stage"><canvas class="drop-image" aria-label="Obraz, ze kterého se bere barva"></canvas></div>
  <div class="drop-list">${works.map((w, i) => `<button type="button" data-i="${i}" aria-label="Obraz ${i + 1}"><img alt=""></button>`).join('')}</div>
  <canvas class="drop-loupe" width="110" height="110" hidden></canvas>`;
  d.querySelectorAll('.drop-list img').forEach((img, i) => { img.src = store.img(works[i].thumb || works[i].image); });
  document.body.append(d);
  const canvas = d.querySelector('.drop-image'), loupe = d.querySelector('.drop-loupe'), chip = d.querySelector('.drop-head i'), status = d.querySelector('[role=status]');
  const ctx = canvas.getContext('2d', { willReadFrequently: true }), lens = loupe.getContext('2d');
  let ready = false, wanted;
  const show = async (w) => {
    ready = false; wanted = w; status.textContent = 'Načítám obraz…';
    d.querySelectorAll('.drop-list button').forEach((b, i) => b.setAttribute('aria-pressed', works[i].id === w.id));
    try {
      const img = await picture(w.image);
      if (wanted !== w) return;
      canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
      ctx.drawImage(img, 0, 0);
      ready = true; status.textContent = 'Najeďte na barvu a klikněte.';
    } catch { status.textContent = 'Tenhle obraz se nepodařilo načíst, zkuste jiný.'; }
  };
  const at = (e) => {
    const b = canvas.getBoundingClientRect();
    const x = Math.min(canvas.width - 1, Math.max(0, Math.floor((e.clientX - b.left) / b.width * canvas.width)));
    const y = Math.min(canvas.height - 1, Math.max(0, Math.floor((e.clientY - b.top) / b.height * canvas.height)));
    const value = '#' + [...ctx.getImageData(x, y, 1, 1).data.slice(0, 3)].map((n) => n.toString(16).padStart(2, '0')).join('');
    chip.style.background = value;
    status.textContent = value;
    // Lupa nad prstem, u horního okraje pod ním.
    loupe.hidden = false;
    loupe.style.left = `${e.clientX - 55}px`;
    loupe.style.top = `${e.clientY > 150 ? e.clientY - 135 : e.clientY + 30}px`;
    lens.imageSmoothingEnabled = false;
    lens.clearRect(0, 0, 110, 110);
    lens.drawImage(canvas, x - 5, y - 5, 11, 11, 0, 0, 110, 110);
    lens.strokeStyle = '#fff'; lens.lineWidth = 3; lens.strokeRect(50, 50, 10, 10);
    return value;
  };
  let down = false;
  canvas.onpointerdown = (e) => { if (ready) { down = true; canvas.setPointerCapture(e.pointerId); at(e); } };
  canvas.onpointermove = (e) => { if (ready) at(e); };
  canvas.onpointerup = (e) => { if (ready && down) { down = false; const value = at(e); d.close(); done(value); } };
  canvas.onpointercancel = () => { down = false; };
  canvas.onpointerleave = () => { if (!down) loupe.hidden = true; };
  d.querySelector('.drop-list').onclick = (e) => { const b = e.target.closest('[data-i]'); if (b) show(works[+b.dataset.i]); };
  d.querySelector('[data-back]').onclick = () => d.close();
  d.onclose = () => d.remove();
  d.showModal();
  const id = location.hash.replace(/^#(sprava-)?obraz-/, '');
  // Kapátko otevře fotku, která je na stránce kalendáře zrovna vidět.
  const own = works.find((w) => w.id === id), photo = document.querySelector('.swatches')?.photo;
  show(own && photo ? { ...own, ...photo } : own || works[0]);
}

// Každé políčko s barvou na webu i ve správě otevře kolo.
addEventListener('click', (e) => {
  const input = e.target;
  if (!input.matches?.('input[type=color]')) return;
  e.preventDefault();
  const send = (type) => input.dispatchEvent(new Event(type, { bubbles: true }));
  openWheel(input.value, { onPick: (c) => { input.value = c; send('input'); }, onClose: () => send('change') });
}, true);
