// Obsah webu: zveřejněná verze ze souboru data/content.json a rozpracovaná verze v prohlížeči.
import { config } from './config.js';
import { fillPrices } from './util.js';

export const CONTENT_PATH = 'data/content.json';
const FRESH_MS = 15 * 60 * 1000; // tak dlouho po zveřejnění ukazujeme místní kopii, než se web přestaví
const memory = new Map();
let dbPromise;

function db() {
  dbPromise ??= new Promise((resolve) => {
    try {
      const rq = indexedDB.open('portfolio', 1);
      rq.onupgradeneeded = () => rq.result.createObjectStore('kv');
      rq.onsuccess = () => resolve(rq.result);
      rq.onerror = rq.onblocked = () => resolve(null);
    } catch { resolve(null); }
  });
  return dbPromise;
}
async function run(mode, fn) {
  const d = await db();
  if (!d) return undefined;
  return new Promise((resolve, reject) => {
    const tx = d.transaction('kv', mode), rq = fn(tx.objectStore('kv'));
    tx.oncomplete = () => resolve(rq.result);
    tx.onerror = tx.onabort = () => reject(tx.error || new Error('Uložení se nepovedlo'));
  });
}
const get = async (k) => (await run('readonly', (s) => s.get(k)).catch(() => undefined)) ?? memory.get(k);
const set = async (k, v) => { memory.set(k, v); await run('readwrite', (s) => s.put(v, k)); };
const del = async (k) => { memory.delete(k); await run('readwrite', (s) => s.delete(k)).catch(() => {}); };
const keys = async () => [...new Set([...(await run('readonly', (s) => s.getAllKeys()).catch(() => []) ?? []), ...memory.keys()])];

let content = null;
export const store = {
  get content() { return content; },
  set content(value) { content = fillPrices(value); },
  isDraft: false,
  baseSha: null, // verze content.json, ze které rozpracované změny vycházejí
  urls: new Map(),

  async load() {
    for (const k of await keys()) {
      if (k.startsWith('file:') && !this.urls.has(k.slice(5))) {
        const f = await get(k);
        if (f) this.urls.set(k.slice(5), URL.createObjectURL(f));
      }
    }
    const draft = await get('draft');
    if (draft) { this.content = draft.content; this.baseSha = draft.baseSha; this.isDraft = true; return; }
    this.isDraft = false;
    const local = await get('published');
    if (local && (config.demo || Date.now() - local.at < FRESH_MS)) { this.content = local.content; return; }
    const res = await fetch(CONTENT_PATH, { cache: 'no-cache' });
    if (!res.ok) throw new Error('Obsah webu se nepodařilo načíst');
    this.content = await res.json();
  },

  img(path) { return this.urls.get(path) || path || ''; },
  file: (path) => get('file:' + path),
  async addFile(path, blob) { await set('file:' + path, blob); this.urls.set(path, URL.createObjectURL(blob)); },

  async saveDraft() { this.isDraft = true; await set('draft', { content: this.content, baseSha: this.baseSha }); },
  async markPublished(sha) {
    this.baseSha = sha ?? this.baseSha;
    await set('published', { content: structuredClone(this.content), at: Date.now() });
    await del('draft');
    this.isDraft = false;
  },
  async discardDraft() { await del('draft'); this.isDraft = false; },
  async resetLocal() { for (const k of await keys()) await del(k); this.urls.clear(); this.isDraft = false; },
  // Místní kopie obrázků, které už jsou dávno na webu, není potřeba držet.
  async cleanup() {
    if (config.demo || this.isDraft) return;
    const p = await get('published');
    if (p && Date.now() - p.at < FRESH_MS) return;
    await this.resetLocal();
  },
};
