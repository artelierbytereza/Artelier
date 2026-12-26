// Zveřejnění změn: jeden zápis do repozitáře webu přes GitHub API.
import { config } from './config.js';
import { CONTENT_PATH } from './store.js';

const KEY = 'portfolio-pristup';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
export const access = {
  get() { const v = read(); return v.token ? v : null; },
  lastRepo: () => read().repo || '',
  set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} },
  // Neplatný klíč zapomeneme, název repozitáře zůstane předvyplněný.
  forget() { this.set({ repo: read().repo }); },
};
export function guessRepo() {
  if (config.repo) return config.repo;
  const m = /^([\w-]+)\.github\.io$/i.exec(location.hostname);
  if (!m) return '';
  return `${m[1]}/${location.pathname.split('/')[1] || m[0]}`;
}
export class ApiError extends Error { constructor(msg, status) { super(msg); this.status = status; } }

async function api(path, body, method = body ? 'POST' : 'GET', cred = access.get()) {
  if (!cred) throw new ApiError('Nejdřív se přihlaste.', 401);
  let res;
  try {
    res = await fetch(`https://api.github.com/repos/${cred.repo}${path}`, {
      method, cache: 'no-store', body: body && JSON.stringify(body),
      headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${cred.token}` },
    });
  } catch { throw new ApiError('Nejde se připojit. Zkontrolujte internet a zkuste to znovu.', 0); }
  if (res.ok) return res.json();
  throw new ApiError({
    401: 'Přístupový klíč neplatí nebo mu vypršela platnost. Vytvořte nový a přihlaste se znovu.',
    403: 'Klíč nemá právo měnit web. Při jeho vytváření nastavte „Contents: Read and write“.',
    404: 'Repozitář webu se nenašel. Zkontrolujte jeho název a jestli k němu klíč patří.',
  }[res.status] || `GitHub změnu nepřijal (chyba ${res.status}). Zkuste to za chvíli znovu.`, res.status);
}
const decode = (b64) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), (c) => c.charCodeAt(0))));
const toBase64 = (blob) => new Promise((ok, no) => {
  const r = new FileReader();
  r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1));
  r.onerror = () => no(new Error('Obrázek nejde přečíst'));
  r.readAsDataURL(blob);
});
export async function fetchContent(cred) {
  const f = await api(`/contents/${CONTENT_PATH}?ref=${encodeURIComponent(config.branch)}`, null, 'GET', cred);
  return { content: decode(f.content), sha: f.sha };
}
export const usedFiles = (c) => new Set([c.site.portrait, ...Object.values(c.site.cats || {}).map((x) => x.image), ...(c.site.photos || []), ...c.works.flatMap((w) => [w.image, w.thumb, ...(w.v || []), ...(w.photos || []).flatMap((x) => [x.image, x.thumb, ...(x.v || [])]), ...(w.variants || []).map((v) => v.image)])].filter((p) => p && !p.startsWith('css/')));

export async function publish(store, { force = false, onStep = () => {} } = {}) {
  onStep('Kontroluji web…');
  const ref = `/git/refs/heads/${config.branch}`;
  const head = (await api(`/git/ref/heads/${config.branch}`)).object.sha;
  const base = (await api(`/git/commits/${head}`)).tree.sha;
  const { tree, truncated } = await api(`/git/trees/${base}?recursive=1`);
  const remote = new Map(tree.filter((t) => t.type === 'blob').map((t) => [t.path, t.sha]));
  if (!force && store.baseSha && remote.get(CONTENT_PATH) !== store.baseSha) {
    throw new ApiError('Web mezitím někdo změnil z jiného zařízení.', 409);
  }
  const used = usedFiles(store.content), changes = [];
  const fresh = [...used].filter((p) => !remote.has(p));
  for (const [i, path] of fresh.entries()) {
    onStep(`Nahrávám obrázky ${i + 1} z ${fresh.length}…`);
    const file = await store.file(path);
    if (!file) throw new ApiError('Jeden z nových obrázků v tomto zařízení chybí. Nahrajte ho prosím znovu.', 0);
    const { sha } = await api('/git/blobs', { content: await toBase64(file), encoding: 'base64' });
    changes.push({ path, mode: '100644', type: 'blob', sha });
  }
  if (!truncated) for (const path of remote.keys()) {
    if (/^(images|photos)\//.test(path) && !used.has(path)) changes.push({ path, mode: '100644', type: 'blob', sha: null });
  }
  onStep('Zveřejňuji…');
  const { sha: contentSha } = await api('/git/blobs', { content: JSON.stringify(store.content, null, 2) + '\n', encoding: 'utf-8' });
  changes.push({ path: CONTENT_PATH, mode: '100644', type: 'blob', sha: contentSha });
  const next = await api('/git/trees', { base_tree: base, tree: changes });
  const commit = await api('/git/commits', { message: 'Úprava galerie', tree: next.sha, parents: [head] });
  try { await api(ref, { sha: commit.sha }, 'PATCH'); } catch (e) {
    throw e.status === 422 ? new ApiError('Web mezitím někdo změnil z jiného zařízení.', 409) : e;
  }
  return contentSha;
}
