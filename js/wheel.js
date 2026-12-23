// Vlastní výběr barvy: duhové kolo, jas a kód odstínu. Nahrazuje systémovou tabulku odstínů.
const SIZE = 220;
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
  d.querySelector('[data-done]').onclick = () => d.close();
  d.querySelector('[data-reset]')?.addEventListener('click', () => { touched = false; d.close(); onReset(); });
  d.onclick = (e) => { if (e.target === d) d.close(); };
  d.onclose = () => { d.remove(); if (touched) onClose?.(); };
  show(start);
  d.showModal();
}

// Každé políčko s barvou na webu i ve správě otevře kolo.
addEventListener('click', (e) => {
  const input = e.target;
  if (!input.matches?.('input[type=color]')) return;
  e.preventDefault();
  const send = (type) => input.dispatchEvent(new Event(type, { bubbles: true }));
  openWheel(input.value, { onPick: (c) => { input.value = c; send('input'); }, onClose: () => send('change') });
}, true);
