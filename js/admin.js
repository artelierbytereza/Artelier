// Správa webu: přidávání a úpravy obrazů, texty a zveřejnění.
import { store } from './store.js';
import { config } from './config.js';
import { access, ApiError, fetchContent, guessRepo, publish } from './github.js';
import { prepareImage } from './images.js';
import { statsPage, statsReady } from './navstevy.js';
import { esc, instagramName, isEmail, newId, titleOf, wall, applyFonts, backdrop, isHex, FONTS, kindOf, kindsOf, variantsOf, isNative, sizeOf, defaultPrices } from './util.js';

const STATUS = { show: 'Jen na ukázku', sale: 'K prodeji', sold: 'Prodáno' };
let root, route, synced = false, timer, message = '', messageBad = false;

const css = document.createElement('link');
css.rel = 'stylesheet';
css.href = 'css/admin.css';
document.head.append(css);

const tell = (t, bad = false) => {
  message = t; messageBad = bad;
  const el = root.querySelector('[data-msg]');
  if (el) { el.textContent = t; el.classList.toggle('bad', bad); }
};
async function save() {
  clearTimeout(timer); timer = 0;
  try { await store.saveDraft(); } catch { tell('V zařízení došlo místo. Zveřejněte změny, než budete pokračovat.', true); }
}
function changed({ redraw = false } = {}) {
  store.isDraft = true;
  if (message && !messageBad) tell('');
  root.querySelector('.bar')?.classList.add('dirty');
  if (redraw) { save(); draw(); } else { clearTimeout(timer); timer = setTimeout(save, 250); }
}
addEventListener('pagehide', () => { if (timer) save(); });

export async function admin(el, r) {
  root = el; route = r;
  applyFonts(store.content.site);
  document.title = 'Správa webu';
  const cred = access.get();
  if (!config.demo && !cred) return login();
  if (!config.demo && !synced && !store.isDraft) {
    root.innerHTML = '<p class="loading">Načítám správu…</p>';
    try { await sync(cred); } catch (e) { return login(e.message); }
  }
  if (!synced) { synced = true; store.cleanup(); }
  draw();
}
async function sync(cred) {
  const { content, sha } = await fetchContent(cred);
  store.content = content; store.baseSha = sha; synced = true;
}

function login(error = '') {
  root.innerHTML = `<main class="login"><h1>Správa webu</h1><p>Přihlášení zůstane uložené v tomto zařízení, příště už ho nebudete potřebovat.</p>
  <form id="login"><div class="field"><label for="repo">Repozitář webu</label><input id="repo" name="repo" required pattern="\\s*[\\w.\\-]+/[\\w.\\-]+\\s*" placeholder="uzivatel/nazev" title="uzivatel/nazev" value="${esc(access.lastRepo() || guessRepo())}" autocapitalize="none" autocorrect="off" spellcheck="false"></div>
  <div class="field"><label for="token">Přístupový klíč</label><input id="token" name="token" type="password" required autocomplete="current-password"><small>Klíč z GitHubu. Jak ho získat, popisuje soubor NAVOD.md.</small></div>
  <p class="bad" role="alert">${esc(error)}</p><button class="btn">Přihlásit se</button></form><p><a href="#galerie">Zpět na web</a></p></main>`;
  root.querySelector('form').onsubmit = async (e) => {
    e.preventDefault();
    const b = e.target.querySelector('button'), cred = { repo: e.target.repo.value.trim(), token: e.target.token.value.trim() };
    b.disabled = true; b.textContent = 'Přihlašuji…';
    try {
      // Rozpracované změny přežijí i nové přihlášení po vypršení klíče.
      if (store.isDraft) await fetchContent(cred); else await sync(cred);
      access.set(cred);
      draw();
    } catch (err) { e.target.querySelector('[role=alert]').textContent = err.message; b.disabled = false; b.textContent = 'Přihlásit se'; }
  };
}

