import { store } from './store.js';
import { config } from './config.js';
import { access } from './github.js';
import { esc, instagramName, isEmail, paragraphs, titleOf, wall, applyFonts, backdrop, isDark, isHex, kindOf, kindsOf } from './util.js';

const app = document.getElementById('app');
const visible = () => store.content.works.filter((w) => !w.hidden && w.image);
const label = (w) => (w.status === 'sale' ? priceFrom(w) || 'K prodeji' : w.status === 'sold' ? 'Prodáno' : '');
const NAV = { navGallery: 'Galerie', navSale: 'K prodeji', navAbout: 'O mně', btnSale: 'Vybrat obraz domů', btnAbout: 'Kdo to maluje' };
const t = (k) => esc((store.content.site[k] || '').trim() || NAV[k]);
const money = (p) => (/^\d[\d\s]*$/.test(String(p).trim()) ? Number(String(p).replace(/\s/g, '')).toLocaleString('cs-CZ') + ' Kč' : String(p));
function priceFrom(w) {
  const p = (w.prices || []).filter((x) => x.price);
  return p.length ? (p.length > 1 ? 'od ' : '') + money(p.reduce((a, b) => (parseFloat(String(b.price).replace(/\s/g, '')) < parseFloat(String(a.price).replace(/\s/g, '')) ? b : a)).price) : '';
}
const picture = (w, big, eager) => `<img src="${esc(store.img(big ? w.image : w.thumb || w.image))}" width="${+w.w || 4}" height="${+w.h || 5}" alt="${esc(titleOf(w))}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;

function header(current) {
  const s = store.content.site, sale = visible().some((w) => w.status === 'sale');
  const link = (h, t) => `<a href="#${h}"${current === h ? ' aria-current="page"' : ''}>${t}</a>`;
  return `<header class="top"><a class="brand" href="#galerie">${esc(s.name)}</a>
  <nav aria-label="Hlavní">${link('galerie', t('navGallery'))}${sale ? link('k-prodeji', t('navSale')) : ''}${link('o-mne', t('navAbout'))}</nav></header>`;
}
function footer() {
  const s = store.content.site, ig = instagramName(s.instagram);
  return `<footer><div><a class="brand" href="#galerie">${esc(s.name)}</a><p class="links">
  ${ig ? `<a href="https://www.instagram.com/${ig}/" rel="me noopener">Instagram</a>` : ''}
  ${isEmail(s.email) ? `<a href="mailto:${esc(s.email.trim())}">${esc(s.email.trim())}</a>` : ''}
  <a href="#galerie">${t('navGallery')}</a><a href="#o-mne">${t('navAbout')}</a><a href="#sprava" rel="nofollow">Správa webu</a></p>
  <p class="small">© ${new Date().getFullYear()} ${esc(s.name)}</p></div></footer>`;
}
// Skupiny po pěti: jeden velký oblázek a čtyři malé. Zbytek se rozdělí do řady.
function grid(works) {
  let n = 0;
  const card = (w) => `<a class="work" href="#obraz-${esc(w.id)}"><span class="blob b${n++ % 6}">${picture(w)}</span>${w.status === 'sold' ? '<em class="badge">Prodáno</em>' : ''}<span class="cap"><strong>${esc(titleOf(w))}</strong>${w.status === 'sale' ? `<span>${esc(label(w))}</span>` : ''}</span></a>`;
  let html = '';
  // Aby na konci nezůstal jeden obraz sám, rozdělí se posledních šest na 3 + 3.
  const pairUp = works.length > 5 && works.length % 5 === 1;
  for (let i = 0, size; i < works.length; i += size) {
    size = pairUp && works.length - i <= 6 ? 3 : 5;
    const g = works.slice(i, i + size);
    html += g.length === 5 ? `<div class="five${i % 10 ? ' flip' : ''}">${g.map(card).join('')}</div>` : `<div class="few n${g.length}">${g.map(card).join('')}</div>`;
  }
  return `<div class="grid">${html}</div>`;
}
const sampleNote = () => (store.content.works.some((w) => w.sample && !w.hidden) ? '<p class="note">Obrazy, texty a ceny jsou zatím ukázkové.</p>' : '');

let kind = ''; // vybraný filtr, prázdný = vše
// Tlačítka se ukážou, jen když je z čeho vybírat.
function filters(works) {
  const kinds = kindsOf(works);
  if (!kinds.includes(kind)) kind = '';
  if (kinds.length < 2) return '';
  return `<div class="filters" role="group" aria-label="Co chceš vidět">${['', ...kinds].map((k) => `<button type="button" data-kind="${esc(k)}" aria-pressed="${k === kind}">${esc(k || 'Vše')}</button>`).join('')}</div>`;
}
const pick = (works) => (kind ? works.filter((w) => kindOf(w) === kind) : works);
function steps(s) {
  const list = paragraphs(s.howToBuy);
  return list.length ? `<section class="band how"><div><h2>${kindsOf(visible()).length > 1 ? 'Jak nakoupit' : 'Jak si obraz koupit'}</h2><ol class="steps">${list.map((p) => `<li>${esc(p)}</li>`).join('')}</ol></div></section>` : '';
}
function home() {
  const s = store.content.site, works = visible(), [first, ...rest] = works, intro = paragraphs(s.about);
  if (!first) return `${header('galerie')}<main class="page"><h1>${esc(s.name)}</h1><p class="lead">${esc(s.tagline)}</p><p>První obrazy se tu brzy objeví.</p></main>${footer()}`;
  const forSale = works.some((w) => w.status === 'sale');
  return `${header('galerie')}<main><section class="hero" style="${isHex(s.heroBg) ? `--hero:${s.heroBg};` : ''}${isHex(s.heroBlob) ? `--blob:${s.heroBlob}` : ''}"><div class="intro${isHex(s.heroBg) && isDark(s.heroBg) ? ' dark' : ''}"><h1>${esc(s.name)}</h1><p class="lead">${esc(s.tagline)}</p>
  <p class="actions">${forSale ? `<a class="btn" href="#k-prodeji">${t('btnSale')}</a>` : ''}<a class="btn quiet" href="#o-mne">${t('btnAbout')}</a></p></div>
  <a class="lead-work" href="#obraz-${esc(first.id)}">${picture(first, true, true)}<span class="tag"><strong>${esc(titleOf(first))}</strong>${label(first) ? `<span>${esc(label(first))}</span>` : ''}</span></a></section>
  ${rest.length ? `<section class="page"><h2>Co jsem namalovala</h2>${filters(works)}${grid(kind ? pick(works) : rest)}${sampleNote()}</section>` : ''}
  ${forSale ? steps(s) : ''}
  ${intro.length ? `<section class="page hello">${s.portrait ? `<span class="blob b1"><img src="${esc(store.img(s.portrait))}" alt="${esc(s.name)}" loading="lazy"></span>` : ''}<div><h2>Ahoj!</h2><p class="lead">${esc(intro[0])}</p><p><a class="btn quiet" href="#o-mne">Víc o mně</a></p></div></section>` : ''}</main>${footer()}`;
}
function sale() {
  const list = visible().filter((w) => w.status === 'sale');
  return `${header('k-prodeji')}<main class="page"><h1>${t('navSale')}</h1><p class="lead">Vyber si obraz a napiš mi. Na zbytku se domluvíme.</p>
  ${list.length ? filters(list) + grid(pick(list)) : '<p>Teď tu nic k prodeji není. Mrkni do <a href="#galerie">galerie</a>.</p>'}${sampleNote()}</main>${footer()}`;
}
function about() {
  const s = store.content.site, ig = instagramName(s.instagram), mail = isEmail(s.email) ? esc(s.email.trim()) : '';
  return `${header('o-mne')}<main><div class="page about${s.portrait ? ' has-photo' : ''}">${s.portrait ? `<span class="blob b1"><img src="${esc(store.img(s.portrait))}" alt="${esc(s.name)}"></span>` : ''}
  <div><h1>${t('navAbout')}</h1>${paragraphs(s.about).map((p) => `<p class="lead">${esc(p)}</p>`).join('')}
  ${ig || mail ? `<p class="actions">${ig ? `<a class="btn" href="https://ig.me/m/${ig}" rel="noopener">Napsat na Instagramu</a>` : ''}${mail ? `<a class="btn ${ig ? 'quiet' : ''}" href="mailto:${mail}">${mail}</a>` : ''}</p>` : ''}</div></div>${steps(s)}</main>${footer()}`;
}
function detail(id) {
  const list = visible(), i = list.findIndex((w) => w.id === id), w = list[i];
  if (!w) return `${header()}<main class="page"><h1>Obraz tu už není</h1><p><a href="#galerie">Zpět do galerie</a></p></main>${footer()}`;
  const go = (j, t) => (list[j] ? `<a href="#obraz-${esc(list[j].id)}" data-go="${t}">${t === 'prev' ? '← Předchozí' : 'Další →'}</a>` : '<span></span>');
  const prices = (w.prices || []).filter((p) => p.label || p.price);
  return `<div class="wall full${isDark(backdrop(w)) ? ' dark' : ''}" style="--wall:${backdrop(w)}">${header()}<main class="detail">
  <figure>${picture(w, true, true)}</figure>
  <div class="info"><h1>${esc(titleOf(w))}</h1>${w.year ? `<p class="year">${esc(w.year)}</p>` : ''}
  ${paragraphs(w.description).map((p) => `<p>${esc(p)}</p>`).join('')}
  ${w.palette?.length ? `<div class="swatches" role="img" aria-label="Paleta barev obrazu">${w.palette.map((c) => `<i style="background:${esc(c)}"></i>`).join('')}</div>` : ''}
  ${w.status === 'sold' ? '<p class="sold">Prodáno</p>' : ''}
  ${w.status === 'sale' ? `<form id="zajem">${prices.length ? `<fieldset><legend>Vyber velikost</legend>${prices.map((p, k) => `<label><input type="radio" name="size" value="${k}" ${k ? '' : 'checked'}><span>${esc(p.label || 'Obraz')}</span><b>${p.price ? esc(money(p.price)) : 'cena dohodou'}</b></label>`).join('')}</fieldset>` : ''}
  <button class="btn">Mám zájem</button></form>` : ''}
  <nav class="pager" aria-label="Další obrazy">${go(i - 1, 'prev')}${go(i + 1, 'next')}</nav>${w.sample ? '<p class="note">Ukázkový obraz a ceny.</p>' : ''}</div></main></div>
  ${footer()}<dialog id="zprava" aria-labelledby="zprava-t"></dialog>`;
}
function inquiry(w) {
  const s = store.content.site, ig = instagramName(s.instagram), mail = isEmail(s.email) ? s.email.trim() : '';
  const prices = (w.prices || []).filter((p) => p.label || p.price), p = prices[+(new FormData(document.getElementById('zajem')).get('size') ?? 0)];
  const text = `Ahoj, mám zájem o „${titleOf(w)}“${p ? ` (${[p.label, p.price && money(p.price)].filter(Boolean).join(', ')})` : ''}. Je ještě k mání?`;
  const d = document.getElementById('zprava');
  d.innerHTML = `<h2 id="zprava-t">Napiš mi</h2><p>${ig ? 'Zkopíruj si zprávu a vlož ji do chatu na Instagramu.' : 'Zprávu si před odesláním klidně uprav.'}</p>
  <label for="zprava-text" class="sr">Zpráva</label><textarea id="zprava-text" rows="4">${esc(text)}</textarea>
  <div class="actions"><button class="btn ${ig ? '' : 'quiet'}" data-copy>Zkopírovat zprávu</button>
  ${ig ? `<a class="btn quiet" href="https://ig.me/m/${ig}" rel="noopener">Otevřít Instagram</a>` : ''}
  ${mail ? `<a class="btn quiet" data-mail href="#">Napsat e-mail</a>` : ''}</div>
  ${mail ? `<p class="small">E-mail: ${esc(mail)}</p>` : ''}${!ig && !mail ? '<p class="small">Kontakt zatím není vyplněný. Doplníte ho ve správě webu.</p>' : ''}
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

