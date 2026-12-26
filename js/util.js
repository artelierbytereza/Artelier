export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const newId = () => Math.random().toString(36).slice(2, 8).padEnd(6, '0');
export const instagramName = (v) => (String(v ?? '').trim().replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '').replace(/^@/, '').match(/^[\w.]+/) || [''])[0];
export const isEmail = (v) => /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(String(v ?? '').trim());
export const paragraphs = (v) => String(v ?? '').split(/\n+/).map((s) => s.trim()).filter(Boolean);
export const titleOf = (w) => (w.title || '').trim() || 'Bez názvu';

/* Barva stěny: odstín obrazu, vždy dost světlý, aby na něm byl čitelný tmavý text. */
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gam = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
export function wall(hex) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return '#ffe08a';
  const [r, g, b] = [0, 2, 4].map((i) => lin(parseInt(m[1].slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const n = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  let A = 1.9779984951 * l - 2.428592205 * n + 0.4505937099 * s;
  let B = 0.0259040371 * l + 0.7827717662 * n - 0.808675766 * s;
  const c = Math.hypot(A, B) || 1, k = Math.min(c, 0.1) / c;
  A *= k; B *= k;
  const L = 0.85;
  const x = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const y = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const z = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return '#' + [4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z, -1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z, -0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z]
    .map((v) => Math.round(Math.min(1, Math.max(0, gam(Math.max(0, v)))) * 255).toString(16).padStart(2, '0')).join('');
}

/* Vlastní barva pozadí má přednost, jinak se odvodí z obrazu. */
export const isHex = (v) => /^#[0-9a-f]{6}$/i.test(v || '');
export const backdrop = (w) => (isHex(w.bg) ? w.bg : wall(w.palette?.[0]));
export function isDark(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255));
  const L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return 1.05 / (L + 0.05) > (L + 0.05) / 0.062; // bílé písmo je čitelnější než tmavé
}

export const FONTS = {
  gabarito: ['Gabarito (původní nadpisy)', 'Gabarito,"Avenir Next",sans-serif'],
  figtree: ['Figtree (původní text)', 'Figtree,system-ui,sans-serif'],
  nunito: ['Nunito (oblé)', 'Nunito,system-ui,sans-serif'],
  lora: ['Lora (knižní)', 'Lora,Georgia,serif'],
  playfair: ['Playfair Display (elegantní)', '"Playfair Display",Georgia,serif'],
  caveat: ['Caveat (ručně psané)', 'Caveat,cursive'],
};
// Velikost písma v procentech, v rozumných mezích.
export const percent = (v, from, to) => (Number.isFinite(+v) && +v > 0 ? Math.min(to, Math.max(from, +v)) : 100);
export function applyFonts(site) {
  const root = document.documentElement.style;
  for (const [prop, key] of [['--display', site.fontTitle], ['--body', site.fontText]]) {
    if (FONTS[key]) root.setProperty(prop, FONTS[key][1]); else root.removeProperty(prop);
  }
}

/* Druh věci (obrazy, kalendáře…), podle kterého se v galerii filtruje. */
export const kindOf = (w) => ((c) => (!c || c === 'Obrazy' ? 'Printy' : c))((w.category || '').trim());
/* Karty na úvodní straně: Printy a Kalendáře vždy, další druhy podle obsahu. */
export const BASE_KINDS = ['Printy', 'Kalendáře'];
export const CAT_TEXT = { Printy: 'Tisky mých obrázků k tobě domů', 'Kalendáře': 'Celý rok s mými obrázky' };
export const kindsOf = (works) => [...new Set(works.map(kindOf))];

/* Provedení kalendáře. Dokud si ho majitelka neupraví, nabízejí se tyhle dvě vazby s ukázkovou fotkou. */
const BINDINGS = [{ label: 'Kroužková vazba', image: 'css/vazba-krouzky.jpg' }, { label: 'Kancelářské spony a provázek', image: 'css/vazba-spony.jpg' }];
export const variantsOf = (w) => w.variants ?? (kindOf(w) === 'Kalendáře' ? BINDINGS : []);