function shell(inner) {
  const tab = (h, t) => `<a href="#${h}"${route === h ? ' aria-current="page"' : ''}>${t}</a>`;
  root.innerHTML = `<header class="top"><strong class="brand">Správa webu</strong><nav aria-label="Správa">${tab('sprava', 'Obrazy')}${tab('sprava-navstevy', 'Návštěvnost')}<a href="#upravit">Texty a vzhled</a><a href="#galerie">Zobrazit web</a></nav></header>
  ${config.demo ? '<p class="demo">Tohle je ukázka. Vyzkoušejte si cokoli, změny uvidíte jen vy v tomto prohlížeči. <button class="plain" data-act="reset">Vrátit do původního stavu</button></p>' : ''}
  <main class="admin">${inner}</main>
  <div class="bar ${store.isDraft ? 'dirty' : ''}"><p role="status" data-msg class="${messageBad ? 'bad' : ''}">${esc(message)}</p><span class="when-dirty">Máte nezveřejněné změny.</span>
  <span class="actions when-dirty"><button class="btn quiet" data-act="discard">Zahodit</button><button class="btn" data-act="publish">Zveřejnit změny</button></span></div>`;
}

function draw() {
  applyFonts(store.content.site);
  const id = route.startsWith('sprava-obraz-') && route.slice(13);
  const work = id && store.content.works.find((w) => w.id === id);
  if (work) edit(work); else if (route === 'sprava-navstevy') { shell(statsPage()); statsReady(root, () => changed({ redraw: true }), draw); } else if (route === 'sprava-texty') texts(); else list();
}

function list() {
  const works = store.content.works, s = store.content.site;
  const samples = works.some((w) => w.sample);
  const todo = [!instagramName(s.instagram) && !isEmail(s.email) && !s.phone && 'kontakt', !s.about && 'pár vět o sobě'].filter(Boolean);
  shell(`<h1>Obrazy</h1>
  ${todo.length ? `<p class="hint">Ještě chybí ${todo.join(' a ')}. <a href="#sprava-texty">Doplnit</a></p>` : ''}
  <p class="hint">První obraz je na webu největší. Pořadí změníte šipkami.${samples ? ' <button class="plain" data-act="samples">Smazat všechny ukázkové obrazy</button>' : ''}</p>
  <ul class="rows">${works.map((w, i) => `<li data-id="${esc(w.id)}"><a class="thumb" href="#sprava-obraz-${esc(w.id)}" tabindex="-1" aria-hidden="true"><img src="${esc(store.img(w.thumb || w.image))}" alt="" loading="lazy"></a>
  <a class="name" href="#sprava-obraz-${esc(w.id)}"><strong>${esc(titleOf(w))}</strong><span>${esc(kindOf(w))}, ${STATUS[w.status] || STATUS.show}${w.hidden ? ', skrytý' : ''}${w.sample ? ', ukázka' : ''}</span></a>
  <span class="move"><button data-act="up" ${i ? '' : 'disabled'} aria-label="Posunout výš: ${esc(titleOf(w))}">↑</button><button data-act="down" ${i < works.length - 1 ? '' : 'disabled'} aria-label="Posunout níž: ${esc(titleOf(w))}">↓</button></span></li>`).join('')}</ul>
  ${works.length ? '' : '<p>Zatím tu nic není. Přidejte první obraz tlačítkem níže.</p>'}
  <div class="head"><label class="btn add">Přidat obrazy<input type="file" accept="image/*" multiple data-add></label><label class="btn quiet add">Přidat kalendáře<input type="file" accept="image/*" multiple data-add="Kalendáře"></label></div>`);
}

const field = (id, label, value, { area, hint, type = 'text', ph = '' } = {}) => `<div class="field"><label for="f-${id}">${label}</label>${area
  ? `<textarea id="f-${id}" data-f="${id}" rows="${area}">${esc(value)}</textarea>`
  : `<input id="f-${id}" data-f="${id}" type="${type}" value="${esc(value)}" placeholder="${esc(ph)}" ${type === 'text' ? '' : 'autocapitalize="none"'}>`}${hint ? `<small>${hint}</small>` : ''}</div>`;

