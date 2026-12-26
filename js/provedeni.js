// Fotky provedení ke konkrétním fotkám kalendářů. U každé je, jaká vazba na ní je,
// a obrázek stejného měsíce s tou druhou (poskládaný z fotek kalendářů).
import { kindOf } from './util.js';
const PAIRS = {
  'images/reh4yyp3qr10.jpg': ['krouzky', 'kveten-spony'],
  'photos/m1ml0mvshxt6.jpg': ['krouzky', 'duben-spony'],
  'photos/r5lcmi8c7nyg.jpg': ['spony', 'cervenec-krouzky'],
  'photos/wff8wlad10r8.jpg': ['krouzky', 'brezen-spony'],
  'photos/gpfhicrmuv9b.jpg': ['spony', 'listopad-krouzky'],
  'photos/ztzgkmse0omq.jpg': ['krouzky', 'srpen-spony'],
  'images/0wpwejlytn7a.jpg': ['spony', '2024-cervenec-krouzky'],
  'photos/qpv3aj4e75kr.jpg': ['krouzky', '2024-prosinec-spony'],
  'photos/0xldv7ggm2em.jpg': ['krouzky', '2024-rijen-spony'],
  'photos/hlhqnq2tejxc.jpg': ['spony', '2024-kveten-krouzky'],
  'photos/398ph7ma8y5x.jpg': ['krouzky', '2024-duben-spony'],
  'images/7jktc7l1jpq2.jpg': ['spony', '2025-prosinec-krouzky'],
};
const bindingOf = (label) => (/krou/i.test(label) ? 'krouzky' : /spon/i.test(label) ? 'spony' : '');
/* Fotka k provedení: vlastní, pak připravená dvojice, jinak u kalendáře rovnou ta velká. */
export function variantPhoto(w, photo, v, k) {
  if (photo.v?.[k]) return photo.v[k];
  if (kindOf(w) !== 'Kalendáře' || !photo.image) return v.image;
  const pair = PAIRS[photo.image], want = bindingOf(v.label || '');
  return pair && want && pair[0] !== want ? `css/vazby/${pair[1]}.jpg` : photo.image;
}