/* Cena podle velikosti a provedení. Stará společná cena platí, dokud není vyplněná zvlášť. */
export const variantPrice = (p, k) => String(p?.v?.[k] ?? '').trim() || String(p?.price ?? '').trim();
/* Kalendáře se v přehledu ukazují celé, obrazy jako čtverec, pokud si majitelka nezvolí jinak. */
export const isNative = (w) => w.native ?? kindOf(w) === 'Kalendáře';
export const sizeOf = (w) => Math.min(100, Math.max(40, +w.size || 100));
// Ceny kalendářů: první je kroužková vazba, druhé kancelářské spony.
const CALENDAR_PRICES = [['Kalendář A4', ['400', '250']], ['Kalendář A3', ['500', '350']]];
export const defaultPrices = (kind) => (kind === 'Kalendáře' ? CALENDAR_PRICES.map(([label, v]) => ({ label, price: '', v: [...v] })) : [{ label: 'Tisk A4', price: '' }]);
/* Kalendář k prodeji, u kterého ještě není žádná cena, dostane obvyklé formáty a ceny. */
export function fillPrices(content) {
  for (const w of content?.works || []) {
    const empty = (w.prices || []).every((p) => !String(p.price ?? '').trim() && !p.v?.some((x) => String(x ?? '').trim()) && /^(Kalendář A[34])?$/.test((p.label || '').trim()));
    if (kindOf(w) === 'Kalendáře' && w.status === 'sale' && !w.variants && empty) w.prices = defaultPrices('Kalendáře');
  }
  if (content?.site) fillPoints(content.site);
  return content;
}
/* Kontrast dvou barev (1 až 21). */
export function contrast(a, b) {
  const [x, y] = [a, b].map((hex) => { const [r, g, k] = [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255)); return 0.2126 * r + 0.7152 * g + 0.0722 * k + 0.05; });
  return Math.max(x, y) / Math.min(x, y);
}

/* Tvary barev v paletě: každý obrázek má svoje, vždycky stejné, protože vycházejí z názvu jeho souboru. */
export function blobStyle(seed, i) {
  let n = 2166136261;
  for (const ch of `${seed}|${i}`) n = Math.imul(n ^ ch.charCodeAt(0), 16777619);
  const next = (from, to) => {
    n = Math.imul(n ^ (n >>> 15), 2246822507) + 0x9e3779b9 | 0;
    return Math.round(from + ((n ^ (n >>> 13)) >>> 0) / 4294967296 * (to - from));
  };
  const [a, b, c, d] = [0, 0, 0, 0].map(() => next(26, 74));
  return `width:${next(32, 46)}px;height:${next(31, 43)}px;border-radius:${a}% ${100 - a}% ${b}% ${100 - b}%/${c}% ${d}% ${100 - d}% ${100 - c}%;transform:rotate(${next(-35, 35)}deg)`;
}

/* Body v části Jak nakoupit: seznamy určují pořadí, text je v site[klíč], název v site[klíč + 'Name']. */
export const BUY_NAMES = { buyPaper: 'Papír', buyShip: 'Doprava', buyTime: 'Doba dodání', buyPay: 'Platba' };
export const POINTS = { how: ['howList', /^how_\w+$/], buy: ['buyList', /^buy(Paper|Ship|Time|Pay|_\w+)$/] };
export const pointsOf = (site, kind) => {
  const [list, valid] = POINTS[kind];
  return [...new Set(Array.isArray(site[list]) ? site[list] : [])].filter((k) => valid.test(k) && !k.endsWith('Name'));
};
// Starší obsah měl kroky v jednom textu a čtyři pevná políčka.
function fillPoints(site) {
  if (!Array.isArray(site.howList)) {
    const lines = paragraphs(site.howToBuy);
    site.howList = lines.map((text, i) => { site['how_' + i] = text; return 'how_' + i; });
  }
  if (!Array.isArray(site.buyList)) site.buyList = Object.keys(BUY_NAMES);
}

// Texty okna, které se otevře po kliknutí na Mám zájem.
export function askTexts(s) {
  const own = (k, usual) => (s[k] || '').trim() || usual;
  return {
    askTitle: own('askTitle', 'Napiš mi'),
    askHint: own('askHint', instagramName(s.instagram) ? 'Zkopíruj si zprávu a vlož ji do chatu na Instagramu.' : 'Zprávu si před odesláním klidně uprav.'),
    askText: own('askText', 'Ahoj, mám zájem o [obraz]. Je ještě k mání?'),
  };
}
