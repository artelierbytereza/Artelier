// Úpravy přímo na webu: tužky u textů a barvy u částí stránky. Vidí je jen přihlášená majitelka.
import { store } from './store.js';
import { config } from './config.js';
import { access, fetchContent, publish } from './github.js';
import { openWheel } from './wheel.js';
import { paletteOf, prepareImage } from './images.js';
import { FONTS, applyFonts, backdrop, contrast, isDark, isHex, newId, isNative, sizeOf, defaultPrices, kindOf, percent, pointsOf, POINTS, askTexts, esc } from './util.js';

// [klíč v obsahu, název, kde na stránce, výchozí barva]
const PARTS = [
  ['bgTop', 'Horní lišta', '.top:not(.wall .top)', '#fff7ea'],
  ['heroBg', 'Pozadí úvodu', '.hero', '#ffd95e'],
  ['bgGallery', 'Pozadí galerie', '.gallery', '#fff7ea'],
  ['bgAll', 'Pozadí obrázků', '.allworks', '#fff7ea'],
  ['bgShow', 'Barva panelu', '.show-panel', '#ffc56e'],
  ['bgHow', 'Pozadí nákupu', '.how', '#f9b4c6'],
  ['bgContact', 'Pozadí kontaktu', '.contact', '#fff7ea'],
  ['ico_phone', 'Tvar u telefonu', '.ico-phone', '#f9b4c6', '.contact'],
  ['ico_email', 'Tvar u e-mailu', '.ico-email', '#ffd95e', '.contact'],
  ['ico_instagram', 'Tvar u Instagramu', '.ico-instagram', '#c9b8f0', '.contact'],
  ['bgHello', 'Pozadí představení', '.hello', '#fff7ea'],
  ['bgPage', 'Pozadí stránky', '.sale, .about', '#fff7ea'],
  ['bgFoot', 'Patička', 'footer', '#fbe0d2'],
  // Barva nápisu (loga): poslední údaj říká, do které části patří tlačítko.
  ['logoTop', 'Barva loga a šipky', '.top .brand, .top .back', '', '.top'],
  ['logoHero', 'Barva velkého loga', '.intro h1', '', '.hero'],
  ['logoFooter', 'Barva loga v patičce', 'footer .brand', '', 'footer'],
];
// Výchozí barva nápisu se liší podle pozadí, proto ji čteme přímo ze stránky.
const shown = (el) => '#' + getComputedStyle(el).color.match(/\d+/g).slice(0, 3).map((n) => (+n).toString(16).padStart(2, '0')).join('');
const TEXT = {
  name: 'Název webu', tagline: 'Věta pod nadpisem',
  navGallery: 'Položka v menu', navSale: 'Položka v menu', navAbout: 'Položka v menu', navContact: 'Položka v menu', contactTitle: 'Nadpis kontaktu', contactText: 'Věta u kontaktu', phone: 'Telefonní číslo', email: 'E-mail', instagram: 'Instagram (uživatelské jméno)', allTitle: 'Nadpis nad obrázky', btnAll: 'Text tlačítka', galleryTitle: 'Nadpis u nabídky', galleryText: 'Věta vedle printů a kalendářů',
  howTitle: 'Nadpis o nákupu', helloTitle: 'Nadpis představení',
  buyPaper: 'Papír (jaký je a jeho gramáž)', buyShip: 'Doprava (způsob a cena)', buyTime: 'Doba dodání', buyPay: 'Platba',
  emailName: 'Označení e-mailu', phoneName: 'Označení telefonu', instagramName: 'Označení Instagramu',
  helloBtn: 'Text tlačítka', aboutIg: 'Text tlačítka na Instagram', aboutMail: 'Text tlačítka na e-mail', about: 'O mně (nový řádek = nový odstavec)', saleLead: 'Věta pod nadpisem',
  'cat|title': 'Název karty', 'cat|text': 'Popisek karty', 'w:title': 'Název obrazu', 'w:description': 'Popis obrazu', 'w:year': 'Rok',
};
const LONG = ['buyPaper', 'buyShip', 'buyTime', 'buyPay', 'about', 'w:description'];
// Texty, které píše web sám: mění se u nich jen velikost. Poslední údaj říká, kam patří tužka.
const SIZES = [
  ['cap', 'Popisky u obrázků', '.work .cap', 'grid'],
  ['heading', 'Nadpis složky', '.sale > h1:not([data-edit])', 'in'],
  ['filters', 'Přepínání složek', '.filters', 'chip'],
  ['howBtn', 'Tlačítko', '.how .btn', 'after'],
  ['aboutBtn', 'Tlačítka', '.about .actions', 'chip'],
  ['sold', 'Prodáno', '.info .sold', 'in'],
  ['sizeTitle', 'Nadpis výběru velikosti', '#zajem fieldset:not(.variants) legend', 'in'],
  ['sizeList', 'Velikosti a ceny', '#zajem fieldset:not(.variants) label', 'in'],
  ['trim', 'Poznámka o oříznutí', '.trim', 'in'],
  ['variantTitle', 'Nadpis výběru provedení', '#zajem .variants legend', 'in'],
  ['variantList', 'Provedení', '#zajem .variants label > span', 'in'],
  ['count', 'Počet kusů', '.count > label', 'in'],
  ['total', 'Cena', '.total', 'chip'],
  ['order', 'Tlačítko Mám zájem', '#zajem > .btn', 'chip'],
  ['pager', 'Předchozí a další', '.pager:has(a)', 'chip'],
  ['footLogo', 'Logo v patičce', 'footer .brand', 'chip'],
  ['footLinks', 'Odkazy v patičce', 'footer .links', 'chip'],
  ['footYear', 'Rok v patičce', 'footer .small', 'in'],
];
const titleFor = (key) => TEXT[key] || (key.startsWith('how_') ? 'Krok nákupu' : key.endsWith('Name') ? 'Název bodu' : 'Text bodu');
const isLong = (key) => LONG.includes(key) || /^(how|buy)_\w+$/.test(key) && !key.endsWith('Name');
const PENCIL = '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M4 20l1-5L16 4l4 4L9 19z M14 6l4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';

