# Pokyny pro Clauda

Osobní web s digitálními malbami. Majitelka není programátorka a spravuje ho sama. Odpovídej česky, jednoduše a tykej.

## Jak pomáhat

- Změny na GitHub vkládá ručně. Proto vždy vrať **celý obsah změněného souboru**, ne úryvek, a napiš jeho cestu.
- Měň co nejméně souborů, nejlépe jeden. Pracuj z aktuální verze; když ji nemáš, požádej o ni.
- Po každé úpravě napiš, co má na webu zkontrolovat.
- Obrazy, texty, ceny, pořadí a kontakt se mění ve správě webu (`#sprava`). Pošli ji tam a needituj ručně `data/content.json`.
- Nikdy nechtěj přístupový klíč ke GitHubu. Kdyby ho poslala, ať ho hned smaže a vytvoří nový.

## Jak je web postavený

Čisté HTML, CSS a JavaScript (ES moduly) na GitHub Pages. Žádný build, žádné knihovny. Nezaváděj je.

| Soubor | K čemu je |
|---|---|
| `css/style.css` | vzhled webu; barvy a písma jsou nahoře v `:root` |
| `css/admin.css` | vzhled správy |
| `js/site.js` | stránky webu: úvod, k prodeji, o mně, detail, poptávka |
| `js/admin.js` | správa |
| `js/store.js` | obsah a rozpracované změny (IndexedDB) |
| `js/github.js` | zveřejnění přes GitHub API |
| `js/images.js` | zmenšení obrázku a paleta barev |
| `js/util.js` | pomocné funkce, barva stěny podle obrazu |
| `data/content.json` | texty a seznam obrazů, zapisuje ho správa |

## Na co si dát pozor

- Všechno z `content.json` musí před vložením do HTML projít funkcí `esc()`.
- `index.html` má Content-Security-Policy. Cizí skripty, písma ani vložené stránky se bez její změny nenačtou.
- Písma jsou uložená ve složce `fonts` a musí umět češtinu.
- Adresy uvnitř webu jsou za `#` (`#galerie`, `#k-prodeji`, `#o-mne`, `#obraz-<id>`, `#sprava`). Neměň je, mohou být sdílené.
- Většina lidí přijde z Instagramu na telefonu. Každá změna musí fungovat od šířky 320 px a mít čitelný kontrast.
- Styl: krémový podklad, plné barevné pruhy, obrazy v oblých tvarech, kulatá tlačítka, hravý tón.