let last;
export async function render() {
  applyFonts(store.content.site);
  const route = location.hash.slice(1) || 'galerie';
  if (route.startsWith('sprava')) {
    const { admin } = await import('./admin.js');
    document.body.className = 'is-admin';
    await admin(app, route);
  } else {
    document.body.className = '';
    const work = route.startsWith('obraz-') && visible().find((w) => w.id === route.slice(6));
    app.innerHTML = route.startsWith('obraz-') ? detail(route.slice(6)) : route === 'k-prodeji' ? sale() : route === 'o-mne' ? about() : home();
    document.title = work ? `${titleOf(work)} – ${store.content.site.name}` : store.content.site.name;
    const form = document.getElementById('zajem');
    if (form) form.onsubmit = (e) => { e.preventDefault(); inquiry(work); };
    if (store.isDraft && (config.demo || access.get())) {
      app.insertAdjacentHTML('beforeend', '<p class="preview">Náhled: tyto změny zatím vidíte jen vy. <a href="#sprava">Zpět do správy</a></p>');
    }
  }
  if (last !== route) { if (last !== undefined) scrollTo(0, 0); last = route; }
}
addEventListener('hashchange', render);
app.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-kind]');
  if (!b) return;
  kind = b.dataset.kind;
  await render();
  [...app.querySelectorAll('[data-kind]')].find((x) => x.dataset.kind === kind)?.focus({ preventScroll: true });
});
addEventListener('keydown', (e) => {
  if (e.target.closest?.('input, textarea, dialog') || e.metaKey || e.ctrlKey || e.altKey) return;
  const dir = { ArrowLeft: 'prev', ArrowRight: 'next' }[e.key];
  if (dir) document.querySelector(`[data-go="${dir}"]`)?.click();
});
// Čerstvě nahraný obrázek nemusí být ještě na webu, zkusíme ho vzít přímo z repozitáře.
app.addEventListener('error', (e) => {
  const cred = access.get(), src = e.target.getAttribute?.('src') || '';
  if (cred && src.startsWith('images/')) e.target.src = `https://raw.githubusercontent.com/${cred.repo}/${config.branch}/${src}`;
}, true);

store.load().then(render).catch(() => {
  app.innerHTML = '<p class="loading">Galerii se nepodařilo načíst. Zkus stránku obnovit.</p>';
});