// Kam se ukládá barva nápisu. Logo má vlastní klíče, podle toho, kde stojí.
function colorSlot(el) {
  const key = el.dataset.edit, site = store.content.site;
  if (key === 'name') return [site, el.matches('.brand') ? 'logoTop' : 'logoHero'];
  if (!key.startsWith('w:')) return [(site.colors ||= {}), key];
  const w = work();
  return w ? [(w.colors ||= {}), key.slice(2)] : null;
}
// Kam se ukládá velikost nápisu. Nadpis stránky má vlastní, i když má stejný text jako položka v menu.
function sizeSlot(el) {
  const key = el.dataset.edit, site = store.content.site;
  if (key.startsWith('w:')) { const w = work(); return w ? [w, key.slice(2)] : null; }
  if (key === 'name') return [site, el.matches('.brand') ? 'logoTop' : 'logoHero'];
  return [site, key.startsWith('nav') && el.tagName === 'H1' ? key + '|h1' : key];
}
// Názvy políček a kontaktů měly dřív jednu společnou velikost; platí, dokud nedostanou vlastní.
const sharedSize = (key) => store.content.site.sizes?.[key.startsWith('how_') ? 'howToBuy' : /^buy\w+Name$/.test(key) ? 's|buyLabels' : /^(email|phone|instagram)Name$/.test(key) ? 's|contactLabels' : ''];
const sizeOfText = (el) => { const slot = sizeSlot(el); return percent(slot?.[0].sizes?.[slot[1]] ?? sharedSize(el.dataset.edit), 50, 200); };
function zoomText(el, size) {
  el.style.zoom = size === 100 ? '' : size / 100;
  if (size === 100) el.style.removeProperty('--z'); else el.style.setProperty('--z', size / 100);
}
// Velikost kolečka s číslem: vlastní, nebo společná pro všechna.
const circleOf = (key) => { const sizes = store.content.site.sizes; return percent(sizes?.['n|' + key] ?? sizes?.['n|all'], 50, 200); };
const setCircle = (el, size) => (size === 100 ? el.style.removeProperty('--num') : el.style.setProperty('--num', size / 100));
function paintText() {
  for (const el of document.querySelectorAll('[data-point]')) setCircle(el, circleOf(el.dataset.point));
  for (const [key, , where] of SIZES) for (const el of document.querySelectorAll(where)) zoomText(el, percent(store.content.site.sizes?.['s|' + key], 50, 200));
  for (const el of document.querySelectorAll('[data-edit]')) {
    zoomText(el, sizeOfText(el));
    if (el.dataset.edit === 'name') continue;
    const slot = colorSlot(el), value = slot?.[0][slot[1]] || (el.dataset.edit.startsWith('how_') ? store.content.site.colors?.howToBuy : '');
    // Vybraná položka menu má tmavý podklad, tam necháváme bílé písmo.
    el.style.color = isHex(value) && !el.matches('nav a[aria-current]') ? value : '';
  }
}

export function paint() {
  const site = store.content.site;
  paintText();
  for (const [key, , where] of PARTS) {
    const value = isHex(site[key]) ? site[key] : '';
    for (const el of document.querySelectorAll(where)) {
      if (key.startsWith('logo')) {
        // Na barevném pozadí obrazu, kde by logo zaniklo, zůstane tmavé (nebo bílé).
        const wall = el.closest('.wall')?.style.getPropertyValue('--wall').trim();
        el.style.color = value && isHex(wall) && contrast(value, wall) < 3 ? '' : value;
        continue;
      }
      if (key.startsWith('ico_')) { el.style.background = value; continue; }
      if (key === 'heroBg' || key === 'heroBlob') {
        const name = key === 'heroBg' ? '--hero' : '--blob';
        if (value) el.style.setProperty(name, value); else el.style.removeProperty(name);
        if (key === 'heroBg') el.querySelector('.intro')?.classList.toggle('dark', !!value && isDark(value));
        continue;
      }
      if (value) el.style.setProperty('--fill', value); else el.style.removeProperty('--fill');
      el.classList.toggle('filled', !!value);
      el.classList.toggle('dark', !!value && isDark(value));
    }
  }
}

let editing = false, timer, bar, note = '';
const flush = async () => { clearTimeout(timer); timer = 0; await store.saveDraft().catch(() => { note = 'V zařízení došlo místo.'; }); };
const save = () => { store.isDraft = true; note = ''; clearTimeout(timer); timer = setTimeout(flush, 250); };
addEventListener('pagehide', () => { if (timer) flush(); });

export const allowed = () => config.demo || !!access.get();
// Před první úpravou si vezmeme nejnovější obsah, aby se zveřejněním nic nepřepsalo.
export async function startEditing() {
  if (!store.isDraft && !config.demo) {
    const { content, sha } = await fetchContent(access.get());
    store.content = content;
    store.baseSha = sha;
  }
  editing = true;
}

const make = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };

