// Příprava obrázku před nahráním: zmenšení, náhled a paleta barev.
export async function openImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } catch {
    throw new Error(`Soubor „${file.name}“ nejde otevřít. Exportujte obraz jako JPEG nebo PNG.`);
  } finally { setTimeout(() => URL.revokeObjectURL(url), 60000); }
}
function draw(img, max) {
  const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.naturalWidth * k));
  c.height = Math.max(1, Math.round(img.naturalHeight * k));
  const x = c.getContext('2d', { willReadFrequently: max < 100 });
  x.fillStyle = '#fff';
  x.fillRect(0, 0, c.width, c.height);
  x.imageSmoothingQuality = 'high';
  x.drawImage(img, 0, 0, c.width, c.height);
  return c;
}
const jpeg = (c, q) => new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('Obrázek se nepodařilo zpracovat'))), 'image/jpeg', q));

function palette(img) {
  const c = draw(img, 64), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, bins = new Map();
  for (let i = 0; i < d.length; i += 4) {
    const k = (d[i] >> 5) * 64 + (d[i + 1] >> 5) * 8 + (d[i + 2] >> 5), b = bins.get(k) || [0, 0, 0, 0];
    b[0] += d[i]; b[1] += d[i + 1]; b[2] += d[i + 2]; b[3]++;
    bins.set(k, b);
  }
  const list = [...bins.values()].map(([r, g, b, n]) => {
    const p = [r / n, g / n, b / n];
    return { p, score: Math.sqrt(n) * (22 + Math.max(...p) - Math.min(...p)) };
  }).sort((a, b) => b.score - a.score);
  const out = [];
  for (const min of [90, 45, 0]) for (const { p } of list) {
    if (out.length < 5 && !out.includes(p) && out.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) > min)) out.push(p);
  }
  return out.map((p) => '#' + p.map((v) => Math.round(v).toString(16).padStart(2, '0')).join(''));
}
// Barvy fotky, která už je na webu.
export async function paletteOf(src) {
  const img = new Image();
  img.src = src;
  await img.decode();
  return palette(img);
}
export async function prepareImage(file) {
  const img = await openImage(file), big = draw(img, 2000);
  return { full: await jpeg(big, 0.86), thumb: await jpeg(draw(img, 900), 0.82), w: big.width, h: big.height, palette: palette(img) };
}