// U věcí s provedením (kalendáře) má každá velikost zvlášť cenu pro každé provedení.
function priceSection(w) {
  const vs = variantsOf(w);
  const remove = (i) => `<button type="button" class="plain" data-act="price-del" data-i="${i}" aria-label="Odebrat velikost ${i + 1}">Odebrat</button>`;
  const row = (p, i) => (vs.length
    ? `<div class="combo"><input aria-label="Velikost ${i + 1}" data-p="label" data-i="${i}" value="${esc(p.label)}" placeholder="Kalendář A4">${vs.map((v, k) => `<label>${esc(v.label || 'Provedení ' + (k + 1))}<input data-pv="${k}" data-i="${i}" value="${esc(p.v?.[k] ?? p.price ?? '')}" placeholder="Cena v Kč" inputmode="numeric"></label>`).join('')}${remove(i)}</div>`
    : `<div class="price"><input aria-label="Velikost ${i + 1}" data-p="label" data-i="${i}" value="${esc(p.label)}" placeholder="Tisk A4"><input aria-label="Cena ${i + 1} v Kč" data-p="price" data-i="${i}" value="${esc(p.price)}" placeholder="Cena v Kč" inputmode="numeric">${remove(i)}</div>`);
  return `<section class="prices"><h2>Velikosti a ceny</h2>${vs.length ? '<p>U každé velikosti vyplňte cenu pro každé provedení.</p>' : ''}${(w.prices || []).map(row).join('')}<button type="button" class="btn quiet" data-act="price-add">Přidat velikost</button></section>`;
}

function edit(w) {
  shell(`<p><a href="#sprava">← Všechny obrazy</a></p><div class="edit"><div class="side" style="background:${backdrop(w)}"><img src="${esc(store.img(w.image))}" alt="${esc(titleOf(w))}" width="${+w.w || 4}" height="${+w.h || 5}"></div>
  <div class="form"><h1>Upravit obraz</h1>
  ${field('title', 'Název', w.title, { ph: 'Bez názvu' })}${field('description', 'Popis', w.description, { area: 4, hint: 'Co na obraze je, jak vznikl. Může zůstat prázdný.' })}${field('year', 'Rok', w.year)}
  ${field('category', 'Druh', w.category, { ph: 'Printy', hint: 'Podle druhu se obrázek zařadí pod kartu na úvodní straně. Klepni na tlačítko, nebo napiš vlastní.' })}
  <div class="actions">${[...new Set(['Printy', 'Kalendáře', ...kindsOf(store.content.works)])].map((k) => `<button type="button" class="btn ${kindOf(w) === k ? '' : 'quiet'}" data-act="kind" data-k="${esc(k)}" aria-pressed="${kindOf(w) === k}">${esc(k)}</button>`).join('')}</div>
  <fieldset class="walls"><legend>Barva pozadí na webu</legend><div>${(w.palette || []).map((c, i) => `<button type="button" data-act="wall" data-i="${i}" aria-pressed="${w.bg === wall(c)}" aria-label="Navržená barva ${i + 1}" style="background:${wall(c)}"></button>`).join('')}</div>
  <label class="pick"><input type="color" data-bg value="${backdrop(w)}">Vlastní barva (jakákoli)</label>${w.bg ? '<button type="button" class="plain" data-act="wall-auto">Vrátit automatickou</button>' : ''}</fieldset>
  ${w.palette?.length ? `<fieldset class="walls"><legend>Paleta zobrazená u obrazu</legend><div>${w.palette.map((c, i) => `<input type="color" data-sw="${i}" value="${isHex(c) ? c : '#999999'}" aria-label="Barva palety ${i + 1}">`).join('')}</div></fieldset>` : ''}
  <fieldset><legend>Stav</legend>${Object.entries(STATUS).map(([k, t]) => `<label><input type="radio" name="status" value="${k}" ${(w.status || 'show') === k ? 'checked' : ''}>${t}</label>`).join('')}</fieldset>
  ${w.status === 'sale' ? priceSection(w) : ''}
  ${w.status === 'sale' && (kindOf(w) === 'Kalendáře' || w.variants?.length) ? `<section class="prices"><h2>Provedení</h2><p>Zákazník si vybere jedno. ${kindOf(w) === 'Kalendáře' ? 'Fotky se mění samy podle velké fotky kalendáře, jiné nastavíte přímo na webu přes Upravit web.' : 'Fotka ukazuje, jak vypadá.'}</p>${variantsOf(w).map((v, i) => `<div class="variant">${v.image && kindOf(w) !== 'Kalendáře' ? `<img class="mini" src="${esc(store.img(v.image))}" alt="">` : ''}<input aria-label="Název provedení ${i + 1}" data-v="${i}" value="${esc(v.label)}" placeholder="Kroužková vazba">${kindOf(w) === 'Kalendáře' ? '' : `<label class="btn quiet add">${v.image ? 'Vyměnit fotku' : 'Přidat fotku'}<input type="file" accept="image/*" data-variant="${i}"></label>`}<button type="button" class="plain" data-act="variant-del" data-i="${i}">Odebrat</button></div>`).join('')}<button type="button" class="btn quiet" data-act="variant-add">Přidat provedení</button></section>` : ''}
  <div class="field"><label for="f-size">Velikost fotky na stránce obrazu: <output>${sizeOf(w)} %</output></label><input id="f-size" type="range" min="40" max="100" step="5" value="${sizeOf(w)}" data-size></div>
  ${kindOf(w) === 'Kalendáře' ? '' : `<label class="check"><input type="checkbox" data-native ${isNative(w) ? 'checked' : ''}>V přehledu ukázat v původním formátu (bez ořezu)</label>`}
  <label class="check"><input type="checkbox" data-hidden ${w.hidden ? 'checked' : ''}>Skrýt na webu</label>
  <div class="actions"><a class="btn" href="#sprava">Hotovo</a><label class="btn quiet add">Vyměnit obrázek<input type="file" accept="image/*" data-replace></label><button class="plain danger" data-act="delete">Smazat obraz</button></div></div></div>`);
}