export function designer(rerender) {
  bar?.remove(); bar = null; document.body.style.paddingBottom = '';
  const onSite = !document.body.classList.contains('is-admin');
  document.body.classList.toggle('editing', editing && onSite && allowed());
  if (!allowed() || !onSite) return;
  bar = make('<div class="designer"></div>');
  document.body.append(bar);
  drawBar(rerender);
  if (editing) decorate(rerender);
}

const work = () => store.content.works.find((w) => location.hash === '#obraz-' + w.id);

function decorate(rerender) {
  const site = store.content.site;
  for (const el of document.querySelectorAll('[data-edit]')) {
    const key = el.dataset.edit, own = key.startsWith('w:'), [group, part, name] = key.split('|');
    const card = group === 'cat', label = card ? TEXT[`cat|${part}`] : titleFor(key);
    const b = make(`<button type="button" class="pencil" aria-label="Upravit: ${label}" title="${label}">${PENCIL}</button>`);
    b.dataset.key = key;
    b.onclick = (e) => {
      e.preventDefault();
      const target = own ? work() : card ? ((site.cats ||= {})[name] ||= {}) : site, field = own ? key.slice(2) : card ? part : key;
      const [bag, slot] = colorSlot(el);
      editText(label, target[field] || (own || isLong(key) || ['phone', 'email', 'instagram'].includes(key) ? '' : el.textContent.trim()), isLong(key), el, bag[slot], async (value, color, size) => {
        if (size) {
          const [owner, name] = sizeSlot(el);
          owner.sizes ||= {};
          if (size === 100 && !sharedSize(key)) delete owner.sizes[name]; else owner.sizes[name] = size;
        }
        if (color) bag[slot] = color;
        else if (color === null) delete bag[slot];
        if (value) target[field] = value;
        else if (key !== 'name') target[field] = '';
        save(); await flush(); await rerender();
        document.querySelector(`[data-key="${CSS.escape(key)}"]`)?.focus({ preventScroll: true });
      });
    };
    // U nadpisů a odstavců patří tužka na konec řádku, jinde hned za prvek.
    if (/^(H1|H2|H3|P|DT|SPAN)$/.test(el.tagName)) el.append(b); else el.after(b);
  }
  for (const [key, label, where, place] of SIZES) {
    const all = document.querySelectorAll(where), [el] = all;
    if (!el) continue;
    const title = `Velikost: ${label}`;
    const b = make(place === 'grid' || place === 'chip' ? `<button type="button" class="tool size-tool">${PENCIL}${title}</button>` : `<button type="button" class="pencil size-pencil" aria-label="${title}" title="${title}">${PENCIL}</button>`);
    b.dataset.size = key;
    b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); editSize(label, 's|' + key, all, rerender); };
    if (place === 'grid') document.querySelector('.grid').before(b); else if (place === 'in') el.append(b); else el.after(b);
  }
  const order = document.querySelector('#zajem > .btn');
  if (order) {
    const b = make(`<button type="button" class="tool" data-ask>${PENCIL}Zpráva po kliknutí</button>`);
    b.onclick = () => editAsk(rerender);
    order.after(b);
  }
  for (const list of document.querySelectorAll('[data-points]')) points(list, rerender);
  // Barvy: tlačítko v rohu každé části.
  const tools = new Map();
  for (const [key, label, where, usual, section = where] of PARTS) {
    const el = document.querySelector(where);
    if (!el) continue;
    const fallback = usual || shown(el);
    const area = document.querySelector(section);
    const host = section === '.hero' ? area.querySelector('.intro') : area;
    if (!tools.has(host)) { const box = make('<div class="tools"></div>'); host.append(box); tools.set(host, box); }
    const b = make(`<button type="button" class="tool" data-part="${key}">${PENCIL}<i style="background:${isHex(site[key]) ? site[key] : fallback}"></i>${label}</button>`);
    b.onclick = () => openWheel(isHex(site[key]) ? site[key] : fallback, {
      title: label,
      onPick: (c) => { site[key] = c; b.querySelector('i').style.background = c; save(); paint(); },
      onClose: async () => { await flush(); drawBar(rerender); },
      onReset: async () => { delete site[key]; save(); await flush(); await rerender(); },
    });
    tools.get(host).append(b);
  }
  for (const el of document.querySelectorAll('.cat')) cardPhoto(el, rerender);
  for (const list of document.querySelectorAll('.grid')) cardOrder([...list.querySelectorAll('.work')], rerender);
  const folder = /^#(tvorba|prodej)-(.+)$/.exec(location.hash);
  if (folder) addSlot(decodeURIComponent(folder[2]), rerender);
  const about = document.querySelector('.about');
  if (about) photoSlots(about, rerender);
  // Stránka jednoho obrazu: barva pozadí, paleta a zbytek ve správě.
  const w = work(), wallEl = document.querySelector('.wall');
  if (!w || !wallEl) return;
  const repaint = () => { const c = backdrop(w); wallEl.style.setProperty('--wall', c); wallEl.classList.toggle('dark', isDark(c)); };
  const box = make(`<div class="actions"><button type="button" class="tool">${PENCIL}<i style="background:${backdrop(w)}"></i>Barva pozadí</button><a class="tool" href="#sprava-obraz-${w.id}">${PENCIL}Ceny a ostatní</a></div>`);
  box.querySelector('button').onclick = () => openWheel(backdrop(w), {
    title: 'Pozadí obrazu',
    onPick: (c) => { w.bg = c; box.querySelector('i').style.background = c; save(); repaint(); },
    onClose: async () => { await flush(); drawBar(rerender); },
    onReset: async () => { delete w.bg; save(); await flush(); await rerender(); },
  });
  document.querySelector('.info').prepend(box);
  // Velikost a tvar fotky.
  const figure = document.querySelector('.detail figure');
  const photoBox = make(`<div class="photo-tools"><label>Velikost fotky<input type="range" min="40" max="100" step="5" value="${sizeOf(w)}"></label>${kindOf(w) === 'Kalendáře' ? '' : `<label><input type="checkbox" ${isNative(w) ? 'checked' : ''}>V přehledu v původním formátu</label>`}</div>`);
  const [range, native] = photoBox.querySelectorAll('input');
  range.oninput = () => { w.size = +range.value; figure.style.setProperty('--k', w.size / 100); save(); };
  range.onchange = async () => { await flush(); drawBar(rerender); };
  if (native) native.onchange = async () => { w.native = native.checked; save(); await flush(); drawBar(rerender); };
  document.querySelector('.info').insertBefore(photoBox, box.nextSibling);
  if (kindOf(w) === 'Kalendáře') workPhotos(w, figure, rerender);
  if (kindOf(w) === 'Kalendáře') variantPhotos(w, rerender);
  const swatches = document.querySelector('.swatches');
  if (swatches) {
    const pencil = make(`<button type="button" class="pencil" data-key="palette" aria-label="Upravit barvy obrazu" title="Upravit barvy obrazu">${PENCIL}</button>`);
    // Upravují se barvy té fotky, která je zrovna vidět.
    const shown = () => swatches.photo || w;
    pencil.onclick = () => editPalette(shown(), rerender);
    swatches.append(pencil);
    swatches.removeAttribute('role');
    const chips = () => swatches.querySelectorAll('i').forEach((chip, i) => {
      const photo = shown();
      chip.tabIndex = 0; chip.setAttribute('role', 'button'); chip.setAttribute('aria-label', `Upravit barvu palety ${i + 1}`);
      chip.onclick = () => openWheel(photo.palette[i], { title: `Paleta, barva ${i + 1}`, onPick: (c) => { photo.palette[i] = c; chip.style.background = c; save(); }, onClose: async () => { await flush(); drawBar(rerender); } });
      chip.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); chip.click(); } };
    });
    chips();
    swatches.addEventListener('palette', chips);
  }
}

