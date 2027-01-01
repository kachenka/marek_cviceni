# Kettlebell trénink

## Nahrání na hosting
1. Nahraj obsah téhle složky na web s PHP 7.4 nebo novějším. Adresa musí mít https.
2. Hned potom stránku otevři a vytvoř si svůj profil. Kdo to udělá první, je správce.
3. V části Profil a statistiky přidej další lidi a dej jim jejich heslo.

Když aplikace hlásí, že nejde vytvořit složka `data`, nastav složce s aplikací právo k zápisu.

- **Nová verze:** přepiš soubory. Složku `data` nemaž, jsou v ní všechny záznamy, hesla (jen otisky) a denní zálohy profilů za posledních 14 dnů, kdy se něco změnilo.
- **Správce zapomněl heslo:** přes FTP otevři `data/uzivatele.php` a hodnotu `heslo` u svého jména nahraď otiskem nového hesla (PHP funkce `password_hash`).
- **Bez PHP** (třeba GitHub Pages) aplikace funguje bez přihlášení a ukládá jen do telefonu.

## Soubory
- `cviky.json`: cviky, popisy, odkazy na videa a výchozí nastavení
- `anim.js`: animované postavičky (pole `animace` v JSON říká, kterou použít)
- `app.js`: časovač, cviky, kalendář, profil a statistiky
- `server.js`: spojení se serverem, `api.php`: přihlášení a ukládání do JSON
- `install.js`: okno pro přidání na plochu telefonu
- Při každé změně zvyš v `index.html` číslo verze (`APP_V` a všechna `?v=`), jinak telefony drží starou verzi.
