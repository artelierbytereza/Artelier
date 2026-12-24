import { store } from './store.js';
import { config } from './config.js';
import { access } from './github.js';
import { designer, paint, allowed, startEditing } from './design.js';
import './wheel.js';
import { esc, instagramName, isEmail, paragraphs, titleOf, wall, applyFonts, backdrop, isDark, isHex, kindOf, kindsOf, BASE_KINDS, CAT_TEXT, variantsOf, variantPrice, isNative, sizeOf } from './util.js';

const app = document.getElementById('app');
const visible = () => store.content.works.filter((w) => !w.hidden && w.image);
const label = (w) => (w.status === 'sale' ? priceFrom(w) || 'K prodeji' : w.status === 'sold' ? 'Prodáno' : '');
const NAV = { navGallery: 'Galerie', navSale: 'K prodeji', navAbout: 'O mně', allTitle: 'Galerie', btnAll: 'Celá galerie', galleryTitle: 'Moje tvorba', galleryText: 'Vyber si, co chceš vidět: printy, nebo kalendáře.', navContact: 'Kontakt', contactTitle: 'Kontakt', contactText: 'Napiš nebo zavolej, ráda odpovím.', helloTitle: 'Ahoj!', helloBtn: 'Víc o mně', saleLead: 'Vyber si, co chceš: printy, nebo kalendáře.' };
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