// Šipky na kartách mění pořadí kalendářů a obrazů přímo v přehledu.
function cardOrder(cards, rerender) {
  if (cards.length < 2) return;
  const idOf = (card) => card.getAttribute('href').slice('#obraz-'.length);
  cards.forEach((card, i) => {
    const box = make('<span class="order-tools"></span>'), name = card.querySelector('strong').textContent;
    for (const [by, sign, text] of [[-1, '←', 'dopředu'], [1, '→', 'dozadu']]) {
      const b = make(`<button type="button" class="tool" data-order="${by}" aria-label="Posunout ${text}: ${esc(name)}" title="Posunout ${text}" ${cards[i + by] ? '' : 'disabled'}>${sign}</button>`);
      b.onclick = async () => {
        const all = store.content.works, id = idOf(card), [moved] = all.splice(all.findIndex((w) => w.id === id), 1);
        all.splice(all.findIndex((w) => w.id === idOf(cards[i + by])) + (by > 0 ? 1 : 0), 0, moved);
        save(); await flush(); await rerender();
        const again = document.querySelector(`.work[href="#obraz-${CSS.escape(id)}"]`);
        (again?.querySelector(`[data-order="${by}"]:enabled`) || again?.querySelector('[data-order]:enabled'))?.focus({ preventScroll: true });
      };
      box.append(b);
    }
    // Klepnutí vedle šipek (i na vypnutou) nesmí otevřít obraz.
    box.onclick = (e) => { e.preventDefault(); e.stopPropagation(); };
    card.append(box);
  });
}

// Políčko s plusem ve složce: nová fotka se rovnou zařadí mezi kalendáře (nebo printy) k prodeji.
function addSlot(kind, rerender) {
  const main = document.querySelector('main.sale');
  let list = main.querySelector('.grid');
  if (!list) { main.querySelector(':scope > p.lead')?.remove(); list = make('<div class="grid"></div>'); main.append(list); }
  const calendar = kind === 'Kalendáře', text = calendar ? 'Přidat kalendář' : 'Přidat obrázek';
  const tile = make(`<label class="slot"><b aria-hidden="true">+</b><span>${text}</span><input type="file" accept="image/*" multiple></label>`);
  tile.querySelector('input').onchange = async (e) => {
    const files = [...e.target.files], added = [], failed = [];
    if (!files.length) return;
    e.target.disabled = true;
    tile.querySelector('span').textContent = 'Nahrávám…';
    for (const file of files) {
      try {
        const img = await prepareImage(file), base = `images/${newId()}${newId()}`;
        await store.addFile(`${base}.jpg`, img.full);
        await store.addFile(`${base}-m.jpg`, img.thumb);
        added.push({ id: newId(), title: calendar ? 'Kalendář' : '', description: '', year: String(new Date().getFullYear()), category: kind, status: 'sale',
          prices: defaultPrices(kind), image: `${base}.jpg`, thumb: `${base}-m.jpg`, w: img.w, h: img.h, palette: img.palette });
      } catch (err) { failed.push(err.message); }
    }
    if (added.length) { store.content.works.push(...added); save(); await flush(); }
    // Jednu novou fotku rovnou otevřeme, ať jde doplnit název a cena.
    if (added.length === 1 && !failed.length) location.hash = 'sprava-obraz-' + added[0].id;
    else { await rerender(); if (failed.length) { note = failed.join(' '); drawBar(rerender); } }
  };
  list.append(tile);
}

