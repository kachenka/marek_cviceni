'use strict';
// Animované postavičky. Každý cvik je funkce k → obrázek, kde k jde plynule 0 → 1 → 0.
// Klouby se dopočítávají z délek kostí, takže ruce a nohy se při pohybu nenatahují.
const Anim = (() => {
  const C = { shirt: '#2457C5', shirt2: '#1B4194', short: '#14213D', short2: '#0C1428', skin: '#EBAA80', skin2: '#CF8D64', hair: '#3A2417', shoe: '#FFFFFF', shoe2: '#D5DCE8', kb: '#FF7A33', kb2: '#D95A17' };
  const UA = 30, FA = 28, TH = 40, SH = 40, TO = 54, FLOOR = 190;
  const mix = (a, b, k) => a + (b - a) * k, mixP = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k)];
  const pol = (p, deg, r) => [p[0] + Math.cos(deg * Math.PI / 180) * r, p[1] - Math.sin(deg * Math.PI / 180) * r]; // 0° vpravo, 90° nahoru
  const f = (n) => n.toFixed(1), P = (p) => f(p[0]) + ' ' + f(p[1]);
  const ln = (pts, c, w) => `<path d="M${pts.map(P).join('L')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  // Kloub mezi a–b (loket, koleno), s = na kterou stranu se ohne.
  function joint(a, b, l1, l2, s) {
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.min(Math.hypot(dx, dy) || 1, l1 + l2 - 0.05), n = Math.hypot(dx, dy) || 1;
    const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)) * s;
    return [a[0] + dx / n * x - dy / n * h, a[1] + dy / n * x + dx / n * h];
  }
  const leg = (hip, ank, s, far, toe = [13, 3]) => legK(hip, joint(hip, ank, TH, SH, s), ank, far, toe);
  const legK = (hip, knee, ank, far, toe = [13, 3]) => ln([knee, ank], far ? C.skin2 : C.skin, 12) + ln([hip, knee], far ? C.short2 : C.short, 18) + ln([ank, [ank[0] + toe[0], ank[1] + toe[1]]], far ? C.shoe2 : C.shoe, 10);
  const armK = (sh, el, hand, far) => ln([sh, el, hand], far ? C.skin2 : C.skin, 10) + ln([sh, mixP(sh, el, 0.6)], far ? C.shirt2 : C.shirt, 14) + `<circle cx="${f(hand[0])}" cy="${f(hand[1])}" r="6" fill="${far ? C.skin2 : C.skin}"/>`;
  const arm = (sh, hand, s, far) => armK(sh, joint(sh, hand, UA, FA, s), hand, far);
  // Zepředu se ruce zkracují perspektivou, loket je proto daný posunem od středu paže.
  const armF = (sh, hand, dx, dy) => armK(sh, [(sh[0] + hand[0]) / 2 + dx, (sh[1] + hand[1]) / 2 + dy], hand);
  const torso = (hip, sh, w = 25) => ln([hip, sh], C.shirt, w) + `<circle cx="${f(hip[0])}" cy="${f(hip[1])}" r="${w / 2}" fill="${C.short}"/>`;
  const head = (p, rot) => `<g transform="translate(${P(p)}) rotate(${f(rot)})"><path d="M-2 8V18" stroke="${C.skin2}" stroke-width="9" stroke-linecap="round"/><circle r="13.5" fill="${C.skin}"/><path d="M-9 10A13.5 13.5 0 0 1 11-8Q5-5 0-6Q-3 0-5 2Q-8 4-9 10Z" fill="${C.hair}" stroke="${C.hair}" stroke-width="2" stroke-linejoin="round"/><circle cx="7" cy="-1" r="1.7" fill="${C.hair}"/><path d="M5.500 6Q8 7.500 10.500 5.500" fill="none" stroke="${C.hair}" stroke-width="1.500" stroke-linecap="round"/></g>`;
  const headF = (p) => `<g transform="translate(${P(p)})"><path d="M0 8V20" stroke="${C.skin2}" stroke-width="11" stroke-linecap="round"/><circle r="14" fill="${C.skin}"/><path d="M-14 0A14 14 0 0 1 14 0Q9-7 3-7Q-6-7-14 0Z" fill="${C.hair}" stroke="${C.hair}" stroke-width="2" stroke-linejoin="round"/><circle cx="-5" cy="1" r="1.700" fill="${C.hair}"/><circle cx="5" cy="1" r="1.700" fill="${C.hair}"/><path d="M-4 6.500Q0 9.500 4 6.500" fill="none" stroke="${C.hair}" stroke-width="1.500" stroke-linecap="round"/></g>`;
  // Kettlebell: p = střed koule, deg = směr od koule k madlu (90 = madlo nahoře).
  const bell = (p, deg = 90) => `<g transform="translate(${P(p)}) rotate(${f(90 - deg)})"><path d="M-8-9L-7-20Q0-27 7-20L8-9" fill="none" stroke="${C.kb2}" stroke-width="5" stroke-linejoin="round"/><circle r="14" fill="${C.kb}"/><path d="M-8 5A10 10 0 0 0 6 7" fill="none" stroke="${C.kb2}" stroke-width="2.500" stroke-linecap="round"/></g>`;
  const GRIP = 20; // vzdálenost dlaně na madle od středu koule

  // Postoj z boku: kotník, kyčel, sklon trupu, hlava.
  function side(hip, tilt, o = {}) {
    const ank = o.ank || [138, 181], sh = pol(hip, tilt, TO), hd = pol(pol(sh, tilt, 19), 0, 3), s = o.knee || -1;
    return { sh, far: leg([hip[0] + 2, hip[1]], [ank[0] + 7, ank[1]], s, true), near: leg(hip, ank, s), body: torso(hip, sh), head: head(hd, o.look ?? (90 - tilt) * 0.55) };
  }
  const STAND = [139, 102];
  const lie = (legs) => ({ sh: [88, 172], far: legs[0], near: legs[1], body: torso([142, 174], [88, 172]), head: head([62, 170], -90) });
  const front = (sway = 0) => {
    const hip = [150, 110], L = [133 + sway, 62], R = [167 + sway, 62];
    return { L, R, legs: legK([142, 112], [137, 148], [134, 181], false, [-5, 4]) + legK([158, 112], [163, 148], [166, 181], false, [5, 4]), body: `<path d="M${P(L)}L${P(R)}L161 108L139 108Z" fill="${C.shirt}" stroke="${C.shirt}" stroke-width="14" stroke-linejoin="round"/>` + ln([[141, 112], [159, 112]], C.short, 20) };
  };

  const F = {
    // Přítah v předklonu: trup drží, lokty jdou dozadu podél těla.
    row: { d: 2.6, k(k) {
      const b = side([106, 114], 24), h = mixP([b.sh[0] + 1, b.sh[1] + 57], [b.sh[0] - 20, b.sh[1] + 26], k);
      return b.far + b.near + arm(b.sh, h, 1, true) + bell([h[0], h[1] + GRIP]) + b.head + b.body + arm(b.sh, h, 1);
    } },
    // Tlak vleže: lokty od země do natažení.
    press: { d: 2.8, k(k) {
      const b = lie([leg([142, 174], [196, 181], -1, true), leg([142, 174], [188, 182], -1)]), h = mixP([103, 146], [90, 116], k);
      return b.far + b.near + b.head + b.body + arm(b.sh, h, 1, true) + bell([h[0], h[1] - 9]) + arm(b.sh, h, 1);
    } },
    // Kroužení kolem hlavy: dva kruhy jedním, dva druhým směrem.
    halo: { d: 12, vb: '20 -14 260 206', raw: true, k(u) {
      const turn = u < 0.5 ? u * 4 : 4 - u * 4, a = (turn * 360 + 270) * Math.PI / 180, b = front(Math.cos(a) * 2), hd = [150 + Math.cos(a) * -1.5, 33];
      const c = [150 + Math.cos(a) * 31, 32 - Math.sin(a) * 13], inFront = Math.sin(a) < 0.15;
      const q = (1 - Math.sin(a)) / 2, ex = mix(-20, -14, q), ey = mix(-4, 16, q), kb = bell(c, 270), full = Math.sin(a) < -0.6;
      const L = armF(b.L, [c[0] - 9, c[1] + 11], ex, ey), R = armF(b.R, [c[0] + 9, c[1] + 11], -ex, ey), H = headF(hd);
      if (!inFront) return b.legs + L + R + kb + b.body + H;
      if (full) return b.legs + b.body + H + kb + L + R;
      return b.legs + b.body + (c[0] > 150 ? L + H + kb + R : R + H + kb + L);
    } },
    // Bicepsový zdvih: loket zůstává u těla, hýbe se jen předloktí.
    curl: { d: 2.8, k(k) {
      const b = side(STAND, 90), el = [b.sh[0] + 1, b.sh[1] + UA], a = mix(-78, 44, k), h = pol(el, a, FA), c = pol(h, a, GRIP - 4);
      return b.far + b.near + armK(b.sh, [el[0] + 2, el[1]], h, true) + b.head + b.body + bell(c, a + 180) + armK(b.sh, el, h);
    } },
    // Dead bug: kettlebell drží nad hrudníkem, nohy se střídají.
    bug: { d: 5.2, raw: true, k(u) {
      const w = (x) => x > 0 && x < 1 ? (1 - Math.cos(2 * Math.PI * x)) / 2 : 0, one = (e, far) => {
        const hip = [142, 172], kn = pol(hip, mix(88, 14, e), TH), an = pol(kn, mix(0, 10, e), SH); return legK(hip, kn, an, far, [3, -12]);
      };
      const b = lie([one(w(u * 2), true), one(w(u * 2 - 1))]), h = [90, 115];
      return b.far + b.head + b.body + b.near + arm(b.sh, h, 1, true) + bell([h[0], h[1] - 9]) + arm(b.sh, h, 1);
    } },
    // Swing: pohyb vychází z boků, paže jsou jen natažené.
    swing: { d: 2, k(k) {
      const hip = mixP([108, 118], STAND, k), b = side(hip, mix(28, 91, k), { look: mix(30, 0, k) }), a = mix(-126, -1, k), h = pol(b.sh, a, UA + FA - 1), c = pol(h, a, GRIP);
      return b.far + bell(c, a + 180) + arm(b.sh, h, 1, true) + b.near + b.head + b.body + arm(b.sh, h, 1);
    } },
    // Tlak nad hlavu.
    press2: { d: 3, vb: '20 -34 260 232', k(k) {
      const b = side(STAND, 90), h = mixP([b.sh[0] + 22, b.sh[1] + 14], [b.sh[0] + 7, b.sh[1] - 56], k);
      h[0] += Math.sin(Math.PI * k) * 10;
      return b.far + b.near + arm(b.sh, h, 1, true) + b.head + b.body + bell([h[0], h[1] - 8], 270) + arm(b.sh, h, 1);
    } },
    // Ruský twist: trup se otáčí ze strany na stranu.
    twist: { d: 3.4, k(k) {
      const x = mix(-1, 1, k), sw = x * 7, L = [133 + sw, 110 + x * 4], R = [167 + sw, 110 - x * 4], c = [150 + x * 50, 158 - (1 - x * x) * 24];
      const legs = ln([[140, 166], [122, 144]], C.short, 18) + ln([[160, 166], [178, 144]], C.short, 18) + ln([[122, 144], [130, 180]], C.skin, 12) + ln([[178, 144], [170, 180]], C.skin, 12) + ln([[130, 182], [125, 185]], C.shoe, 11) + ln([[170, 182], [175, 185]], C.shoe, 11);
      return `<path d="M${P(L)}L${P(R)}L160 160L140 160Z" fill="${C.shirt}" stroke="${C.shirt}" stroke-width="14" stroke-linejoin="round"/>` + ln([[142, 168], [158, 168]], C.short, 18) + headF([150 + sw * 1.3, 80]) + legs + bell(c) + armF(L, [c[0] - 7, c[1] - 18], -12, 9) + armF(R, [c[0] + 7, c[1] - 18], 12, 9);
    } },
    // Dřep s kettlebellem u hrudníku.
    squat: { d: 3.2, k(k) {
      const b = side(mixP(STAND, [108, 146], k), mix(90, 66, k)), h = pol(pol(b.sh, mix(0, -24, k), 22), mix(-90, -114, k), 16);
      return b.far + b.near + arm(b.sh, h, 1, true) + b.head + b.body + bell([h[0] + 2, h[1] - 6]) + arm(b.sh, h, 1);
    } },
    // Mrtvý tah: záda rovná, boky dozadu, kettlebell mezi chodidly.
    dead: { d: 3.2, k(k) {
      const b = side(mixP([104, 121], STAND, k), mix(22, 90, k)), h = [b.sh[0] + mix(4, 14, k), b.sh[1] + 56];
      return b.far + arm(b.sh, h, 1, true) + b.near + bell([h[0], h[1] + GRIP - 3]) + b.head + b.body + arm(b.sh, h, 1);
    } },
    // Vlastní cvik bez animace: postavička jen stojí s kettlebellem a dýchá.
    none: { d: 4, k(k) {
      const b = side([STAND[0], STAND[1]], 90), sh = [b.sh[0], b.sh[1] - k * 1.5], h = [sh[0] + 9, sh[1] + 55];
      return b.far + b.near + arm(sh, h, 1, true) + b.head + b.body + bell([h[0], h[1] + GRIP]) + arm(sh, h, 1);
    } },
  };
  const get = (id) => F[id] || F.none;
  const ease = (x, u) => x.raw ? u : (1 - Math.cos(2 * Math.PI * u)) / 2;
  const draw = (x, u) => `<path d="M60 ${FLOOR}H240" stroke="#8FA3C4" stroke-width="3" stroke-linecap="round"/>` + x.k(ease(x, u));
  const box = (x) => x.vb || '30 8 240 190';
  const STILL = { halo: 0.06, bug: 0.25, swing: 0.5, curl: 0.35, press: 0.5, row: 0.35, squat: 0.5, press2: 0.5, twist: 0.42, dead: 0 };
  // Nehybný náhled do seznamu.
  const still = (id, cls) => `<svg class="${cls}" viewBox="${box(get(id))}" aria-hidden="true">${draw(get(id), STILL[id] ?? 0)}</svg>`;

  let cur = null;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  function stop() { if (cur) cancelAnimationFrame(cur.raf); cur = null; }
  // Spustí animaci v prvku el. Běží vždy nejvýš jedna.
  function play(el, id, label) {
    stop();
    const x = get(id);
    el.innerHTML = `<svg viewBox="${box(x)}" role="img" aria-label="${label}"></svg>`;
    const me = cur = { svg: el.firstChild, x, t: 0, last: 0, run: true, raf: 0, el };
    const step = (now) => {
      if (cur !== me) return;
      if (!me.el.isConnected) return stop();
      me.raf = requestAnimationFrame(step);
      if (me.last && now - me.last < 30) return;
      if (me.last && me.run) me.t += Math.min(0.1, (now - me.last) / 1000);
      me.last = now;
      let u = me.t / x.d % 1;
      if (calm.matches) u = Math.floor(me.t / 1.5) % (x.raw ? 4 : 2) / (x.raw ? 4 : 2); // bez plynulého pohybu, jen střídání poloh
      if (u !== me.u) { me.u = u; me.svg.innerHTML = draw(x, u); }
    };
    me.svg.innerHTML = draw(x, 0); me.raf = requestAnimationFrame(step);
  }
  const run = (on) => { if (cur) cur.run = on; };
  return { still, play, stop, run, has: (id) => id in F && id !== 'none', _draw: (id, u) => `<svg viewBox="${box(get(id))}" width="230">${draw(get(id), u)}</svg>` };
})();
