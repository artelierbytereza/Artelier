import { store } from './store.js';
import { config } from './config.js';
import { access } from './github.js';
import { designer, paint, allowed, startEditing } from './design.js';
import './wheel.js';
import { esc, instagramName, isEmail, paragraphs, titleOf, wall, applyFonts, backdrop, isDark, isHex, kindOf, kindsOf, BASE_KINDS, CAT_TEXT, variantsOf, variantPrice, isNative, sizeOf, blobStyle, pointsOf, BUY_NAMES, askTexts } from './util.js';

const app = document.getElementById('app');
const visible = () => store.content.works.filter((w) => !w.hidden && w.image);
const label = (w) => (w.status === 'sale' ? priceFrom(w) || 'K prodeji' : w.status === 'sold' ? 'Prodáno' : '');
const NAV = { aboutIg: 'Napsat na Instagramu', aboutMail: 'Napsat e-mail', navGallery: 'Galerie', navSale: 'K prodeji', navAbout: 'O mně', allTitle: 'Galerie', btnAll: 'Celá galerie', galleryTitle: 'Moje tvorba', galleryText: 'Vyber si, co chceš vidět: printy, nebo kalendáře.', navContact: 'Kontakt', contactTitle: 'Kontakt', contactText: 'Napiš nebo zavolej, ráda odpovím.', helloTitle: 'Ahoj!', helloBtn: 'Víc o mně', saleLead: 'Vyber si, co chceš: printy, nebo kalendáře.' };
const t = (k) => esc((store.content.site[k] || '').trim() || NAV[k]);
// Název „Arteliér“ se kreslí jako logo (css/logo.svg). Jiný název se píše běžným písmem.
const word = (name) => (/^\s*arteli[eé]r\s*$/i.test(name || '') ? `<span class="logo" role="img" aria-label="${esc(name.trim())}"></span>` : esc(name));
const money = (p) => (/^\d[\d\s]*$/.test(String(p).trim()) ? Number(String(p).replace(/\s/g, '')).toLocaleString('cs-CZ') + ' Kč' : String(p));
const amount = (v) => parseFloat(String(v).replace(/\s/g, ''));
function priceFrom(w) {
  const vs = variantsOf(w);
  const all = (w.prices || []).flatMap((p) => (vs.length ? vs.map((_, k) => variantPrice(p, k)) : [p.price])).filter(Boolean);
  if (!all.length) return '';
  const low = all.reduce((a, b) => (amount(b) < amount(a) ? b : a));
  return (all.some((x) => x !== low) ? 'od ' : '') + money(low);
}
// Počet kusů z formuláře (1 až 99) a cena za všechny dohromady.
const countOf = (form) => Math.min(99, Math.max(1, Math.round(+form.elements.count?.value) || 1));
const pieces = (n) => `${n} ${n === 1 ? 'kus' : n < 5 ? 'kusy' : 'kusů'}`;
const isNumber = (p) => /^\d[\d\s]*$/.test(String(p).trim());
const sum = (price, n) => (n === 1 ? money(price) : isNumber(price) ? money(amount(price) * n) : `${n} × ${money(price)}`);
// Cena se u věcí s provedením ukáže, až když je vybraná velikost i provedení.
function total(w, form) {
  const out = form.querySelector('[data-total]');
  if (!out) return;
  const data = new FormData(form), sizes = priced(w);
  const size = data.get('size'), variant = data.get('variant');
  if (variantsOf(w).length && ((sizes.length && size === null) || variant === null)) { out.textContent = 'Vyber formát a provedení, pak se ukáže cena.'; return; }
  const p = sizes[+(size ?? 0)], price = variantsOf(w).length ? variantPrice(p, +variant) : p?.price, n = countOf(form);
  out.textContent = `Cena: ${price ? sum(price, n) : 'dohodou'}${price && n > 1 && isNumber(price) ? ` (${n} × ${money(price)})` : ''}`;
}
const priced = (w) => (w.prices || []).filter((p) => p.label || p.price || p.v?.some(Boolean));
const picture = (w, big, eager) => `<img src="${esc(store.img(big ? w.image : w.thumb || w.image))}" width="${+w.w || 4}" height="${+w.h || 5}" alt="${esc(titleOf(w))}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;

// Šipka zpět podle Terezina obrázku, má stejnou barvu jako logo.
const ARROW = '<svg viewBox="209 293 606 438" width="36" height="26" fill="currentColor" aria-hidden="true"><path d="M216 495 395 294C431 295 461 328 461 368 461 422 412 460 340 486 510 486 640 474 742 455 780 447 799 436 803 417H814V606H803C799 587 780 576 742 568 640 550 510 538 340 538 412 564 461 604 461 657 461 697 431 729 395 730L216 529Q204 512 216 495Z"/></svg>';
// Slovo Zpět z písmen loga (Z, p a háček jsou dokreslené ve stejném stylu).
const BACK = '<svg viewBox="0 5 461 232" height="30" fill="currentColor" fill-rule="evenodd" aria-hidden="true"><path d="M8 12H121C127 12 128 16 126 21C113 66 82 112 63 151C86 153 103 146 114 123C116 118 119 116 123 118C127 120 128 123 127 128L121 178C120 182 118 183.6 114 183.6H7C1 183.6 0 180 2 175C16 128 44 83 63 44C44 42 27 48 17 69C15 73 12 75 8 74C4 73 3 70 3 66L4 16C4 13 5 12 8 12ZM138 63L174 63C183 63 187 67 187 77C195 66 207 60 220 60C249 60 266 88 266 123C266 160 247 186 217 186C203 186 193 181 187 173L187 218C187 226 190 231 192 236L137 236C141 229 143 222 143 213L143 82C143 74 141 70 138 63ZM187 104C189 88 195 81 202 81C214 81 219 100 219 124C219 150 214 166 203 166C194 166 188 160 187 146ZM327.2 185.9C327.2 185.9 325.8 185.6 324.1 185.4C317.1 184.4 309.3 181.9 303.3 178.6C300.3 177 294.9 173.3 292.7 171.5C286.2 166 281.9 160.5 278.2 153.1C275.2 147 273.8 142.6 272.6 135.6C271.9 131.8 271.9 131.3 271.9 123.4C271.9 115.9 272 114.9 272.5 112.1C274.2 102.9 277.2 94.5 281.2 87.9C284.2 82.8 290.3 76.1 295.2 72.4C302.3 67.2 310.4 63.5 318.8 61.7C324.6 60.4 330.1 60.1 336.2 60.6C345.3 61.4 351.3 63.3 358.6 67.6C365.7 71.8 371.6 78.2 375.4 85.8C377.5 89.9 378.5 92.9 379.5 98.2C380 100.8 380.1 101.8 380.1 106.6C380.1 111.8 380 112.2 379.4 114.2C377.5 120.4 373.4 124.5 366.8 126.7C364.2 127.6 359.9 128.6 356.1 129C353.1 129.4 341.4 129.5 325 129.1C312.2 128.9 311.8 128.9 311.1 130.3C309.7 133.1 314.4 139 322.5 144.4C325.5 146.3 327.4 147.3 332.2 149.5C336.5 151.4 337.2 151.6 341.4 152.9C346.1 154.2 349.2 154.6 354.5 154.6C358.3 154.6 359.5 154.5 361.2 154.1C365.6 153 368.6 151.6 372.6 148.5C376.2 145.8 376.7 145.5 377.8 145.5C379.7 145.5 380.8 147.1 380.8 149.9C380.8 154.6 378.6 160.6 374.8 166.2C372.3 170.1 367.5 174.9 363.8 177.4C358.1 181.1 350.9 183.9 343.1 185.3C341 185.7 339 185.8 333.9 185.9C330.3 186 327.3 186 327.2 185.9ZM323.2 119C328.8 118.7 334 118 336 117.3C339.2 116.2 342.1 113.7 343.3 111.2C343.9 110.2 344.1 109.3 344.2 107.7C344.3 105.4 344 102.3 343.4 100.8C342.1 97.8 340.6 95 339.4 93.4C336.7 89.8 331.6 85.6 327.2 83.3C318.5 79 308 79 301.1 83.4C297.5 85.7 295 88.7 293.7 92.2C293.2 93.7 293.1 94.3 293.1 97.8C293.2 101.8 293.5 103.5 294.7 106.9C296.2 110.7 298.5 113.9 301.5 116.1C303.7 117.8 305.5 118.6 308.4 119C310.5 119.3 317 119.3 323.2 119ZM296 13C304 7 313 13 327 27C341 13 350 7 358 13C364 18 361 24 355 31C346 41 338 48 327 48C316 48 308 41 299 31C293 24 290 18 296 13ZM425 185.5C419.5 184.5 413.6 182.1 409.7 179.1C403.6 174.5 399.4 167.5 397.5 158.8C396.1 152.1 396.2 153.8 396 108.9C395.8 68.9 395.8 67.2 395.3 63C395 60.6 394.8 58.2 394.8 57.6C394.7 55.9 394 51.9 393.4 50.5C392.1 47.5 390.9 46.3 387.7 45.1C385.8 44.4 384.8 43.4 384.8 42.2C384.8 40.4 386.8 39.2 399.8 33.2C400.6 32.8 402.8 31.8 404.5 31C410.8 28.1 412.7 27.3 417.9 25.4C427.1 22 432.7 20.9 435.5 21.9C437 22.4 437.8 23.3 438.5 24.9C439 26.2 439 26.7 439 41.1C439 49.2 439.1 56.1 439.2 56.4C439.2 56.7 439.5 57 439.6 57C440.1 57 446 51.8 446.8 50.7C447.2 50.2 448.1 49.4 448.8 48.9C451.8 46.9 455.1 48.3 457.2 52.4C459 56 459.6 60.5 458.6 62.7C457.2 65.6 450.9 69.9 443.7 72.9C442.3 73.4 441 74.1 440.8 74.3C440 75 439.9 83.3 439.9 121.6C439.9 158.5 439.9 159 440.9 163.1C441.8 166.5 444.1 170.2 446.3 171.7C447.5 172.5 450 173.6 451.3 173.9C453.3 174.3 453.8 175.9 452.6 178.1C450.7 182 446.5 184.3 438.8 185.6C435.7 186.2 428.4 186.1 425 185.5Z"/></svg>';
function header(current, back = 'galerie') {
  const s = store.content.site;
  const link = (h, k) => `<a href="#${h}"${current === h ? ' aria-current="page"' : ''} data-edit="${k}">${t(k)}</a>`;
  return `<header class="top${current === 'galerie' ? ' home' : ''}"><a class="brand" href="#galerie" data-edit="name">${word(s.name)}</a>
  <nav aria-label="Hlavní">${link('vsechno', 'navGallery')}${link('k-prodeji', 'navSale')}${link('o-mne', 'navAbout')}${link('kontakt', 'navContact')}</nav>${current === 'galerie' ? '' : `<a class="back" href="#${back}" aria-label="Zpět" title="Zpět">${ARROW}${BACK}</a>`}</header>`;
}
function footer() {
  const s = store.content.site, ig = instagramName(s.instagram);
  return `<footer><div><a class="brand" href="#galerie">${word(s.name)}</a><p class="links">
  ${ig ? `<a href="https://www.instagram.com/${ig}/" rel="me noopener">Instagram</a>` : ''}
  ${isEmail(s.email) ? `<a href="mailto:${esc(s.email.trim())}">${esc(s.email.trim())}</a>` : ''}
  <a href="#vsechno">${t('navGallery')}</a><a href="#k-prodeji">${t('navSale')}</a><a href="#o-mne">${t('navAbout')}</a><a href="#kontakt">${t('navContact')}</a><a href="#sprava" rel="nofollow">Správa webu</a></p>
  <p class="small">© ${new Date().getFullYear()}</p></div></footer>`;
}
// Stejně velké čtverce se stejnými mezerami, popisek leží v obraze.
function grid(works) {
  // Kalendáře jsou vždycky na výšku; bereme velkou fotku, protože z náhledu na šířku by byl výřez rozmazaný.
  const tall = (w) => kindOf(w) === 'Kalendáře';
  const card = (w) => `<a class="work${tall(w) ? ' tall' : isNative(w) ? ' native' : ''}"${!tall(w) && isNative(w) ? ` style="aspect-ratio:${+w.w || 4}/${+w.h || 5}"` : ''} href="#obraz-${esc(w.id)}"><span class="blob">${picture(w, tall(w))}</span>${w.status === 'sold' ? '<em class="badge">Prodáno</em>' : ''}<span class="cap"><strong>${esc(titleOf(w))}</strong>${w.status === 'sale' ? `<span>${esc(label(w))}</span>` : ''}</span></a>`;
  return `<div class="grid${works.length === 1 ? ' one' : ''}">${works.map(card).join('')}</div>`;
}
const sampleNote = () => (store.content.works.some((w) => w.sample && !w.hidden) ? '<p class="note">Obrazy, texty a ceny jsou zatím ukázkové.</p>' : '');

const kindHref = (k, base = 'tvorba') => `#${base}-${encodeURIComponent(k)}`;
// Barevný panel s textem vlevo a vpravo fotky složek v nepravidelných tvarech.
const showcase = (title, lead, cardList) => `<div class="show"><div class="show-panel">${title}${lead}</div>${cardList}</div>`;
// Fotky složek: z nich se vybírá, co si prohlížet.
function cards(works, base) {
  const cats = store.content.site.cats || {};
  const card = (k) => {
    const c = cats[k] || {}, first = works.find((w) => kindOf(w) === k), src = c.image || first?.image;
    const title = (c.title || '').trim() || k, text = (c.text || '').trim() || CAT_TEXT[k] || '';
    return `<li class="cat" data-cat="${esc(k)}"><div class="cat-photo">${src ? `<img src="${esc(store.img(src))}" alt="" loading="lazy">` : ''}</div>
    <div class="cat-text"><h3 data-edit="cat|title|${esc(k)}">${esc(title)}</h3><p data-edit="cat|text|${esc(k)}">${esc(text)}</p></div>
    <a class="cover" href="${kindHref(k, base)}" aria-label="${esc(title)}"></a></li>`;
  };
  return `<ul class="cats">${[...new Set([...BASE_KINDS, ...kindsOf(works)])].map(card).join('')}</ul>`;
}
// Jedna složka (Printy, Kalendáře…): buď všechno, nebo jen to, co je k prodeji.
function category(k, forSale) {
  const s = store.content.site, all = visible(), list = all.filter((w) => kindOf(w) === k && (!forSale || w.status === 'sale'));
  const title = (s.cats?.[k]?.title || '').trim() || k, base = forSale ? 'prodej' : 'tvorba';
  const tabs = [...new Set([...BASE_KINDS, ...kindsOf(all)])].map((x) => `<a href="${kindHref(x, base)}"${x === k ? ' aria-current="page"' : ''}>${esc((s.cats?.[x]?.title || '').trim() || x)}</a>`).join('');
  return `${header(forSale ? 'k-prodeji' : 'vsechno', forSale ? 'k-prodeji' : 'galerie')}<main class="page sale"><h1>${esc(title)}${forSale ? ' k prodeji' : ''}</h1><nav class="filters" aria-label="Složky">${tabs}</nav>
  ${list.length ? grid(list) : '<p class="lead">Už brzy. Zatím tu nic není.</p>'}${sampleNote()}</main>${footer()}`;
}
// Kontakt: návštěvník vidí jen vyplněné údaje, v úpravách jsou vidět i prázdná místa.
// Kontakt po řádcích: barevná tečka nepravidelného tvaru, označení a údaj.
const SHAPES = { email: 'b0', phone: 'b1', instagram: 'b2' };
function contact(s) {
  const ig = instagramName(s.instagram), mail = isEmail(s.email) ? esc(s.email.trim()) : '', tel = (s.phone || '').trim();
  const shape = (key) => {
    const c = s[`ico_${key}`];
    return `<i class="ico ico-${key} ${SHAPES[key]}"${isHex(c) ? ` style="background:${c}"` : ''} aria-hidden="true"></i>`;
  };
  const row = (key, label, value, html) => `<div class="contact-row${value ? '' : ' only-edit'}">${shape(key)}<span data-edit="${key}Name">${esc((s[key + 'Name'] || '').trim()) || label}</span><div><p class="value" data-edit="${key}">${value ? html : 'zatím nevyplněno'}</p></div></div>`;
  return `<section class="page contact"><h2 data-edit="contactTitle">${t('contactTitle')}</h2><p class="lead" data-edit="contactText">${t('contactText')}</p><div class="contact-list">
  ${row('email', 'E-mail', mail, `<a href="mailto:${mail}">${mail}</a>`)}
  ${row('phone', 'Telefon', tel, `<a href="tel:${esc(tel.replace(/[^+\d]/g, ''))}">${esc(tel)}</a>`)}
  ${row('instagram', 'Instagram', ig, `<a href="https://www.instagram.com/${ig}/" rel="me noopener">@${ig}</a>`)}</div></section>`;
}
// Informace pro kupující: návštěvník vidí jen vyplněné, v úpravách jsou vidět i prázdná místa.
const pointText = (s, k) => String(s[k] || '').trim();
function buyInfo(s) {
  const list = pointsOf(s, 'buy');
  const item = (k) => `<div class="${pointText(s, k) ? '' : 'only-edit'}" data-point="${k}"><dt data-edit="${k}Name">${esc(pointText(s, k + 'Name') || BUY_NAMES[k] || 'Nový bod')}</dt><dd><p data-edit="${k}">${esc(pointText(s, k)) || 'zatím nevyplněno'}</p></dd></div>`;
  return `<dl class="buy${list.some((k) => pointText(s, k)) ? '' : ' only-edit'}" data-points="buy">${list.map(item).join('')}</dl>`;
}
// Rovné uvozovky změní na české.
const quotes = (x) => x.replace(/"([^"]*)"/g, '„$1“');
function steps(s) {
  const list = pointsOf(s, 'how'), filled = (kind) => pointsOf(s, kind).some((k) => pointText(s, k));
  const item = (k) => `<li class="${pointText(s, k) ? '' : 'only-edit'}" data-point="${k}"><span data-edit="${k}">${esc(quotes(pointText(s, k))) || 'zatím nevyplněno'}</span></li>`;
  return `<section class="band how${filled('how') || filled('buy') ? '' : ' blank'}"><div><h2 data-edit="howTitle">${esc((s.howTitle || '').trim() || (kindsOf(visible()).length > 1 ? 'Jak nakoupit' : 'Jak si obraz koupit'))}</h2><ol class="steps" data-points="how">${list.map(item).join('')}</ol>${buyInfo(s)}<p><a class="btn" href="#k-prodeji">${t('navSale')}</a></p></div></section>`;
}
function home() {
  const s = store.content.site, works = visible(), [first] = works, intro = paragraphs(s.about);
  if (!first) return `${header('galerie')}<main class="page"><h1>${word(s.name)}</h1><p class="lead">${esc(s.tagline)}</p><p>První obrazy se tu brzy objeví.</p></main>${footer()}`;
  const forSale = works.some((w) => w.status === 'sale');
  return `${header('galerie')}<main><section class="hero solo" style="${isHex(s.heroBg) ? `--hero:${s.heroBg}` : ''}"><div class="intro${isHex(s.heroBg) && isDark(s.heroBg) ? ' dark' : ''}"><h1 data-edit="name">${word(s.name)}</h1><p class="lead" data-edit="tagline">${esc(s.tagline)}</p></div>
  </section>
  <section class="page allworks"><h2 data-edit="allTitle">${t('allTitle')}</h2>${grid(paintings(works))}${paintings(works).length > 3 ? `<p class="more"><a class="btn quiet" href="#vsechno" data-edit="btnAll">${t('btnAll')}</a></p>` : ''}</section>
  <section class="page gallery">${showcase(`<h2 data-edit="galleryTitle">${t('galleryTitle')}</h2>`, `<p class="lead" data-edit="galleryText">${t('galleryText')}</p>`, cards(works))}${sampleNote()}</section>
  ${forSale ? steps(s) : ''}
  ${intro.length ? `<section class="page hello">${s.portrait ? `<span class="blob b1"><img src="${esc(store.img(s.portrait))}" alt="${esc(s.name)}" loading="lazy"></span>` : ''}<div><h2 data-edit="helloTitle">${t('helloTitle')}</h2><p class="lead" data-edit="about">${esc(intro[0])}</p><p><a class="btn quiet" href="#o-mne" data-edit="helloBtn">${t('helloBtn')}</a></p></div></section>` : ''}
  ${contact(s)}</main>${footer()}`;
}
const paintings = (list) => list.filter((w) => kindOf(w) !== 'Kalendáře');
// Galerie (bez kalendářů): všechny obrázky pohromadě, jen se v nich roluje.
function gallery() {
  const list = paintings(visible());
  return `${header('vsechno')}<main class="page sale"><h1 data-edit="navGallery">${t('navGallery')}</h1>
  ${list.length ? grid(list) : '<p class="lead">První obrazy se tu brzy objeví.</p>'}${sampleNote()}</main>${footer()}`;
}
function sale() {
  const list = visible().filter((w) => w.status === 'sale');
  return `${header('k-prodeji')}<main class="page sale">${showcase(`<h1 data-edit="navSale">${t('navSale')}</h1>`, `<p class="lead" data-edit="saleLead">${t('saleLead')}</p>`, cards(list, 'prodej'))}${sampleNote()}</main>${footer()}`;
}
function about() {
  const s = store.content.site, ig = instagramName(s.instagram), mail = isEmail(s.email) ? esc(s.email.trim()) : '';
  return `${header('o-mne')}<main><div class="page about${s.portrait ? ' has-photo' : ''}">${s.portrait ? `<span class="blob b1"><img src="${esc(store.img(s.portrait))}" alt="${esc(s.name)}"></span>` : ''}
  <div><h1 data-edit="navAbout">${t('navAbout')}</h1><div data-edit="about">${paragraphs(s.about).map((p) => `<p class="lead">${esc(p)}</p>`).join('')}</div>
  ${ig || mail ? `<p class="actions">${ig ? `<a class="btn" href="https://ig.me/m/${ig}" rel="noopener" data-edit="aboutIg">${t('aboutIg')}</a>` : ''}${mail ? `<a class="btn ${ig ? 'quiet' : ''}" href="mailto:${mail}" data-edit="aboutMail">${t('aboutMail')}</a>` : ''}</p>` : ''}</div>${(s.photos || []).length ? `<ul class="photos${s.photos.length < 3 ? ' few' : ''}">${s.photos.map((src) => `<li><img src="${esc(store.img(src))}" alt="Fotka: ${esc(s.name)}" loading="lazy"></li>`).join('')}</ul>` : ''}</div>${steps(s)}</main>${footer()}`;
}
// Papír A4, A3 i A2 má poměr stran 1 : 1,41. Obraz s jiným poměrem se při tisku trochu ořízne.
const trimmed = (w) => {
  const ratio = Math.max(w.w, w.h) / Math.min(w.w, w.h);
  return kindOf(w) !== 'Kalendáře' && priced(w).some((p) => /\bA\d\b/.test(p.label || '')) && Math.abs(ratio / Math.SQRT2 - 1) > 0.04;
};
function detail(id) {
  const w = visible().find((x) => x.id === id), list = w ? visible().filter((x) => kindOf(x) === kindOf(w)) : [], i = list.indexOf(w);
  if (!w) return `${header()}<main class="page"><h1>Obraz tu už není</h1><p><a href="#galerie">Zpět do galerie</a></p></main>${footer()}`;
  const go = (j, t) => (list[j] ? `<a href="#obraz-${esc(list[j].id)}" data-go="${t}">${t === 'prev' ? '← Předchozí' : 'Další →'}</a>` : '<span></span>');
  const prices = priced(w), choose = variantsOf(w).length > 0;
  return `<div class="wall full${isDark(backdrop(w)) ? ' dark' : ''}" style="--wall:${backdrop(w)}">${header()}<main class="detail${kindOf(w) === 'Kalendáře' ? ' calendar' : ''}">
  <figure style="--k:${sizeOf(w) / 100}">${picture(w, true, true)}${w.photos?.length ? `<button type="button" class="turn prev" data-turn="-1" aria-label="Předchozí fotka">${ARROW}</button><button type="button" class="turn next" data-turn="1" aria-label="Další fotka">${ARROW}</button><ul class="shots">${[{ image: w.image, thumb: w.thumb }, ...w.photos].map((x, k) => `<li><button type="button" data-shot="${esc(store.img(x.image))}" aria-label="Zobrazit fotku ${k + 1}"${k ? '' : ' aria-current="true"'}><img src="${esc(store.img(x.thumb || x.image))}" alt="" loading="lazy"></button></li>`).join('')}</ul>` : ''}</figure>
  <div class="info"><h1 data-edit="w:title">${esc(titleOf(w))}</h1><p class="year" data-edit="w:year">${esc(w.year)}</p>
  <div data-edit="w:description">${paragraphs(w.description).map((p) => `<p>${esc(p)}</p>`).join('')}</div>
  ${w.palette?.length ? `<div class="swatches" role="img" aria-label="Paleta barev obrazu">${w.palette.map((c, k) => `<i style="background:${esc(c)};${blobStyle(w.image, k)}"></i>`).join('')}</div>` : ''}
  ${w.status === 'sold' ? '<p class="sold">Prodáno</p>' : ''}
  ${w.status === 'sale' ? `<form id="zajem">${prices.length ? `<fieldset><legend>Vyber velikost</legend>${prices.map((p, k) => `<label><input type="radio" name="size" value="${k}" ${choose ? 'required' : k ? '' : 'checked'}><span>${esc(p.label || 'Obraz')}</span>${choose ? '' : `<b>${p.price ? esc(money(p.price)) : 'cena dohodou'}</b>`}</label>`).join('')}</fieldset>` : ''}
  ${trimmed(w) ? '<p class="small trim">Obraz se kvůli formátu papíru na okrajích trochu ořízne.</p>' : ''}
  ${variantsOf(w).length ? `<fieldset class="variants"><legend>Vyber provedení</legend>${variantsOf(w).map((v, k) => `<label><input type="radio" name="variant" value="${k}" required>${v.image ? `<img src="${esc(store.img(v.image))}" alt="" data-full="${esc(store.img(v.image))}">` : ''}<span>${esc(v.label || 'Provedení ' + (k + 1))}</span></label>`).join('')}</fieldset>` : ''}
  <div class="count"><label for="count">Počet kusů</label><div><button type="button" data-step="-1" aria-label="Ubrat kus">−</button><input id="count" name="count" type="number" inputmode="numeric" min="1" max="99" step="1" value="1" required><button type="button" data-step="1" aria-label="Přidat kus">+</button></div></div>
  <p class="total" role="status" data-total></p>
  <button class="btn">Mám zájem</button></form>` : ''}
  <nav class="pager" aria-label="Další obrazy">${go(i - 1, 'prev')}${go(i + 1, 'next')}</nav>${w.sample ? '<p class="note">Ukázkový obraz a ceny.</p>' : ''}</div></main></div>
  ${footer()}<dialog id="zprava" aria-labelledby="zprava-t"></dialog>`;
}
function inquiry(w) {
  const s = store.content.site, ig = instagramName(s.instagram), mail = isEmail(s.email) ? s.email.trim() : '';
  const form = document.getElementById('zajem'), n = countOf(form), data = new FormData(form), p = priced(w)[+(data.get('size') ?? 0)];
  const k = +(data.get('variant') ?? 0), v = variantsOf(w)[k], price = v ? variantPrice(p, k) : p?.price;
  const chosen = [p?.label, v?.label, pieces(n), price && `${n > 1 ? 'celkem ' : ''}${sum(price, n)}`].filter(Boolean).join(', ');
  // [obraz] ve zprávě se nahradí názvem a výběrem; když chybí, doplní se na konec, ať je jasné, o co jde.
  const item = `„${titleOf(w)}“${chosen ? ` (${chosen})` : ''}`, words = askTexts(s);
  const text = words.askText.includes('[obraz]') ? words.askText.split('[obraz]').join(item) : `${words.askText}\n${item}`;
  const d = document.getElementById('zprava');
  d.innerHTML = `<h2 id="zprava-t">${esc(words.askTitle)}</h2><p>${esc(words.askHint)}</p>
  <label for="zprava-text" class="sr">Zpráva</label><textarea id="zprava-text" rows="4">${esc(text)}</textarea>
  <div class="actions"><button class="btn ${ig ? '' : 'quiet'}" data-copy>Zkopírovat zprávu</button>
  ${ig ? `<a class="btn quiet" href="https://ig.me/m/${ig}" rel="noopener">Otevřít Instagram</a>` : ''}
  ${mail ? `<a class="btn quiet" data-mail href="#">Napsat e-mail</a>` : ''}</div>
  ${mail ? `<p class="small">E-mail: ${esc(mail)}</p>` : ''}${s.phone ? `<p class="small">Telefon: <a href="tel:${esc(s.phone.replace(/[^+\d]/g, ''))}">${esc(s.phone)}</a></p>` : ''}${!ig && !mail && !s.phone ? '<p class="small">Kontakt zatím není vyplněný. Doplníte ho ve správě webu.</p>' : ''}
  <p class="small" role="status" data-status></p><button class="plain" data-close>Zavřít</button>`;
  const area = d.querySelector('textarea'), status = d.querySelector('[data-status]');
  d.querySelector('[data-copy]').onclick = async () => {
    try { await navigator.clipboard.writeText(area.value); status.textContent = 'Zpráva je zkopírovaná.'; } catch {
      area.focus(); area.select(); status.textContent = 'Text je označený, zkopíruj ho podržením prstu.';
    }
  };
  const m = d.querySelector('[data-mail]');
  if (m) (area.oninput = () => { m.href = `mailto:${mail}?subject=${encodeURIComponent('Mám zájem: ' + titleOf(w))}&body=${encodeURIComponent(area.value)}`; })();
  d.querySelector('[data-close]').onclick = () => d.close();
  d.onclick = (e) => { if (e.target === d) d.close(); };
  d.showModal();
}

