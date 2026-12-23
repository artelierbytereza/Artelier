# Můj web s obrazy: jak ho postavit a spravovat

Všechno běží na tvém účtu a zdarma. První spuštění udělej na počítači (asi půl hodiny), potom stačí iPad.

## 1. Účet na GitHubu

1. Na [github.com/signup](https://github.com/signup) si založ účet na svůj e-mail.
2. **Uživatelské jméno bude v adrese webu.** Se jménem `anna-maluje` bude web na `https://anna-maluje.github.io`. Piš jen malá písmena, číslice a pomlčky.
3. Zapni si dvoufázové přihlášení a schovej si záložní kódy.

## 2. Nahrání webu

1. Rozbal soubor ZIP v počítači.
2. Otevři [github.com/new](https://github.com/new). Jako název repozitáře napiš přesně `tvoje-jmeno.github.io` (se svým uživatelským jménem), zvol **Public** a vytvoř ho.
3. Na stránce prázdného repozitáře klikni na **uploading an existing file**.
4. Otevři rozbalenou složku, označ v ní **všechno** a přetáhni do okna. Přetahuj obsah složky, ne složku samotnou: `index.html` musí být hned nahoře.
5. Počkej, až se soubory nahrají, a klikni na **Commit changes**.

## 3. Zapnutí webu

1. V repozitáři otevři **Settings → Pages**.
2. Zkontroluj zdroj **Deploy from a branch**, větev `main`, složku `/ (root)`. Pokud tam nejsou, nastav je a dej **Save**.
3. Za pár minut otevři `https://tvoje-jmeno.github.io`.

## 4. Klíč ke správě

1. Otevři [nový klíč](https://github.com/settings/personal-access-tokens/new) a pojmenuj ho třeba `iPad`.
2. **Expiration:** co nejdelší. Po vypršení si jen vytvoříš nový, o nic nepřijdeš.
3. **Repository access:** Only select repositories a jen tenhle repozitář.
4. **Permissions → Repository permissions → Contents: Read and write.** Nic dalšího.
5. Klíč zkopíruj, ukáže se jen jednou. Nejlepší je uložit ho do správce hesel.
6. Na iPadu otevři `https://tvoje-jmeno.github.io/#sprava`, vlož klíč a přidej si stránku na plochu.

**Klíč nikomu neposílej a nevkládej ho ani do Clauda.** Kdo ho má, může měnit web. Když unikne, na GitHubu ho smaž a vytvoř nový.

## 5. Vlastní obsah a Instagram

1. Ve správě vyplň **Texty a kontakt** a smaž ukázkové obrazy.
2. Nahraj první obraz a klepni na **Zveřejnit změny**. Za pár minut zkontroluj web na telefonu.
3. Adresu dej na Instagram: **Upravit profil → Odkazy**.

## Běžné používání (Claude není potřeba)

- **Přidat obrazy**: v Procreate exportujte JPEG nebo PNG do Fotek a ve správě je vyberte, klidně víc najednou. Web si je sám zmenší.
- **Upravit**: klepněte na obraz. Název, popis, stav, velikosti, ceny a barva pozadí.
- **Zveřejnit změny**: dokud na tlačítko neklepnete, změny vidíte jen vy v tomto zařízení. Na webu se objeví během pár minut.

## Úpravy vzhledu s Claudem zdarma

Na změny, které správa neumí (barvy, písmo, nová část stránky), použij [claude.ai](https://claude.ai) na svém účtu.

**Jednou na začátku**

1. Vytvoř projekt, třeba „Můj web“.
2. Do jeho souborů přidej z GitHubu svůj repozitář. Když to nepůjde, nahraj ručně `CLAUDE.md`, `css/style.css` a `js/site.js`.
3. Do instrukcí projektu napiš: *Řiď se souborem CLAUDE.md.*

**Pokaždé**

1. Napiš, co chceš, a klidně přilož snímek obrazovky. Třeba: *Chci místo žluté na úvodu světle zelenou.*
2. Claude vrátí celý upravený soubor a řekne, který to je.
3. Na GitHubu ten soubor otevři, klikni na tužku, vše smaž, vlož novou verzi a dej **Commit changes**.
4. Za pár minut zkontroluj web.
5. Než začneš další úpravu, v projektu soubory z GitHubu znovu synchronizuj, ať Claude nepracuje se starou verzí.

**Když se něco rozbije:** na GitHubu otevři ten soubor, klikni na **History**, vyber předchozí verzi, zkopíruj její obsah a vlož ho zpátky. Nic se neztratí.

Bezplatný Claude má limit na počet zpráv. Když ho vyčerpáš, počkej, web mezitím běží dál.

## Dobré vědět

- Repozitář je veřejný. Smazaný obraz zmizí z webu, ale zůstane v historii repozitáře. Nahrávejte jen to, co může být veřejné. Obrazy se ukládají nejvýš v rozměru 2000 px, plné rozlišení pro tisk na web nejde.
- V galerii jsou obrazy oříznuté do oblých tvarů. Celý obraz je vidět po rozkliknutí.
- Web neprovádí platby. Zájemce pošle zprávu a zbytek si domluvíte. GitHub Pages není určené pro plnohodnotné e-shopy; kdyby prodej převážil, web jde beze změny přesunout na jiný hosting.
- Písma Gabarito a Figtree mají licenci OFL (složka `fonts`).
