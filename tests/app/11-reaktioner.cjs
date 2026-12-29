/* Reaktions-skemaerne og "Syre eller base?": er modellerne rigtige, kan alle atomer tælles, og sidder ladningerne rigtigt? */
const A = require('./app.cjs');

/* alle modeller: rigtige atomer, rigtige bindinger, ladninger der går op, og intet atom skjult bag et andet */
const MODELLER = () => {
  const ud = [], VALENS = {H:1, C:4, N:3, O:2, S:6, Cl:1}, tal = q => q ? (q.includes('+') ? 1 : -1) * (parseInt(q) || 1) : 0;
  const proev = (navn, m, el, oktet) => {
    const n = {}; m.at.forEach(a => { n[a.el] = (n[a.el] || 0) + 1; });
    if(JSON.stringify(Object.entries(n).sort()) !== JSON.stringify(Object.entries(el).sort())) ud.push(navn + ': atomer ' + JSON.stringify(n));
    const io = m.ioner || [], iIon = new Map(); io.forEach((x, k) => x.i.forEach(i => iIon.set(i, k)));
    if(m.at.reduce((s, a) => s + tal(a.q), 0)) ud.push(navn + ': ladningerne går ikke op');
    io.forEach(x => { if(x.i.reduce((s, i) => s + tal(m.at[i].q), 0) !== tal(x.q)) ud.push(navn + ': ' + (x.f || m.at[x.i[0]].el) + ' har forkert ladning');
      if((x.i.length > 1) !== !!x.f) ud.push(navn + ': sammensat ion uden formel'); });
    const brugt = m.at.map(() => 0);
    m.b.forEach(b => {
      brugt[b[0]] += b[2]; brugt[b[1]] += b[2];
      if(iIon.get(b[0]) !== iIon.get(b[1])) ud.push(navn + ': pind mellem to ioner');
      const L = Math.hypot(...m.at[b[0]].p.map((t, k) => t - m.at[b[1]].p[k]));
      if(L < .85 || L > 2) ud.push(navn + ': bindingen ' + m.at[b[0]].el + b[0] + '–' + m.at[b[1]].el + b[1] + ' er ' + L.toFixed(2) + ' Å');
    });
    m.at.forEach((a, i) => { if(!m.b.length || !VALENS[a.el] || oktet) return;
      const skal = VALENS[a.el] - (a.q === '−' ? 1 : 0);
      if(brugt[i] !== skal && !(navn === 'CO') && !(navn === 'SO2' && a.el === 'S')) ud.push(navn + ': ' + a.el + i + ' har ' + brugt[i] + ' bindinger, ikke ' + skal); });
    /* plus og minus skal mødes: hver plus-ion rører et atom, der bærer minus */
    io.filter(x => x.q.includes('+')).forEach(x => { const p = m.at[x.i[0]];
      if(!m.at.some(a => a.q.includes('−') && Math.hypot(a.p[0] - p.p[0], a.p[1] - p.p[1], a.p[2] - p.p[2]) < a.r + p.r + .55)) ud.push(navn + ': ' + p.el + p.q + ' står ikke op ad et minus'); });
    m.at.forEach((a, i) => m.at.forEach((c, j) => { if(i === j || c.p[2] < a.p[2] - 1e-6 || (Math.abs(c.p[2] - a.p[2]) < 1e-6 && j < i)) return;
      if(Math.hypot(a.p[0] - c.p[0], a.p[1] - c.p[1]) < c.r + .5*a.r) ud.push(navn + ': ' + a.el + i + ' er skjult bag ' + c.el + j); }));
  };
  const arter = new Set(RX.flatMap(rxArter)); arter.forEach(f => rxModel(f) ? proev(f, rxModel(f), rxParse(f)) : ud.push('mangler ' + f));
  const tegn = rxTegn;
  SB_MOL.forEach(m => [m].concat(m.alt ? [Object.assign({}, m, m.alt)] : []).forEach((x, k) => {
    let f = null; rxTegn = y => { f = y; return {cv:document.createElement('canvas'), b:1, h:1}; }; sbTegnMol(x, !!k); rxTegn = tegn;
    proev(k ? m.f + ' oktet' : m.f, f, rxParse(m.f), !!k);
    f.at.forEach((a, i) => { if(a.el !== m.el[i]) ud.push(m.f + ': atom ' + i + ' er ' + a.el + ', ikke ' + m.el[i]); });
    /* sur brint sidder på O eller Cl, og den brint, der bliver siddende, på C */
    f.at.forEach((a, i) => { if(a.el !== 'H') return; const b = f.b.find(q => q[0] === i || q[1] === i), n = f.at[b[0] === i ? b[1] : b[0]].el;
      if(a.rolle === 'sur' && !'O Cl'.includes(n) || a.rolle === 'ikke' && n !== 'C') ud.push(m.f + ': H' + i + ' (' + a.rolle + ') sidder på ' + n); });
  }));
  return {antal:arter.size, ud};
};
/* de rigtige vinkler, set i rummet */
const VINKLER = () => {
  const v = (f, a, c, b) => { const m = rxModel(f).at, u = m[a].p.map((t, k) => t - m[c].p[k]), w = m[b].p.map((t, k) => t - m[c].p[k]);
    return Math.acos(u.reduce((s, t, k) => s + t*w[k], 0) / Math.hypot(...u) / Math.hypot(...w)) * 180/Math.PI; };
  return [v('H2O', 1, 0, 2), v('CO2', 1, 0, 2), v('CH4', 1, 0, 2), v('NH3', 1, 0, 2), v('SO3', 1, 0, 2), v('SO2', 1, 0, 2), v('CaCO3', 2, 1, 3), v('Na2SO4', 3, 2, 4), v('Na2SO4', 5, 2, 6), v('H2SO4', 1, 0, 3)].map(Math.round);
};
/* er siden rigtig lige nu? */
const TJEK = facit => {
  const r = rxOpg(), k = rxKoef[r.id], el = document.getElementById('rxEq'), ud = [], R = e => e.getBoundingClientRect();
  if(facit) k.forEach((n, i) => { if(n !== r.facit[i]) ud.push('facit ' + k); });
  const vis = !/for mange/.test(document.getElementById('rxModelNote').textContent);
  el.querySelectorAll('.rx-sp').forEach((e, i) => {
    if(+e.querySelector('.rx-coef').textContent !== k[i]) ud.push('tallet ' + i);
    if(e.querySelectorAll('.rxm').length !== (vis ? k[i] : 0)) ud.push(e.querySelectorAll('.rxm').length + ' partikler, ikke ' + k[i]);
  });
  const a = R(el); el.querySelectorAll('.rx-sp,.rx-op,.rxm').forEach(e => { const q = R(e); if(q.left < a.left - 1 || q.right > a.right + 1 || q.bottom > a.bottom + 1) ud.push('stikker ud: ' + (e.getAttribute('aria-label') || e.className)); });
  return {ud, vis, raekker:new Set([...el.querySelectorAll('.rx-sp')].map(e => Math.round(R(e).top))).size, hoej:Math.round(R(document.getElementById('rxCount')).bottom - a.top), dom:document.querySelector('#rxVerdict .tag').textContent};
};