// Fotka na kartě: vlastní, nebo (když žádná není) první obrázek z dané nabídky.
function cardPhoto(el, rerender) {
  const site = store.content.site, name = el.dataset.cat;
  const commit = async () => { save(); await flush(); await rerender(); };
  const box = make(`<div class="cat-tools"><label class="tool">${PENCIL}<span>Změnit fotku</span><input type="file" accept="image/*"></label></div>`);
  box.querySelector('input').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    box.querySelector('span').textContent = 'Nahrávám…';
    try {
      const img = await prepareImage(file), path = `photos/${newId()}${newId()}.jpg`;
      await store.addFile(path, img.thumb);
      ((site.cats ||= {})[name] ||= {}).image = path;
      await commit();
    } catch (err) { note = err.message; drawBar(rerender); }
  };
  if (site.cats?.[name]?.image) {
    const b = make('<button type="button" class="tool">Původní</button>');
    b.onclick = () => { delete site.cats[name].image; commit(); };
    box.append(b);
  }
  el.append(box);
}

// Fotky na stránce „O mně“: hlavní nahoře a další v mřížce. Ukládají se do složky photos/.
function photoSlots(about, rerender) {
  const site = store.content.site;
  const commit = async () => { save(); await flush(); await rerender(); };
  async function add(input, place) {
    const files = [...input.files], failed = [];
    input.disabled = true;
    input.parentElement.querySelector('span').textContent = 'Nahrávám…';
    for (const file of files) {
      try {
        const img = await prepareImage(file), path = `photos/${newId()}${newId()}.jpg`;
        await store.addFile(path, img.thumb);
        place(path);
      } catch (e) { failed.push(e.message); }
    }
    await commit();
    if (failed.length) { note = failed.join(' '); drawBar(rerender); }
  }
  const slot = (text, place, many) => {
    const el = make(`<label class="slot"><b aria-hidden="true">+</b><span>${text}</span><input type="file" accept="image/*" ${many ? 'multiple' : ''}></label>`);
    el.querySelector('input').onchange = (e) => add(e.target, place);
    return el;
  };
  const remover = (label, run) => {
    const b = make(`<button type="button" class="tool remove" aria-label="${label}">Odebrat</button>`);
    b.onclick = () => { run(); commit(); };
    return b;
  };

  const main = about.querySelector(':scope > .blob');
  about.classList.add('has-photo');
  const holder = make('<div class="portrait-slot"></div>');
  if (main) {
    main.replaceWith(holder);
    holder.append(main, remover('Odebrat hlavní fotku', () => { site.portrait = ''; }));
  } else {
    holder.append(slot('Hlavní fotka', (path) => { site.portrait = path; }));
    about.prepend(holder);
  }

  let list = about.querySelector('.photos');
  if (!list) { list = make('<ul class="photos"></ul>'); about.append(list); }
  [...list.children].forEach((li, i) => li.append(remover(`Odebrat fotku ${i + 1}`, () => { site.photos.splice(i, 1); })));
  for (let i = Math.max(1, 3 - list.children.length); i > 0; i--) {
    const li = document.createElement('li');
    li.append(slot('Přidat fotku', (path) => { (site.photos ||= []).push(path); }, true));
    list.append(li);
  }
}

