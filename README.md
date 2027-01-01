# Kettlebell trénink

Statická webová aplikace bez sestavování a bez serveru. Stačí nahrát celou složku na běžný web (https).
Otevření souboru `index.html` přímo z disku nestačí, prohlížeč by nenačetl `cviky.json`.

- `cviky.json`: cviky, popisy, odkazy na videa a výchozí nastavení
- `anim.js`: animované postavičky (pole `animace` v JSON říká, kterou použít)
- `app.js`: časovač, úprava cviků, kalendář, záloha
- `install.js`: okno pro přidání na plochu telefonu
- Nastavení, cviky a kalendář se ukládají jen v prohlížeči daného zařízení (localStorage, formát JSON). V nastavení jdou stáhnout do souboru a zase načíst.
- Při každé změně zvyš v `index.html` číslo verze (`APP_V` a všechna `?v=`), jinak telefony drží starou verzi.