const fontField = (id, label, value, skip = []) => `<div class="field"><label for="f-${id}">${label}</label><select id="f-${id}" data-font="${id}">${Object.entries(FONTS)
  .filter(([k]) => !skip.includes(k)).map(([k, [name]]) => `<option value="${k}" ${k === value ? 'selected' : ''}>${name}</option>`).join('')}</select></div>`;

const colorField = (id, label, value, fallback) => `<div class="field walls"><label class="pick"><input type="color" data-color="${id}" value="${isHex(value) ? value : fallback}">${label}</label></div>`;

function texts() {
  const s = store.content.site;
  shell(`<div class="form narrow"><h1>Fotka, kontakt a texty</h1><p><a class="btn" href="#upravit">Upravit přímo na webu</a></p>
  <h2>Úvodní strana (levá část)</h2>${field('name', 'Velký nadpis (název webu)', s.name)}${field('tagline', 'Věta pod nadpisem', s.tagline)}
  ${colorField('heroBg', 'Barva pozadí', s.heroBg, '#ffd95e')}
  ${s.heroBg || s.heroBlob ? '<button type="button" class="plain" data-act="hero-reset">Vrátit původní barvy</button>' : ''}
  <h2>Menu nahoře</h2>${field('navGallery', 'První položka', s.navGallery, { ph: 'Galerie' })}${field('navSale', 'Druhá položka', s.navSale, { ph: 'K prodeji' })}${field('navAbout', 'Třetí položka', s.navAbout, { ph: 'O mně' })}
  <h2>O tobě a kontakt</h2>${field('about', 'O mně', s.about, { area: 6, hint: 'Nový řádek začne nový odstavec.' })}
  <div class="field"><span>Fotka</span>${s.portrait ? `<img class="mini" src="${esc(store.img(s.portrait))}" alt="Současná fotka">` : ''}<div class="actions"><label class="btn quiet add">${s.portrait ? 'Vyměnit fotku' : 'Přidat fotku'}<input type="file" accept="image/*" data-portrait></label>${s.portrait ? '<button class="plain" data-act="portrait-del">Odebrat fotku</button>' : ''}</div></div>
  ${field('phone', 'Telefon', s.phone, { type: 'tel', hint: 'Bude na webu veřejně vidět.' })}${field('instagram', 'Instagram', s.instagram, { ph: 'uzivatelske_jmeno', hint: 'Zájemcům o obraz se otevře chat s tímto účtem.' })}${field('email', 'E-mail', s.email, { type: 'email', hint: 'Bude na webu veřejně vidět.' })}
  <h2>Písmo</h2>${fontField('fontTitle', 'Nadpisy', s.fontTitle || 'gabarito')}${fontField('fontText', 'Ostatní text', s.fontText || 'figtree', ['caveat'])}</div>`);
}

const current = () => store.content.works.find((w) => route === 'sprava-obraz-' + w.id);
// Před první úpravou si obraz uloží vlastní kopii nabízených vazeb.
const ownVariants = (w) => (w.variants ||= structuredClone(variantsOf(w)));
const nameFrom = (file) => {
  const n = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
  return /^(img|image|dsc|photo|untitled|bez názvu|screenshot|snímek)|^[\d\s]+$|^[0-9a-f ]{20,}$/i.test(n) ? '' : n;
};
async function storeImage(file) {
  const p = await prepareImage(file), base = `images/${newId()}${newId()}`;
  await store.addFile(`${base}.jpg`, p.full);
  await store.addFile(`${base}-m.jpg`, p.thumb);
  return { image: `${base}.jpg`, thumb: `${base}-m.jpg`, w: p.w, h: p.h, palette: p.palette };
}

