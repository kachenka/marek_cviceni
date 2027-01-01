'use strict';
// Spojení s api.php. Když na webu PHP není (třeba GitHub Pages), aplikace ukládá jen do telefonu.
const Server = (() => {
  const JA = 'kettlebell.ja';
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const write = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const me = read(JA);
  const X = {
    on: !!me, ready: true, me: me && typeof me.id === 'string' ? me : null, lib: [], people: [], status: '', hooks: null,
    setMe(u) { X.me = u; write(JA, u); },
    // Vrátí odpověď serveru. Chyba má .code (0 = nejde se spojit) a srozumitelný text.
    async call(a, body) {
      let r, o = null;
      try {
        r = await fetch('api.php?a=' + a, { cache: 'no-store', signal: AbortSignal.timeout?.(12000), ...(body ? { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Kettlebell': '1' }, body: JSON.stringify(body) } : {}) });
        o = JSON.parse(await r.text());
      } catch {}
      if (o && o.kettlebell === 1 && r.ok) return o;
      throw Object.assign(new Error(o && o.chyba || 'Nejde se spojit se serverem.'), { code: o && o.kettlebell === 1 ? r.status : 0, body: o, reached: !!r && r.status < 500 });
    },
    async init() {
      if (window.KB_DEMO) { X.on = false; return; }
      try { const o = await X.call('stav'); X.on = true; X.ready = o.nastaveno; if (o.ja) X.setMe(o.ja); else { X.expired = X.me; X.setMe(null); } }
      catch (e) { X.on = !!X.me || e.code > 0; X.status = X.on ? 'Server teď neodpovídá, záznamy čekají v telefonu.' : ''; X.down = e.code > 0 ? e.message : ''; }
    },
  };

  // Třícestné sloučení: co se od poslední shody změnilo tady, má přednost, jinak platí server.
  const J = JSON.stringify;
  function merge(base, mine, srv) {
    const pick = (b, m, s) => J(m) !== J(b) ? m : s, out = { ...srv, set: {}, log: {}, plan: {} };
    for (const k of ['days', 'start', 'ex']) out[k] = pick(base[k], mine[k], srv[k]);
    // Cvik, který mezitím přiřadil správce, se neztratí, ani když si tu sestavu zrovna měníš.
    if (out.ex === mine.ex) out.ex = [...mine.ex, ...srv.ex.filter((x) => ![...base.ex, ...mine.ex].some((y) => y.id === x.id))];
    for (const k in srv.set) out.set[k] = pick(base.set[k], mine.set[k], srv.set[k]);
    for (const g of ['log', 'plan']) for (const k of new Set([...Object.keys(mine[g]), ...Object.keys(srv[g])])) { const v = pick(base[g][k], mine[g][k], srv[g][k]); if (v !== undefined) out[g][k] = v; }
    return out;
  }
  let busy = false, again = false, timer = 0;
  // hooks: get() → data nebo null, set(data), clean(o), key → klíč v telefonu
  async function sync() {
    if (!X.on || !X.me) return;
    if (busy) { again = true; return; }
    busy = true; clearTimeout(timer);
    const id = X.me.id, H = X.hooks, BASE = 'kettlebell.base.' + id;
    try {
      for (let i = 0; i < 4; i++) {
        again = false;
        const r = await X.call('data'); if (!X.me || X.me.id !== id) return;
        X.lib = r.knihovna || [];
        const srv = H.clean(r.data), base = H.clean(read(BASE)), now = H.get();
        const mine = now && H.clean(now), m = H.clean(!mine ? srv : !srv ? mine : !base ? { ...srv, log: { ...mine.log, ...srv.log }, plan: { ...mine.plan, ...srv.plan } } : merge(base, mine, srv));
        if (J(m) !== J(mine)) H.set(m);
        if (J(m) !== J(srv)) { try { await X.call('ulozit', { rev: r.rev, data: m }); } catch (e) { if (e.code === 409) continue; throw e; } }
        if (!X.me || X.me.id !== id) return;
        write(BASE, m);
        if (!again && J(H.clean(H.get())) === J(m)) break;
      }
      const t = new Date(); X.status = 'Uloženo na serveru v ' + t.getHours() + ':' + String(t.getMinutes()).padStart(2, '0') + '.';
    } catch (e) {
      if (e.code === 401) { X.expired = X.me; X.setMe(null); X.hooks.out(); }
      else { X.status = e.code ? e.message : 'Server teď neodpovídá, záznamy čekají v telefonu.'; timer = setTimeout(sync, 30000); }
    } finally { busy = false; X.hooks.status(); if (again) soon(); }
  }
  const soon = () => { clearTimeout(timer); timer = setTimeout(sync, 700); };
  window.addEventListener('online', () => sync());
  return Object.assign(X, { sync, soon, merge });
})();
