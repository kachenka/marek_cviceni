'use strict';
// Okno „Přidat na plochu“. Android (Chrome) umí spustit instalaci tlačítkem, ale událost beforeinstallprompt
// posílá až po ťuknutí a asi 30 s na stránce. Do té doby a na iPhonu okno ukazuje postup.
const Install = (() => {
  const KEY = 'kettlebell.install', ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const android = /Android/.test(ua), inApp = /FBAN|FBAV|Instagram|Messenger|; wv\)/.test(ua);
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const get = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  const set = (v) => { try { localStorage.setItem(KEY, v); } catch {} };
  let ev = null, dlg = null;
  const can = () => !window.KB_DEMO && (ios || android) && !standalone() && get() !== 'done';

  const steps = () => inApp
    ? [ios ? 'Otevři tuhle stránku v Safari, odsud to nejde.' : 'Otevři tuhle stránku v Chromu, odsud to nejde.', 'Okno se ti tam ukáže znovu.']
    : ios
      ? ['Ťukni na <b>•••</b> vedle adresy a pak na <b>Sdílet</b>. Na starším iPhonu je Sdílet (čtvereček se šipkou) rovnou na liště.', 'Sjeď níž a zvol <b>Přidat na plochu</b>.', 'Potvrď tlačítkem <b>Přidat</b>.']
      : ['Otevři nabídku prohlížeče, většinou <b>⋮</b> vpravo nahoře.', 'Zvol <b>Přidat na plochu</b> nebo <b>Instalovat aplikaci</b>.', 'Potvrď to.'];

  function draw() {
    dlg.innerHTML = `<div class="col"><img src="icon-192.png" alt="" width="64" height="64" style="border-radius:14px"><h2 id="ins-h">Přidej si trénink na plochu</h2>
<div>Otevřeš ho pak jedním ťuknutím jako každou jinou aplikaci.</div>
${ev ? '<button class="btn" data-i="go">Přidat na plochu</button>' : `<ol>${steps().map((s) => `<li>${s}</li>`).join('')}</ol>${ios && !inApp ? '<div class="m">Do kalendáře zapisuj až v aplikaci z plochy, má vlastní záznamy.</div>' : ''}`}
<button class="btn ${ev ? 'line' : ''}" data-i="later">${ev ? 'Teď ne' : 'Rozumím'}</button><button class="link" style="align-self:center" data-i="never">Už neukazovat</button></div>`;
  }
  function open() {
    if (!dlg) {
      dlg = document.createElement('dialog'); dlg.id = 'install'; dlg.setAttribute('aria-labelledby', 'ins-h');
      dlg.addEventListener('click', async (e) => {
        const i = e.target.closest('[data-i]')?.dataset.i;
        if (i === 'never') set('never');
        if (i === 'go' && ev) { const p = ev; ev = null; p.prompt(); try { await p.userChoice; } catch {} }
        if (i) dlg.close();
      });
      document.body.append(dlg);
    }
    draw(); if (!dlg.open) dlg.showModal();
  }
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ev = e; if (dlg && dlg.open) draw(); });
  window.addEventListener('appinstalled', () => { set('done'); ev = null; if (dlg && dlg.open) dlg.close(); window.dispatchEvent(new Event('hashchange')); });
  // Hned po otevření aplikace, pokud ještě není na ploše a okno nikdo nevypnul.
  window.addEventListener('DOMContentLoaded', () => { if (can() && get() !== 'never') open(); });
  return { can, open };
})();