const actions = {
  async publish() {
    const force = actions.force; actions.force = false;
    clearTimeout(timer);
    const main = root.querySelector('main'), buttons = root.querySelectorAll('.bar button');
    main.inert = true; buttons.forEach((b) => { b.disabled = true; });
    try {
      if (config.demo) await store.markPublished();
      else await store.markPublished(await publish(store, { force, onStep: tell }));
      message = config.demo ? 'Hotovo. Na skutečném webu by to teď do pár minut viděli všichni.' : 'Zveřejněno. Na webu se změny objeví během pár minut.';
      messageBad = false;
      draw();
    } catch (e) {
      main.inert = false; buttons.forEach((b) => { b.disabled = false; });
      await save();
      tell(e instanceof ApiError || e.message ? e.message : 'Zveřejnění se nepovedlo.', true);
      const box = root.querySelector('[data-msg]');
      if (e.status === 401) { access.forget(); login(e.message); }
      if (e.status === 409) box.insertAdjacentHTML('beforeend', ' <button class="plain" data-act="publish-force">Přepsat mou verzí</button>, nebo své změny zahoďte.');
    }
  },
  'publish-force'() { actions.force = true; return actions.publish(); },
  async discard(b) {
    if (!sure(b, 'Opravdu zahodit?')) return;
    clearTimeout(timer);
    await store.discardDraft();
    try { if (config.demo) await store.load(); else await sync(access.get()); message = 'Změny jsou zahozené.'; messageBad = false; } catch (e) { message = e.message; messageBad = true; }
    if (route.startsWith('sprava-obraz-') && !current()) location.hash = 'sprava'; else draw();
  },
  async reset(b) {
    if (!sure(b, 'Opravdu vrátit?')) return;
    clearTimeout(timer);
    await store.resetLocal(); await store.load(); message = ''; draw();
  },
  samples(b) {
    if (!sure(b, 'Opravdu smazat všechny ukázky?')) return;
    store.content.works = store.content.works.filter((w) => !w.sample); changed({ redraw: true });
  },
  move(b, d) {
    const ws = store.content.works, i = ws.findIndex((w) => w.id === b.closest('li').dataset.id), id = ws[i].id;
    ws.splice(i + d, 0, ...ws.splice(i, 1)); changed({ redraw: true });
    const row = root.querySelector(`li[data-id="${CSS.escape(id)}"]`), same = row.querySelector(`[data-act=${d < 0 ? 'up' : 'down'}]`);
    (same.disabled ? row.querySelector('.move button:not(:disabled)') : same)?.focus();
  },
  up: (b) => actions.move(b, -1),
  down: (b) => actions.move(b, 1),
  wall(b) { const w = current(); w.bg = wall(w.palette[+b.dataset.i]); changed({ redraw: true }); root.querySelector(`[data-act=wall][data-i="${b.dataset.i}"]`)?.focus(); },
  'wall-auto'() { delete current().bg; changed({ redraw: true }); root.querySelector('[data-bg]')?.focus(); },
  'variant-add'() { ownVariants(current()).push({ label: '', image: '' }); changed({ redraw: true }); [...root.querySelectorAll('[data-v]')].pop()?.focus(); },
  'variant-del'(b) { [...(current().prices || []), current(), ...(current().photos || [])].forEach((p) => p.v?.splice(+b.dataset.i, 1)); ownVariants(current()).splice(+b.dataset.i, 1); changed({ redraw: true }); },
  'price-add'() { const w = current(); (w.prices ||= []).push({ label: '', price: '' }); changed({ redraw: true }); [...root.querySelectorAll('[data-p=label]')].pop()?.focus(); },
  'price-del'(b) { current().prices.splice(+b.dataset.i, 1); changed({ redraw: true }); },
  delete(b) {
    if (!sure(b, 'Opravdu smazat?')) return;
    const w = current(); store.content.works = store.content.works.filter((x) => x !== w); changed(); save(); location.hash = 'sprava';
  },
  'hero-reset'() { delete store.content.site.heroBg; delete store.content.site.heroBlob; changed({ redraw: true }); },
  kind(b) { current().category = b.dataset.k; changed({ redraw: true }); root.querySelector('[data-act=kind][aria-pressed=true]')?.focus(); },
  'portrait-del'() { store.content.site.portrait = ''; changed({ redraw: true }); },
};
// Nevratné kroky potřebují druhé klepnutí.
function sure(b, text) {
  if (b.dataset.sure) return true;
  const old = b.textContent;
  b.dataset.sure = '1'; b.textContent = text;
  setTimeout(() => { delete b.dataset.sure; b.textContent = old; }, 4000);
  return false;
}
const inAdmin = () => root && document.body.classList.contains('is-admin');