function header(current) {
  const s = store.content.site;
  const link = (h, k) => `<a href="#${h}"${current === h ? ' aria-current="page"' : ''} data-edit="${k}">${t(k)}</a>`;
  return `<header class="top${current === 'galerie' ? ' home' : ''}"><a class="brand" href="#galerie" data-edit="name">${word(s.name)}</a>
  <nav aria-label="Hlavní">${link('vsechno', 'navGallery')}${link('k-prodeji', 'navSale')}${link('o-mne', 'navAbout')}${link('kontakt', 'navContact')}</nav></header>`;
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
  const card = (w) => `<a class="work${isNative(w) ? ' native' : ''}"${isNative(w) ? ` style="aspect-ratio:${+w.w || 4}/${+w.h || 5}"` : ''} href="#obraz-${esc(w.id)}"><span class="blob">${picture(w)}</span>${w.status === 'sold' ? '<em class="badge">Prodáno</em>' : ''}<span class="cap"><strong>${esc(titleOf(w))}</strong>${w.status === 'sale' ? `<span>${esc(label(w))}</span>` : ''}</span></a>`;
  return `<div class="grid">${works.map(card).join('')}</div>`;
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
  return `${header(forSale ? 'k-prodeji' : 'vsechno')}<main class="page sale"><p><a href="#${forSale ? 'k-prodeji' : 'moje-tvorba'}">← Zpět na výběr</a></p><h1>${esc(title)}${forSale ? ' k prodeji' : ''}</h1><nav class="filters" aria-label="Složky">${tabs}</nav>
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
  const row = (key, label, value, html) => `<div class="contact-row${value ? '' : ' only-edit'}">${shape(key)}<span>${label}</span><div><p class="value" data-edit="${key}">${value ? html : 'zatím nevyplněno'}</p></div></div>`;
  return `<section class="page contact"><h2 data-edit="contactTitle">${t('contactTitle')}</h2><p class="lead" data-edit="contactText">${t('contactText')}</p><div class="contact-list">
  ${row('email', 'E-mail', mail, `<a href="mailto:${mail}">${mail}</a>`)}
  ${row('phone', 'Telefon', tel, `<a href="tel:${esc(tel.replace(/[^+\d]/g, ''))}">${esc(tel)}</a>`)}
  ${row('instagram', 'Instagram', ig, `<a href="https://www.instagram.com/${ig}/" rel="me noopener">@${ig}</a>`)}</div></section>`;
}
function steps(s) {
  const list = paragraphs(s.howToBuy);
  return list.length ? `<section class="band how"><div><h2 data-edit="howTitle">${esc((s.howTitle || '').trim() || (kindsOf(visible()).length > 1 ? 'Jak nakoupit' : 'Jak si obraz koupit'))}</h2><ol class="steps" data-edit="howToBuy">${list.map((p) => `<li>${esc(p)}</li>`).join('')}</ol><p><a class="btn" href="#k-prodeji">${t('navSale')}</a></p></div></section>` : '';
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
  ${ig || mail ? `<p class="actions">${ig ? `<a class="btn" href="https://ig.me/m/${ig}" rel="noopener">Napsat na Instagramu</a>` : ''}${mail ? `<a class="btn ${ig ? 'quiet' : ''}" href="mailto:${mail}">${mail}</a>` : ''}</p>` : ''}</div>${(s.photos || []).length ? `<ul class="photos">${s.photos.map((src) => `<li><img src="${esc(store.img(src))}" alt="Fotka: ${esc(s.name)}" loading="lazy"></li>`).join('')}</ul>` : ''}</div>${steps(s)}</main>${footer()}`;
}
function detail(id) {
  const list = visible(), i = list.findIndex((w) => w.id === id), w = list[i];
  if (!w) return `${header()}<main class="page"><h1>Obraz tu už není</h1><p><a href="#galerie">Zpět do galerie</a></p></main>${footer()}`;
  const go = (j, t) => (list[j] ? `<a href="#obraz-${esc(list[j].id)}" data-go="${t}">${t === 'prev' ? '← Předchozí' : 'Další →'}</a>` : '<span></span>');
  const prices = priced(w), choose = variantsOf(w).length > 0;
  return `<div class="wall full${isDark(backdrop(w)) ? ' dark' : ''}" style="--wall:${backdrop(w)}">${header()}<main class="detail">
  <figure style="--k:${sizeOf(w) / 100}">${picture(w, true, true)}</figure>
  <div class="info"><h1 data-edit="w:title">${esc(titleOf(w))}</h1><p class="year" data-edit="w:year">${esc(w.year)}</p>
  <div data-edit="w:description">${paragraphs(w.description).map((p) => `<p>${esc(p)}</p>`).join('')}</div>
  ${w.palette?.length ? `<div class="swatches" role="img" aria-label="Paleta barev obrazu">${w.palette.map((c) => `<i style="background:${esc(c)}"></i>`).join('')}</div>` : ''}
  ${w.status === 'sold' ? '<p class="sold">Prodáno</p>' : ''}
  ${w.status === 'sale' ? `<form id="zajem">${prices.length ? `<fieldset><legend>Vyber velikost</legend>${prices.map((p, k) => `<label><input type="radio" name="size" value="${k}" ${choose ? 'required' : k ? '' : 'checked'}><span>${esc(p.label || 'Obraz')}</span>${choose ? '' : `<b>${p.price ? esc(money(p.price)) : 'cena dohodou'}</b>`}</label>`).join('')}</fieldset>` : ''}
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
  const text = `Ahoj, mám zájem o „${titleOf(w)}“${chosen ? ` (${chosen})` : ''}. Je ještě k mání?`;
  const d = document.getElementById('zprava');
  d.innerHTML = `<h2 id="zprava-t">Napiš mi</h2><p>${ig ? 'Zkopíruj si zprávu a vlož ji do chatu na Instagramu.' : 'Zprávu si před odesláním klidně uprav.'}</p>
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
let last;
let watcher;
export async function render() {
  applyFonts(store.content.site);
  const route = location.hash.slice(1) || 'galerie';
  if (route === 'upravit') {
    // „Texty a vzhled“ ve správě: přejde na web a zapne tužky.
    try { if (!allowed()) throw new Error(); await startEditing(); } catch { location.hash = 'sprava'; return; }
    history.replaceState(null, '', '#galerie');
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
      const big = document.querySelector('.detail figure img');
      big.dataset.own ??= big.getAttribute('src');
      big.src = e.target.parentElement.querySelector('img')?.dataset.full || big.dataset.own;
    };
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
  if (last !== route) { if (last !== undefined) scrollTo(0, 0); last = route; scrollToSection(route); }
}
addEventListener('hashchange', render);
addEventListener('keydown', (e) => {
  if (e.target.closest?.('input, textarea, dialog') || e.metaKey || e.ctrlKey || e.altKey) return;
  const dir = { ArrowLeft: 'prev', ArrowRight: 'next' }[e.key];
  if (dir) document.querySelector(`[data-go="${dir}"]`)?.click();
});
// Čerstvě nahraný obrázek nemusí být ještě na webu, zkusíme ho vzít přímo z repozitáře.
app.addEventListener('error', (e) => {
  const cred = access.get(), src = e.target.getAttribute?.('src') || '';
  if (cred && /^(images|photos)\//.test(src)) e.target.src = `https://raw.githubusercontent.com/${cred.repo}/${config.branch}/${src}`;
}, true);

store.load().then(render).catch(() => {
  app.innerHTML = '<p class="loading">Galerii se nepodařilo načíst. Zkus stránku obnovit.</p>';
});