// „Galerie“ a „Kontakt“ jsou části úvodní strany, odkaz na ně jen posune stránku.
const SECTIONS = { 'moje-tvorba': '.gallery', kontakt: '.contact' };
const scrollToSection = (route) => document.querySelector(SECTIONS[route])?.scrollIntoView();
addEventListener('click', (e) => {
  const link = e.target.closest?.('a[href^="#"]'), route = link?.getAttribute('href').slice(1);
  if (SECTIONS[route] && location.hash === '#' + route) scrollToSection(route);
});
// „K prodeji“ v horní liště rozbalí nabídku: Printy, Kalendáře a případné další složky.
let menu;
function closeMenu(focus) {
  if (!menu) return;
  const { box, link } = menu;
  menu = null; box.remove(); link.setAttribute('aria-expanded', 'false');
  if (focus) link.focus();
}
function openMenu(link) {
  const s = store.content.site, all = visible().filter((w) => w.status === 'sale'), box = document.createElement('nav');
  box.className = 'sale-menu'; box.setAttribute('aria-label', 'K prodeji');
  box.innerHTML = [...new Set([...BASE_KINDS, ...kindsOf(all)])].map((x) => `<a href="${kindHref(x, 'prodej')}">${esc((s.cats?.[x]?.title || '').trim() || x)}</a>`).join('');
  document.body.append(box);
  const r = link.getBoundingClientRect(), wide = document.documentElement.clientWidth;
  box.style.top = `${r.bottom + 6}px`;
  box.style.left = `${Math.max(12, Math.min(r.left, wide - box.offsetWidth - 12))}px`;
  link.setAttribute('aria-expanded', 'true');
  menu = { box, link };
  box.querySelector('a').focus({ preventScroll: true });
}
addEventListener('click', (e) => {
  const link = e.target.closest?.('.top nav a[href="#k-prodeji"]'), open = menu?.link;
  // Při úpravách odkaz vede rovnou na stránku, aby šla upravit.
  if (link && !e.metaKey && !e.ctrlKey && !e.shiftKey && !document.body.classList.contains('editing')) {
    e.preventDefault(); closeMenu();
    if (open !== link) openMenu(link);
  } else closeMenu();
});
addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(true); });
addEventListener('hashchange', () => closeMenu());
addEventListener('scroll', () => closeMenu(), { passive: true });
addEventListener('resize', () => closeMenu());
let last;
// Pořadí navštívených stránek, aby šipka zpět vrátila i na místo, odkud člověk přišel.
history.scrollRestoration = 'manual';
let step = 0, replacing = false;
const scrolls = [];
function track() {
  const known = history.state?.i;
  if (last !== undefined) scrolls[step] = scrollY;
  const next = known ?? (last === undefined || replacing ? step : step + 1);
  const y = known === undefined ? 0 : scrolls[next] ?? history.state.y ?? 0;
  replacing = false; step = next;
  if (known === undefined) history.replaceState({ i: step }, '');
  return y;
}
addEventListener('pagehide', () => history.replaceState({ ...history.state, y: scrollY }, ''));
document.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey) return;
  const back = e.target.closest?.('.top .back'), page = e.target.closest?.('.pager a[data-go]');
  if (back && step > 0) { e.preventDefault(); history.back(); }
  // Listování mezi obrazy se do historie nepřidává, zpět tak vede rovnou na přehled.
  if (page) { e.preventDefault(); replacing = true; location.replace(page.getAttribute('href')); }
});
// Velká fotka na stránce obrazu; bez adresy se vrátí ta původní.
function showPhoto(src) {
  const big = document.querySelector('.detail figure > img');
  big.dataset.own ??= big.getAttribute('src');
  big.src = src || big.dataset.own;
  for (const b of document.querySelectorAll('[data-shot]')) {
    if (b.dataset.shot === big.getAttribute('src')) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
  }
  const at = [...document.querySelectorAll('[data-shot]')].findIndex((b) => b.hasAttribute('aria-current'));
  if (at >= 0) month = at;
  showPalette();
  showVariants();
}
// Barvy pod názvem patří k fotce, která je zrovna vidět (u provedení zůstávají barvy posledního měsíce).
// Která fotka v pořadí je vybraná. Když je velká zrovna fotka provedení, platí ta předchozí.
let month = 0;
// Fotky u výběru provedení patří k právě vybrané fotce kalendáře; kde vlastní chybí, zůstane společná.
function showVariants() {
  const box = document.querySelector('#zajem .variants'), w = visible().find((x) => '#obraz-' + x.id === location.hash);
  if (!box || !w) return;
  const photo = (month > 0 && w.photos?.[month - 1]) || w;
  box.photo = photo;
  variantsOf(w).forEach((v, k) => {
    const label = box.querySelectorAll('label:has([type=radio])')[k], path = photo.v?.[k] || v.image;
    let img = label.querySelector('img');
    if (!path) return img?.remove();
    if (!img) { img = document.createElement('img'); img.alt = ''; label.querySelector('input').after(img); }
    const small = store.img(path === photo.image ? photo.thumb || path : path);
    img.dataset.full = store.img(path);
    if (img.getAttribute('src') !== small) img.src = small;
  });
  box.dispatchEvent(new Event('month'));
}
async function showPalette() {
  const box = document.querySelector('.swatches'), w = visible().find((x) => '#obraz-' + x.id === location.hash);
  if (!box || !w) return;
  const all = [...document.querySelectorAll('[data-shot]')], i = month;
  const photo = (i > 0 && w.photos?.[i - 1]) || w;
  if (!photo.palette?.length) {
    // Fotky přidané dřív barvy uložené nemají, spočítají se z náhledu.
    try { photo.palette = await (await import('./images.js')).paletteOf(all[i].querySelector('img').src); } catch { return; }
    if (month !== i) return;
  }
  box.photo = photo;
  box.querySelectorAll('i').forEach((el) => el.remove());
  box.prepend(...photo.palette.map((c, k) => { const el = document.createElement('i'); el.style.cssText = blobStyle(photo.image, k); el.style.background = c; return el; }));
  box.dispatchEvent(new Event('palette'));
}
// Listování fotkami dokola: šipkami, klávesami nebo přejetím prstem.
function turnPhoto(by) {
  const all = [...document.querySelectorAll('[data-shot]')], i = month;
  if (all.length) showPhoto(all[(i + by + all.length) % all.length].dataset.shot);
}
function photoTurning() {
  const big = document.querySelector('.detail figure > img');
  if (!big || !document.querySelector('[data-shot]')) return;
  document.querySelectorAll('[data-turn]').forEach((b) => { b.onclick = () => turnPhoto(+b.dataset.turn); });
  let from = null;
  big.addEventListener('touchstart', (e) => { from = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
  big.addEventListener('touchend', (e) => {
    if (!from) return;
    const dx = e.changedTouches[0].clientX - from[0], dy = e.changedTouches[0].clientY - from[1];
    from = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > 2 * Math.abs(dy)) turnPhoto(dx < 0 ? 1 : -1);
  });
}
let watcher;
export async function render() {
  const y = last === (location.hash.slice(1) || 'galerie') ? 0 : track();
  applyFonts(store.content.site);
  const route = location.hash.slice(1) || 'galerie';
  if (route === 'upravit') {
    // „Texty a vzhled“ ve správě: přejde na web a zapne tužky.
    try { if (!allowed()) throw new Error(); await startEditing(); } catch { location.hash = 'sprava'; return; }
    history.replaceState(history.state, '', '#galerie');
    return render();
  }
  if (route.startsWith('sprava')) {
    const { admin } = await import('./admin.js');
    document.body.className = 'is-admin';
    await admin(app, route);
  } else {
    document.body.className = '';
    const work = route.startsWith('obraz-') && visible().find((w) => w.id === route.slice(6));
    app.innerHTML = route.startsWith('obraz-') ? detail(route.slice(6)) : route.startsWith('tvorba-') ? category(decodeURIComponent(route.slice(7))) : route.startsWith('prodej-') ? category(decodeURIComponent(route.slice(7)), true) : route === 'vsechno' ? gallery() : route === 'k-prodeji' ? sale() : route === 'o-mne' ? about() : home();
    document.title = work ? `${titleOf(work)} – ${store.content.site.name}` : store.content.site.name;
    const form = document.getElementById('zajem');
    if (form) form.onsubmit = (e) => { e.preventDefault(); inquiry(work); };
    // Po výběru provedení se jeho fotka ukáže velká.
    if (form) {
      total(work, form);
      form.oninput = () => total(work, form);
      form.onclick = (e) => {
        const step = e.target.closest('[data-step]');
        if (!step) return;
        form.elements.count.value = Math.min(99, Math.max(1, countOf(form) + +step.dataset.step));
        total(work, form);
      };
    }
    if (form) form.onchange = (e) => {
      if (e.target.name === 'count') e.target.value = countOf(form);
      total(work, form);
      if (e.target.name !== 'variant') return;
      showPhoto(e.target.parentElement.querySelector('img')?.dataset.full);
    };
    document.querySelectorAll('[data-shot]').forEach((b) => { b.onclick = () => showPhoto(b.dataset.shot); });
    photoTurning();
    month = 0;
    showVariants();
    document.querySelector('#zajem .variants')?.addEventListener('change-photo', showVariants);
    paint();
    // Na úvodní straně se malé logo v liště ukáže, až když velký název odroluje.
    watcher?.disconnect();
    const title = document.querySelector('.hero h1'), bar = document.querySelector('.top.home');
    if (title && bar) {
      watcher = new IntersectionObserver(([e]) => bar.classList.toggle('scrolled', !e.isIntersecting), { rootMargin: '-70px 0px 0px' });
      watcher.observe(title);
    }
  }
  designer(render);
  if (last !== route) { const first = last === undefined; last = route; if (!first || y) scrollTo(0, y); if (!y) scrollToSection(route); }
}
addEventListener('hashchange', render);
addEventListener('keydown', (e) => {
  if (e.target.closest?.('input, textarea, dialog') || e.metaKey || e.ctrlKey || e.altKey) return;
  const dir = { ArrowLeft: 'prev', ArrowRight: 'next' }[e.key];
  if (!dir) return;
  if (document.querySelector('[data-shot]')) turnPhoto(dir === 'next' ? 1 : -1);
  else document.querySelector(`[data-go="${dir}"]`)?.click();
});
// Čerstvě nahraný obrázek nemusí být ještě na webu, zkusíme ho vzít přímo z repozitáře.
app.addEventListener('error', (e) => {
  const cred = access.get(), src = e.target.getAttribute?.('src') || '';
  if (cred && /^(images|photos)\//.test(src)) e.target.src = `https://raw.githubusercontent.com/${cred.repo}/${config.branch}/${src}`;
}, true);

store.load().then(render).catch(() => {
  app.innerHTML = '<p class="loading">Galerii se nepodařilo načíst. Zkus stránku obnovit.</p>';
});