document.addEventListener('click', (e) => {
  const b = e.target.closest?.('[data-act]');
  if (b && inAdmin()) actions[b.dataset.act](b);
});
document.addEventListener('input', (e) => {
  if (!inAdmin()) return;
  const { f, p, i } = e.target.dataset;
  if (f) { (current() || store.content.site)[f] = e.target.value; changed(); }
  if (p) { current().prices[+i][p] = e.target.value; changed(); }
  if (e.target.dataset.pv !== undefined) { const price = current().prices[+i]; (price.v ||= [])[+e.target.dataset.pv] = e.target.value; changed(); }
  if ('size' in e.target.dataset) { current().size = +e.target.value; e.target.labels[0].querySelector('output').textContent = `${e.target.value} %`; changed(); }
  if (e.target.dataset.v !== undefined) { ownVariants(current())[+e.target.dataset.v].label = e.target.value; changed(); }
  const { sw, font } = e.target.dataset;
  if ('bg' in e.target.dataset) {
    current().bg = e.target.value;
    root.querySelector('.side').style.background = e.target.value;
    root.querySelectorAll('[data-act=wall]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
    changed();
  }
  const { color } = e.target.dataset;
  if (color) { store.content.site[color] = e.target.value; changed(); }
  if (sw !== undefined) { current().palette[+sw] = e.target.value; changed(); }
  if (font) { store.content.site[font] = e.target.value; applyFonts(store.content.site); changed(); }
});
document.addEventListener('change', async (e) => {
  if (!inAdmin()) return;
  const t = e.target;
  if (t.name === 'status') {
    const w = current(); w.status = t.value;
    if (t.value === 'sale' && !w.prices?.length) w.prices = defaultPrices(kindOf(w));
    changed({ redraw: true }); root.querySelector('[name=status]:checked')?.focus();
  } else if ('bg' in t.dataset) { changed({ redraw: true });
  } else if ('color' in t.dataset) { changed({ redraw: true });
  } else if ('native' in t.dataset) { current().native = t.checked; changed();
  } else if ('v' in t.dataset) { changed({ redraw: true });
  } else if ('hidden' in t.dataset) { current().hidden = t.checked; changed(); }
  else if (t.type === 'file' && t.files.length) await upload(t);
});
async function upload(t) {
  const files = [...t.files], kind = t.dataset, target = current(), added = [], failed = [];
  t.disabled = true;
  for (const [i, file] of files.entries()) {
    tell(files.length > 1 ? `Připravuji obraz ${i + 1} z ${files.length}…` : 'Připravuji obrázek…');
    try {
      if ('variant' in kind) {
        const small = await prepareImage(file), path = `photos/${newId()}${newId()}.jpg`;
        await store.addFile(path, small.thumb);
        ownVariants(target)[+kind.variant].image = path;
        continue;
      }
      const img = await storeImage(file);
      if (kind.add === 'Kalendáře') added.push({ id: newId(), title: nameFrom(file) || 'Kalendář', description: '', year: String(new Date().getFullYear()), category: kind.add, status: 'sale', prices: defaultPrices(kind.add), ...img });
      else if ('add' in kind) added.push({ id: newId(), title: nameFrom(file), description: '', year: String(new Date().getFullYear()), status: 'show', prices: [], ...img });
      else if ('replace' in kind) { Object.assign(target, img); delete target.sample; }
      else store.content.site.portrait = img.image;
    } catch (err) { failed.push(err.message); }
  }
  if (added.length) store.content.works[kind.add === 'Kalendáře' ? 'push' : 'unshift'](...added);
  message = failed.join(' '); messageBad = !!failed.length;
  if (failed.length < files.length) { store.isDraft = true; await save(); }
  if (added.length === 1) location.hash = 'sprava-obraz-' + added[0].id;
  else if (inAdmin()) draw();
}