(async () => {
  const t = A.test('11 reaktioner');
  const b = await A.browser(), fejl = [];
  const aabn = async (w, h) => { const x = await A.aaben(b, w, h); fejl.push(x.fejl); return x; };

  {
    const {page, ctx} = await aabn(1366, 768);
    const m = await page.evaluate(MODELLER);
    t.lig(m.ud, [], 'modellerne'); t.lig(m.antal, 26, 'antal stoffer i skemaerne');
    t.lig(await page.evaluate(VINKLER), [104, 180, 109, 107, 120, 119, 120, 109, 109, 110], 'vinklerne i H₂O, CO₂, CH₄, NH₃, SO₃, SO₂, CO₃²⁻, SO₄²⁻ og H₂SO₄');
    t.lig(await page.evaluate(() => { const r = f => rxModel(f).at; return [r('MgO')[0].r < r('Mg')[0].r, r('Fe2O3')[1].r < r('Fe')[0].r, r('Al2O3')[1].r < r('Al')[0].r, r('MgO')[1].r > r('O2')[0].r]; }), [true, true, true, true], 'metalionen er mindre end sit atom, og O²⁻ er større');
    /* skyen er blå om en minus-ion og rød om en plus-ion */
    t.lig(await page.evaluate(() => { const m = rxModel('CaCO3'), s = 46, b = rxBillede('CaCO3', s), q = b.cv.width/b.b, g = b.cv.getContext('2d');
      const px = (x, y) => [...g.getImageData(Math.round((x - m.maal[0])*s*q), Math.round((m.maal[3] - y)*s*q), 1, 1).data];
      const o = m.at[2], ca = m.at[0], over = px(0, o.p[1] + o.r + .085), under = px(0, ca.p[1] - ca.r - .085); return [over[2] > over[0] + 40, under[0] > under[2] + 40]; }), [true, true], 'skyernes farver');

    /* eleven løser et skema med tastaturet: knapperne bliver stående, og partiklerne følger tallene */
    await A.vis(page, ['rx', null]);
    await page.click('#rxTasks button:nth-child(11)');
    t.lig(await page.evaluate(() => document.activeElement.textContent), '11. Neutralisation med svovlsyre', 'opgaveknappen beholder fokus');
    const op = '#rxEq .rx-sp:nth-of-type(2) .rx-step button';
    await page.focus(op); await page.keyboard.press('Enter');
    t.lig(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), 'flere NaOH', 'pilen beholder fokus');
    t.lig((await page.evaluate(TJEK, false)).dom, 'ikke afstemt', 'NaOH = 2');
    /* regnskabet viser, hvad der mangler: 4 H mod 2 H */
    t.lig(await page.evaluate(() => [...document.querySelectorAll('#rxCount canvas')].map(c => c.dataset.k)), ['H|4|0|v', 'H|2|2|h', 'S|1|0|v', 'S|1|0|h', 'O|6|0|v', 'O|5|1|h', 'Na|2|0|v', 'Na|2|0|h'], 'regnskabets kugler');
    await page.click('#rxEq .rx-sp:last-child .rx-coef');
    t.lig(await page.evaluate(TJEK, true).then(x => [x.ud, x.dom]), [[], 'afstemt'], 'H₂O = 2');
    t.lig(await page.evaluate(() => [rxLoest.has('r11'), document.querySelector('#rxTasks .on').textContent[0]]), [true, '✓'], 'skemaet er løst');
    await page.click('text=Nulstil koefficienter');
    t.lig(await page.evaluate(() => document.querySelectorAll('#rxEq .rxm').length), 4, 'nulstillet');
    /* ombygning, når vinduet får ny bredde */
    await page.setViewportSize({width:1250, height:768}); await page.waitForTimeout(80);
    t.lig(await page.evaluate(TJEK, false).then(async x => [x.ud, await page.evaluate(() => rxBygget.bred === document.getElementById('rxEq').clientWidth)]), [[], true], 'skemaet tilpasses en ny bredde');

    await A.vis(page, ['sb', 'stof']);
    await page.click('#sbMolListe button:has-text("Svovlsyre")');
    t.lig(await page.evaluate(() => document.activeElement.textContent), 'Svovlsyre', 'syre eller base: knappen beholder fokus');
    await page.click('text=Oktet-strukturen');
    t.lig(await page.evaluate(() => [document.activeElement.textContent, document.querySelectorAll('#sbMolKort .sbm').length]), ['Oktet-strukturen', 1], 'syre eller base: skift tegning');
    await ctx.close();
  }

  /* alle 14 skemaer med facit: alt kan være der, og på en computer ses modeller og regnskab på én gang */
  await Promise.all([[1280, 720], [1366, 768], [1920, 950], [820, 1100], [390, 844]].map(async ([w, h]) => {
    const {page, ctx} = await aabn(w, h); await A.vis(page, ['rx', null]);
    for(let i = 1; i <= 14; i++){
      const start = await page.evaluate(i => { rxVaelg('r' + i); return null; }, i).then(() => page.evaluate(TJEK, false));
      const x = await page.evaluate(() => { rxFacit(); return null; }).then(() => page.evaluate(TJEK, true)), hvor = w + '×' + h + ' skema ' + i + ': ';
      t.lig([start.ud, x.ud, x.dom], [[], [], 'afstemt'], hvor + 'partikler og plads');
      if(w >= 1280){
        t.sand(x.vis, hvor + 'alle partikler er tegnet');
        t.lig([start.raekker, x.raekker], [1, 1], hvor + 'skemaet står på én linje');
        if(i !== 5) t.sand(x.hoej <= h - 40, hvor + 'modeller og regnskab fylder ' + x.hoej + ' px');
      }
    }
    t.sand(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), w + ' px: siden er ikke for bred');
    await ctx.close();
  }));

  A.ingenFejl(t, fejl.flat());
  await b.close();
  t.slut();
})();
