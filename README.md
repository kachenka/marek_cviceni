# Kettlebell trénink

Statická webová aplikace bez sestavování a bez serveru. Stačí nahrát celou složku na běžný web (https).
Otevření souboru `index.html` přímo z disku nestačí, YouTube by videa nepřehrál.

- `data.js`: knihovna cviků, videa a kresby
- `app.js`: časovač, úprava cviků, kalendář
- `install.js`: okno pro přidání na plochu telefonu
- Nastavení, cviky a kalendář se ukládají jen v prohlížeči daného zařízení (localStorage).
- Při každé změně zvyš v `index.html` číslo verze (`APP_V` a všechna `?v=`), jinak telefony drží starou verzi.