// Fotky provedení (vazba, spony) zvlášť pro každou fotku kalendáře.
function variantPhotos(w, rerender) {
  const box = document.querySelector('#zajem .variants');
  if (!box) return;
  box.querySelector('legend').after(make('<p class="small">Fotky provedení se mění samy podle velké fotky. Chceš-li u některé jinou, přepni na ni šipkou a nahraj ji tady.</p>'));
  const tools = [...box.querySelectorAll('label:has([type=radio])')].map((label, k) => {
    const name = label.querySelector('span').textContent.trim().replace(/"/g, '');
    const row = make(`<div class="variant-tools"><button type="button" class="tool" data-use aria-label="${esc(name)}: použít velkou fotku">Použít velkou fotku</button><label class="tool"><span>Nahrát jinou</span><input type="file" accept="image/*" aria-label="${esc(name)}: nahrát jinou fotku"></label><button type="button" class="tool" data-off aria-label="${esc(name)}: odebrat fotku">Odebrat</button></div>`);
    const [use, off] = row.querySelectorAll('button'), input = row.querySelector('input'), text = row.querySelector('span');
    const put = async (photo, path) => {
      const v = [...(photo.v || [])];
      v[k] = path;
      photo.v = Array.from(v, (x) => x || '');
      if (!photo.v.some(Boolean)) delete photo.v;
      save(); await flush(); drawBar(rerender);
      box.dispatchEvent(new Event('change-photo'));
    };
    use.onclick = () => put(box.photo, box.photo.image);
    off.onclick = () => put(box.photo, '');
    input.onchange = async () => {
      const photo = box.photo, [file] = input.files;
      if (!file) return;
      input.disabled = true; text.textContent = 'Nahrávám…';
      try {
        const img = await prepareImage(file), path = `photos/${newId()}${newId()}.jpg`;
        await store.addFile(path, img.full);
        await put(photo, path);
      } catch (e) { note = e.message; drawBar(rerender); }
      input.disabled = false; input.value = ''; text.textContent = 'Nahrát jinou';
    };
    label.after(row);
    return { use, off, k };
  });
  const refresh = () => tools.forEach(({ use, off, k }) => {
    const own = box.photo.v?.[k];
    use.disabled = own === box.photo.image; off.hidden = !own;
  });
  box.addEventListener('month', refresh);
  box.dispatchEvent(new Event('change-photo'));
}

// Další fotky kalendáře (jednotlivé měsíce) pod velkou fotkou.
function workPhotos(w, figure, rerender) {
  const commit = async () => { save(); await flush(); await rerender(); };
  let list = figure.querySelector('.shots');
  if (!list) { list = make('<ul class="shots"></ul>'); figure.append(list); }
  // Hlavní fotka je první v pořadí, ostatní jsou za ní.
  const items = [...list.children], all = [{ image: w.image, thumb: w.thumb, w: w.w, h: w.h, palette: w.palette, v: w.v }, ...(w.photos || [])];
  const reorder = async (order, focus) => {
    const [first, ...rest] = order;
    if (first.image !== w.image) {
      // Rozměry fotek nahraných dřív známe jen z náhledu.
      const img = items[all.indexOf(first)].querySelector('img');
      await img.decode().catch(() => {});
      const palette = first.palette || await paletteOf(img.src).catch(() => w.palette);
      Object.assign(w, { image: first.image, thumb: first.thumb, w: first.w || img.naturalWidth || w.w, h: first.h || img.naturalHeight || w.h, palette, v: first.v });
    }
    w.photos = rest;
    await commit();
    if (focus) document.querySelector(focus)?.focus({ preventScroll: true });
  };
  if (all.length > 1) items.forEach((li, i) => {
    const tools = make('<div class="shot-tools"></div>');
    const button = (cls, label, html, off, run) => {
      const b = make(`<button type="button" class="tool ${cls}" aria-label="${label}" title="${label}" ${off ? 'disabled' : ''}>${html}</button>`);
      b.onclick = run;
      tools.append(b);
    };
    const move = (to) => () => { const order = [...all]; order.splice(to, 0, ...order.splice(i, 1)); reorder(order, `.shots li:nth-child(${to + 1}) .${to < i ? 'left' : 'right'}:enabled, .shots li:nth-child(${to + 1}) .tool:enabled`); };
    button('left', `Posunout fotku ${i + 1} dopředu`, '←', i === 0, move(i - 1));
    button('right', `Posunout fotku ${i + 1} dozadu`, '→', i === all.length - 1, move(i + 1));
    button('remove', `Odebrat fotku ${i + 1}`, 'Odebrat', false, () => reorder(all.filter((_, k) => k !== i)));
    li.append(tools);
  });
  const li = document.createElement('li');
  li.append(make('<label class="slot"><b aria-hidden="true">+</b><span>Přidat fotky</span><input type="file" accept="image/*" multiple></label>'));
  const input = li.querySelector('input'), text = li.querySelector('span');
  input.onchange = async () => {
    const files = [...input.files], failed = [];
    if (!files.length) return;
    input.disabled = true;
    for (const [i, file] of files.entries()) {
      text.textContent = `Nahrávám ${i + 1} z ${files.length}…`;
      try {
        const img = await prepareImage(file), base = `photos/${newId()}${newId()}`;
        await store.addFile(`${base}.jpg`, img.full);
        await store.addFile(`${base}-m.jpg`, img.thumb);
        (w.photos ||= []).push({ image: `${base}.jpg`, thumb: `${base}-m.jpg`, w: img.w, h: img.h, palette: img.palette });
      } catch (e) { failed.push(e.message); }
    }
    await commit();
    if (failed.length) { note = failed.join(' '); drawBar(rerender); }
  };
  list.append(li);
}

// Všechny barvy obrazu vedle sebe, každá otevře barevné kolo.
function editPalette(w, rerender) {
  const d = dialog(`<strong>Barvy použité na obraze</strong><p>Klepněte na barvu, kterou chcete změnit.</p>
    <div class="palette-edit">${w.palette.map((c, i) => `<input type="color" data-i="${i}" value="${isHex(c) ? c : '#999999'}" aria-label="Barva ${i + 1}">`).join('')}</div>
    <div class="actions"><button type="button" class="btn" data-cancel>Hotovo</button></div>`);
  d.oninput = (e) => {
    const i = e.target.dataset.i;
    if (i === undefined) return;
    w.palette[+i] = e.target.value;
    document.querySelectorAll('.swatches i')[+i].style.background = e.target.value;
    save();
  };
  d.addEventListener('close', async () => { await flush(); drawBar(rerender); });
}

function dialog(html) {
  const d = make(`<dialog class="edit-box">${html}</dialog>`);
  document.body.append(d);
  d.onclose = () => d.remove();
  d.querySelector('[data-cancel]').onclick = () => d.close();
  d.showModal();
  return d;
}

// Body v části Jak nakoupit: přidat, odebrat, posunout a velikost kolečka.
function points(list, rerender) {
  const site = store.content.site, kind = list.dataset.points, [slot] = POINTS[kind], keys = pointsOf(site, kind);
  const apply = async (order, focus) => {
    site[slot] = order;
    save(); await flush(); await rerender();
    document.querySelector(focus)?.focus({ preventScroll: true });
  };
  list.querySelectorAll('[data-point]').forEach((item) => {
    const key = item.dataset.point, i = keys.indexOf(key), text = item.querySelector(`[data-edit="${key}${kind === 'buy' ? 'Name' : ''}"]`).textContent.trim();
    const box = make('<div class="point-tools"></div>');
    const button = (cls, label, html, off, run) => {
      const b = make(`<button type="button" class="tool ${cls}" title="${label}" ${off ? 'disabled' : ''}>${html}</button>`);
      b.setAttribute('aria-label', `${label}: ${text}`);
      b.onclick = run; box.append(b);
    };
    const move = (to, side) => () => { const order = [...keys]; order.splice(to, 0, ...order.splice(i, 1)); apply(order, `[data-point="${key}"] .${side}:enabled, [data-point="${key}"] .tool:enabled`); };
    button('left', 'Posunout dopředu', '←', i === 0, move(i - 1, 'left'));
    button('right', 'Posunout dozadu', '→', i === keys.length - 1, move(i + 1, 'right'));
    button('circle', 'Velikost kolečka', 'Kolečko', false, () => editCircle(key, item, rerender));
    button('remove', 'Odebrat', 'Odebrat', false, () => {
      const remove = () => {
        for (const k of [key, key + 'Name']) { delete site[k]; delete site.sizes?.[k]; delete site.colors?.[k]; }
        delete site.sizes?.['n|' + key];
        apply(keys.filter((k) => k !== key), `[data-add="${kind}"]`);
      };
      if (!String(site[key] || '').trim()) return remove();
      const d = dialog(`<form method="dialog"><strong>Odebrat tento bod?</strong><p class="point-name"></p><div class="actions"><button class="btn">Odebrat</button><button type="button" class="btn quiet" data-cancel>Nechat</button></div></form>`);
      d.querySelector('.point-name').textContent = text;
      d.querySelector('form').onsubmit = (e) => { e.preventDefault(); d.close(); remove(); };
    });
    item.append(box);
  });
  const add = make(`<button type="button" class="tool size-tool" data-add="${kind}">+ ${kind === 'how' ? 'Přidat krok' : 'Přidat bod'}</button>`);
  add.onclick = () => {
    const key = `${kind}_${newId()}`, last = keys.at(-1);
    // Nový bod vypadá stejně jako ten poslední.
    if (last) for (const bag of [site.sizes, site.colors]) for (const end of ['', 'Name']) if (bag?.[last + end]) bag[key + end] = bag[last + end];
    if (last && site.sizes?.['n|' + last]) site.sizes['n|' + key] = site.sizes['n|' + last];
    apply([...keys, key], `[data-key="${key}${kind === 'buy' ? 'Name' : ''}"]`);
  };
  list.after(add);
}
function editCircle(key, item, rerender) {
  const site = store.content.site, before = circleOf(key), all = document.querySelectorAll('[data-point]');
  const d = dialog(`<form method="dialog"><strong>Kolečko s číslem</strong>
    <label class="text-size"><span>Velikost: <output>${before} %</output></span><input type="range" min="50" max="200" step="5" value="${before}" data-size></label>
    <label class="check-all"><input type="checkbox" checked> Použít u všech koleček</label>
    <div class="actions"><button class="btn">Uložit</button><button type="button" class="btn quiet" data-cancel>Zrušit</button></div></form>`);
  const range = d.querySelector('[data-size]'), every = d.querySelector('[type=checkbox]');
  let saved = false;
  const show = () => all.forEach((el) => setCircle(el, el === item || every.checked ? +range.value : circleOf(el.dataset.point)));
  d.oninput = () => { d.querySelector('output').textContent = range.value + ' %'; show(); };
  d.addEventListener('close', () => { if (!saved) all.forEach((el) => setCircle(el, circleOf(el.dataset.point))); });
  d.querySelector('form').onsubmit = async (e) => {
    e.preventDefault(); saved = true; d.close();
    const sizes = (site.sizes ||= {});
    if (every.checked) {
      for (const k of Object.keys(sizes)) if (k.startsWith('n|')) delete sizes[k];
      sizes['n|all'] = +range.value;
    } else sizes['n|' + key] = +range.value;
    paint(); save(); await flush(); drawBar(rerender);
  };
}

// Okno jen s velikostí; posouvání je hned vidět na stránce.
function editSize(label, key, all, rerender) {
  const site = store.content.site, before = percent(site.sizes?.[key], 50, 200);
  const d = dialog(`<form method="dialog"><strong>${label}</strong>
    <label class="text-size"><span>Velikost písma: <output>${before} %</output></span><input type="range" min="50" max="200" step="5" value="${before}" data-size></label>
    <div class="actions"><button class="btn">Uložit</button><button type="button" class="btn quiet" data-cancel>Zrušit</button></div></form>`);
  const range = d.querySelector('[data-size]'), show = (size) => all.forEach((el) => zoomText(el, size));
  let saved = false;
  range.oninput = () => { d.querySelector('output').textContent = range.value + ' %'; show(+range.value); };
  d.addEventListener('close', () => { if (!saved) show(before); });
  d.querySelector('form').onsubmit = async (e) => {
    e.preventDefault(); saved = true; d.close();
    site.sizes ||= {};
    if (+range.value === 100) delete site.sizes[key]; else site.sizes[key] = +range.value;
    save(); await flush(); drawBar(rerender);
  };
}

// Okno, které se kupujícímu otevře po kliknutí na Mám zájem.
function editAsk(rerender) {
  const site = store.content.site, now = askTexts(site);
  const d = dialog(`<form method="dialog"><h2>Zpráva po kliknutí na Mám zájem</h2>
    <label>Nadpis okna<input type="text" name="askTitle"></label><label>Věta pod nadpisem<input type="text" name="askHint"></label>
    <label>Předepsaná zpráva<textarea name="askText" rows="4"></textarea></label>
    <p class="small">Místo [obraz] se samo doplní, co si člověk vybral: název, velikost, počet kusů a cena. Platí pro všechny obrazy i kalendáře.</p>
    <div class="actions"><button class="btn">Uložit</button><button type="button" class="btn quiet" data-cancel>Zrušit</button></div>
    <button type="button" class="plain" data-usual>Vrátit původní texty</button></form>`);
  const form = d.querySelector('form'), keys = Object.keys(now), fill = (texts) => { for (const k of keys) form.elements[k].value = texts[k]; };
  fill(now);
  form.elements.askText.focus();
  d.querySelector('[data-usual]').onclick = () => fill(askTexts({ instagram: site.instagram }));
  form.onsubmit = async (e) => {
    e.preventDefault();
    const usual = askTexts({ instagram: site.instagram });
    for (const k of keys) { const v = form.elements[k].value.trim(); if (v && v !== usual[k]) site[k] = v; else delete site[k]; }
    d.close(); save(); await flush(); await rerender();
    document.querySelector('[data-ask]')?.focus({ preventScroll: true });
  };
}
function editText(title, value, long, el, color, done) {
  const d = dialog(`<form method="dialog"><label for="edit-text"></label>${long ? '<textarea id="edit-text" rows="7"></textarea>' : '<input id="edit-text" type="text">'}
    <div class="text-color"><label><input type="color">Barva písma</label><button type="button" class="plain" data-original>Původní barva</button></div>
    <label class="text-size"><span>Velikost písma: <output></output></span><input type="range" min="50" max="200" step="5" data-size></label>
    <div class="actions"><button class="btn">Uložit</button><button type="button" class="btn quiet" data-cancel>Zrušit</button></div></form>`);
  d.querySelector('label').textContent = title;
  const input = d.querySelector('#edit-text');
  input.value = value;
  input.focus();
  // Nová barva je vidět hned; uloží se až tlačítkem Uložit.
  const picker = d.querySelector('input[type=color]'), before = el.style.color;
  let chosen, saved = false;
  picker.value = isHex(color) ? color : shown(el);
  picker.oninput = () => { chosen = picker.value; el.style.color = chosen; };
  d.querySelector('[data-original]').onclick = () => { chosen = null; el.style.color = ''; picker.value = shown(el); };
  const range = d.querySelector('[data-size]'), out = d.querySelector('output'), sizeBefore = sizeOfText(el);
  let size;
  range.value = sizeBefore; out.textContent = sizeBefore + ' %';
  range.oninput = () => { size = +range.value; out.textContent = size + ' %'; zoomText(el, size); };
  d.addEventListener('close', () => { if (!saved) { el.style.color = before; zoomText(el, sizeBefore); } });
  d.querySelector('form').onsubmit = (e) => { e.preventDefault(); const v = input.value.trim(); saved = true; d.close(); done(v, chosen, size); };
}

function fonts(rerender) {
  const site = store.content.site;
  const select = (key, label, fallback, skip) => `<label>${label}<select data-font="${key}">${Object.entries(FONTS).filter(([k]) => k !== skip)
    .map(([k, [name]]) => `<option value="${k}" ${k === (site[key] || fallback) ? 'selected' : ''}>${name}</option>`).join('')}</select></label>`;
  const d = dialog(`<strong>Písmo</strong>${select('fontTitle', 'Nadpisy', 'gabarito')}${select('fontText', 'Ostatní text', 'figtree', 'caveat')}<p>Velikost změníte u každého textu zvlášť, jeho tužkou.</p>
    <div class="actions"><button type="button" class="btn" data-cancel>Hotovo</button></div>`);
  d.oninput = (e) => { site[e.target.dataset.font] = e.target.value; applyFonts(site); save(); };
  d.addEventListener('close', async () => { await flush(); drawBar(rerender); });
}

function drawBar(rerender) {
  if (!bar) return;
  bar.classList.toggle('open', editing);
  bar.innerHTML = !editing
    ? `<button type="button" class="btn" data-do="start">${PENCIL} Upravit web</button>`
    : `<p role="status">${note || (store.isDraft ? 'Změny zatím vidíte jen vy.' : 'Klepněte na tužku u toho, co chcete změnit.')}</p>
      <div><button type="button" class="btn quiet" data-do="fonts">Písmo</button><a class="btn quiet" href="#sprava-texty">Fotka a kontakt</a><a class="btn quiet" href="#sprava">Obrazy</a>
      ${store.isDraft ? '<button type="button" class="btn" data-do="publish">Zveřejnit změny</button>' : ''}<button type="button" class="btn quiet" data-do="stop">Hotovo</button></div>`;
  document.body.style.paddingBottom = editing ? bar.offsetHeight + 'px' : '';
  bar.onclick = async (e) => {
    const b = e.target.closest('[data-do]');
    if (!b) return;
    const what = b.dataset.do;
    if (what === 'fonts') return fonts(rerender);
    if (what === 'stop') { editing = false; note = ''; return rerender(); }
    b.disabled = true;
    try {
      if (what === 'start') { await startEditing(); note = ''; }
      else {
        await flush();
        if (config.demo) await store.markPublished(); else await store.markPublished(await publish(store));
        note = 'Zveřejněno. Na webu se to objeví během pár minut.';
      }
      await rerender();
    } catch (err) {
      if (err.status === 401) { access.forget(); location.hash = 'sprava'; return; }
      editing = true;
      note = err.status === 409 ? 'Web mezitím někdo změnil. Otevřete „Obrazy“ a zveřejněte odtud.' : err.message;
      drawBar(rerender);
    }
  };
}
