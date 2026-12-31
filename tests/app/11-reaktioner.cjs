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
      if(L < .85 || L > (navn === 'Cl2' ? 2.35 : 2)) ud.push(navn + ': bindingen ' + m.at[b[0]].el + b[0] + '–' + m.at[b[1]].el + b[1] + ' er ' + L.toFixed(2) + ' Å');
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
  const arter = new Set(RX.concat(RP_EKS).flatMap(rxArter)); arter.forEach(f => rxModel(f) ? proev(f, rxModel(f), rxParse(f)) : ud.push('mangler ' + f));
  SB_MOL.forEach(m => [m].concat(m.alt ? [Object.assign({}, m, m.alt)] : []).forEach((x, k) => {
    const f = rxMaal(sbMolBillede(m, 0, false, !!k)); f.at.forEach((a, i) => { a.rolle = (m.rolle || {})[i]; });
    proev(k ? m.f + ' oktet' : m.f, f, rxParse(m.f), !!k);
    f.at.forEach((a, i) => { if(a.el !== m.el[i]) ud.push(m.f + ': atom ' + i + ' er ' + a.el + ', ikke ' + m.el[i]); });
    /* surt hydrogen sidder på O eller Cl, og det hydrogen, der bliver siddende, på C */
    f.at.forEach((a, i) => { if(a.el !== 'H') return; const b = f.b.find(q => q[0] === i || q[1] === i), n = f.at[b[0] === i ? b[1] : b[0]].el;
      if(a.rolle === 'sur' && !'O Cl'.includes(n) || a.rolle === 'ikke' && n !== 'C') ud.push(m.f + ': H' + i + ' (' + a.rolle + ') sidder på ' + n); });
    /* når H⁺ har skiftet plads: ingen binding er strakt, og ladningerne giver tilsammen 0. Til NaOH og Ca(OH)₂ kommer der et H₃O⁺ udefra, og dér giver de +1 */
    const z = rxMaal(sbMolBillede(m, 5.6, true, !!k)); z.b.filter(q => q[3] === undefined || q[3] > .5).forEach(q => { const L = Math.hypot(...z.at[q[0]].p.map((t, j) => t - z.at[q[1]].p[j])); if(L < .85 || L > 2) ud.push(m.f + ' til sidst: en binding er ' + L.toFixed(2) + ' Å'); });
    if(z.at.reduce((s, a) => s + (a.qa === undefined || a.qa > .5 ? tal(a.q) : 0), 0) !== (/OH$|OH\)2$/.test(m.f) && m.art === 'base' ? 1 : 0)) ud.push(m.f + ' til sidst: ladningerne går ikke op');
  }));
  return {antal:arter.size, ud};
};
/* de rigtige vinkler, set i rummet */
const VINKLER = () => {
  const v = (f, a, c, b) => { const m = rxModel(f).at, u = m[a].p.map((t, k) => t - m[c].p[k]), w = m[b].p.map((t, k) => t - m[c].p[k]);
    return Math.acos(u.reduce((s, t, k) => s + t*w[k], 0) / Math.hypot(...u) / Math.hypot(...w)) * 180/Math.PI; };
  return [v('H2O', 1, 0, 2), v('CO2', 1, 0, 2), v('CH4', 1, 0, 2), v('NH3', 1, 0, 2), v('SO3', 1, 0, 2), v('SO2', 1, 0, 2), v('CaCO3', 2, 1, 3), v('Na2SO4', 3, 2, 4), v('Na2SO4', 5, 2, 6), v('H2SO4', 1, 0, 3)].map(Math.round);
};
/* princippet: hvert atom flytter ét sted hen, ladningerne går op hele vejen, og intet dækker for noget andet */
const PRINCIP = nr => {
  rpVaelg(nr); const E = RP_EKS[nr], b = rp.b, s = b.s, arter = rxArter(E), nv = E.v.length, ud = [], tal = q => (q.includes('+') ? 1 : -1) * (parseInt(q) || 1);
  if(RX.some(r => rxArter(r).join() === arter.join())) ud.push('eksemplet er en af opgaverne');
  const skal = side => arter.flatMap((f, i) => (i < nv) !== side ? [] : b.stof[i].kopi.flatMap(([x, y]) => { const m = rxModel(f), [x0, y0, x1, y1] = m.maal;
    return m.at.map(a => a.el + ' ' + [x/s + a.p[0] - (x0 + x1)/2, -y/s + a.p[1] - (y0 + y1)/2, a.p[2]].map(t => (Math.round(t*100)/100 + 0).toFixed(2)).join(' ')); })).sort();
  const er = t => rpScene(b, t).m.at.map(a => a.el + ' ' + a.p.map(t => (Math.round(t*100)/100 + 0).toFixed(2)).join(' ')).sort();
  const taet = (p, q) => p.length === q.length && p.every((x, i) => { const [e, ...a] = x.split(' '), [f, ...c] = q[i].split(' '); return e === f && a.every((t, k) => Math.abs(t - c[k]) < .025); });
  if(!taet(er(0), skal(true))) ud.push('starter ikke som reaktanterne');
  if(!taet(er(12), skal(false))) ud.push('ender ikke som produkterne');
  const pinde = t => rpScene(b, t).m.b.filter(q => q[3] > .99).length, antal = side => arter.reduce((n, f, i) => (i < nv) === side ? n + E.n[i]*rxModel(f).b.length : n, 0);
  if(pinde(0) !== antal(true) || pinde(12) !== antal(false)) ud.push('bindinger ' + pinde(0) + ' → ' + pinde(12));
  const fri = rpScene(b, 4.2).m.b.filter(q => q[3] > .01).length; if(fri !== b.bind.filter(q => q.art === 'fast').length) ud.push('der sidder ' + fri + ' pinde, mens delene er skilt');
  const io = t => rpScene(b, t).m.ioner.map(n => (n.f || rpScene(b, t).m.at[n.i[0]].el) + n.q).sort().join(), iM = side => arter.flatMap((f, i) => (i < nv) === side ? Array(E.n[i]).fill(rxModel(f).ioner.map(n => (n.f || rxModel(f).at[n.i[0]].el) + n.q)).flat() : []).sort().join();
  if(io(0) !== iM(true) || io(12) !== iM(false)) ud.push('ioner ' + io(0) + ' → ' + io(12));
  let overlap = 0, stiv = 0, ude = 0; const af = b.dele.flatMap((d, j) => Array(d.n).fill(j)), L = (p, q) => Math.hypot(...p.map((t, k) => t - q[k])), at0 = rpScene(b, 0).m.at;
  for(let t = 0; t <= 12; t += .1){
    const sc = rpScene(b, t).m, at = sc.at;
    if(sc.ioner.reduce((n, x) => n + (t > 3.9 && t < 7.9 || x.a > .99 ? tal(x.q) : 0), 0) && (t < 2.2 || t > 3.9 && t < 7.9 || t > 9.2)) ud.push('ladningerne går ikke op ved ' + t.toFixed(1));
    at.forEach((a, i) => { const x = a.p[0]*s, y = -a.p[1]*s, r = a.r*s; ude = Math.max(ude, r - x, r - y, x + r - b.W, y + r - b.H);
      at.forEach((c, j) => { if(j <= i) return; if(af[i] === af[j]) stiv = Math.max(stiv, Math.abs(L(a.p, c.p) - L(at0[i].p, at0[j].p)));
        else if(t > 4.4 && t < 8) overlap = Math.max(overlap, a.r + c.r - Math.hypot(a.p[0] - c.p[0], a.p[1] - c.p[1])); }); });
  }
  if(stiv > .06) ud.push('en del ændrer form: ' + stiv.toFixed(2)); if(ude > 0) ud.push('et atom er uden for billedet');
  if(!b.smal && overlap > .2) ud.push('delene går ind over hinanden: ' + overlap.toFixed(2) + ' Å');
  /* det, der bliver skrevet: tallet må først komme, når eleven har haft chancen for at svare */
  const skrift = rxSkrift, gult = t => { const l = []; rp.t = t; rxSkrift = (c, st, x, y, px, f, li) => { if(c && f === '#f1c75e') l.push(st[0][0]); return skrift(c, st, x, y, px, f, li); }; rpTegn(); rxSkrift = skrift; return l.join(); };
  if(gult(0) + gult(9.4) + gult(12) !== '??2') ud.push('tallet: ' + gult(0) + gult(9.4) + gult(12));
  const reg = t => { rp.t = t; return [true, false].map(v => rpTal(b, rpScene(b, t), v).map(q => q.join('')).join(' ')).join(' | '); };
  const G = reg(12).split(' | '); if(G[0] !== G[1] || /[A-Z][a-z]?[1-9]/.test(reg(0).split(' | ')[1])) ud.push('regnskabet: ' + reg(0) + ' … ' + reg(12));
  rpVaelg(nr); return ud;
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
    t.lig(m.ud, [], 'modellerne'); t.lig(m.antal, 30, 'antal stoffer i skemaerne og de to eksempler');
    t.lig(await page.evaluate(VINKLER), [104, 180, 109, 107, 120, 119, 120, 109, 109, 110], 'vinklerne i H₂O, CO₂, CH₄, NH₃, SO₃, SO₂, CO₃²⁻, SO₄²⁻ og H₂SO₄');
    t.lig(await page.evaluate(() => { const r = f => rxModel(f).at; return [r('MgO')[0].r < r('Mg')[0].r, r('Fe2O3')[1].r < r('Fe')[0].r, r('Al2O3')[1].r < r('Al')[0].r, r('MgO')[1].r > r('O2')[0].r]; }), [true, true, true, true], 'metalionen er mindre end sit atom, og O²⁻ er større');
    /* skyen er blå om en minus-ion og rød om en plus-ion */
    t.lig(await page.evaluate(() => { const m = rxModel('CaCO3'), s = 46, b = rxBillede('CaCO3', s), q = b.cv.width/b.b, g = b.cv.getContext('2d');
      const px = (x, y) => [...g.getImageData(Math.round((x - m.maal[0])*s*q), Math.round((m.maal[3] - y)*s*q), 1, 1).data];
      const o = m.at[2], ca = m.at[0], over = px(0, o.p[1] + o.r + .085), under = px(0, ca.p[1] - ca.r - .085); return [over[2] > over[0] + 40, under[0] > under[2] + 40]; }), [true, true], 'skyernes farver');

    /* eleven løser et skema med tastaturet: knapperne bliver stående, og partiklerne følger tallene */
    await A.vis(page, ['rx', 'opg']);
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
    await page.click('#sbMolListe button:nth-child(7)');
    t.lig(await page.evaluate(() => document.activeElement.textContent), 'H2SO4', 'syre eller base: knappen beholder fokus');
    await page.click('#sbMolKort [data-v="syre"]'); await page.focus('#sbMolSkift button:nth-child(2)'); await page.keyboard.press('Enter'); await page.waitForTimeout(60);
    t.lig(await page.evaluate(() => [document.activeElement.textContent, SBA.alt]), ['Oktet-strukturen', true], 'syre eller base: skift tegning');
    await ctx.close();
  }

  /* princippet med tastaturet: animationen stopper og spørger, før tallet bliver vist */
  {
    const {page, ctx} = await aabn(1366, 768);
    const st = () => page.evaluate(() => ({knap:document.activeElement.textContent, t:+rp.t.toFixed(2), spiller:rp.spiller, on:[...document.querySelectorAll('#rp_trin button')].findIndex(b => b.classList.contains('on')) + 1, tekst:document.querySelector('#rp_trin button:last-child .rp-txt').textContent}));
    const spol = async t => { await page.evaluate(t => { rp.t = t; }, t); await page.waitForFunction(() => !rp.spiller); };
    await A.vis(page, ['rx', null]);
    t.lig(await page.evaluate(() => [document.getElementById('ufp-rx-princip').offsetHeight > 0, document.getElementById('ufp-rx-opg').offsetHeight]), [true, 0], 'princippet kommer før opgaverne');
    for(const nr of [0, 1]){
      await page.click(`#rp_eks button:nth-child(${nr + 1})`); await page.focus('#rp_afspil'); await page.keyboard.press('Enter');
      t.lig(await st().then(x => [x.knap, x.spiller, /blev der\?/.test(x.tekst)]), ['⏸ Pause', true, true], 'eksempel ' + (nr + 1) + ' spiller');
      await spol(9.2);
      t.lig(await st().then(x => [x.knap, x.t, x.on, /blev der\?/.test(x.tekst)]), ['▶ Vis tallet', 9.4, 4, true], 'eksempel ' + (nr + 1) + ' stopper og spørger');
      await page.keyboard.press('Enter'); await spol(11.9);
      t.lig(await st().then(x => [x.knap, x.t, /to/.test(x.tekst) && !/\?/.test(x.tekst)]), ['↺ Se igen', 12, true], 'eksempel ' + (nr + 1) + ' viser svaret');
    }
    /* knapperne kan læses, når musen er over dem — både den gule og de almindelige */
    for(const [sted, knap] of [[['rx', 'princip'], '#rp_afspil'], [['salt', 'ion'], '#ib_btnAll'], [['salt', 'ion'], '#ib_btnPlay']]){
      await A.vis(page, sted); await page.hover(knap); await page.waitForTimeout(250);
      const k = await page.evaluate(q => { const s = getComputedStyle(document.querySelector(q)), l = c => { const v = c.match(/[\d.]+/g).slice(0, 3).map(x => { x /= 255; return x <= .04045 ? x/12.92 : Math.pow((x + .055)/1.055, 2.4); }); return .2126*v[0] + .7152*v[1] + .0722*v[2]; };
        const a = l(s.color), b = l(s.backgroundColor); return (Math.max(a, b) + .05)/(Math.min(a, b) + .05); }, knap);
      t.sand(k >= 4.5, knap + ' under musen har kun kontrasten ' + k.toFixed(1));
    }
    await A.vis(page, ['rx', 'princip']);
    await page.click('#rp_trin button:nth-child(3)');
    t.lig(await st().then(x => [x.t, x.on, x.spiller]), [6.4, 3, false], 'trin 3 går midt ind i flytningen');
    await page.evaluate(() => { const e = document.getElementById('rp_tid'); e.value = 250; e.dispatchEvent(new Event('input')); });
    t.lig(await st().then(x => [x.t, x.on]), [3, 2], 'skyderen spoler');
    /* animationen holder pause, når afsnittet er skjult, og fortsætter bagefter */
    await page.click('#rp_afspil'); await page.click('#ufk-rx-opg'); await page.waitForFunction(() => !rp.koerer);
    t.sand(await page.isVisible('#rxEq .rxm'), 'opgaven er tegnet, når man går videre');
    await page.click('#ufk-rx-princip'); t.sand(await page.evaluate(() => rp.koerer && rp.spiller), 'animationen fortsætter');
    await page.evaluate(() => { showTab('elev'); LR.gaaTil('rx-afstem'); });
    t.sand(await page.isVisible('#rxTasks'), 'læringslagets link til afstemning fører til opgaverne');
    await ctx.close();
  }
  await Promise.all([[1280, 720], [1366, 768], [1920, 950], [820, 1100], [390, 844]].map(async ([w, h]) => {
    const {page, ctx} = await aabn(w, h); await A.vis(page, ['rx', 'princip']);
    for(const nr of [0, 1]) t.lig(await page.evaluate(PRINCIP, nr), [], w + '×' + h + ' princip-eksempel ' + (nr + 1));
    const m = await page.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(); return {trin:r('.rp-trin').bottom, bred:document.documentElement.scrollWidth - innerWidth, H:r('#rp_cv').height, b:rp.b.H}; });
    t.sand(m.bred <= 0 && Math.abs(m.H - m.b) < 1, w + ' px: princippet passer i bredden');
    if(w >= 1366) t.sand(m.trin <= h, w + '×' + h + ': animation og trin fylder ' + Math.round(m.trin) + ' px');
    await ctx.close();
  }));

  /* alle 14 skemaer med facit: alt kan være der, og på en computer ses modeller og regnskab på én gang */
  await Promise.all([[1280, 720], [1366, 768], [1920, 950], [820, 1100], [390, 844]].map(async ([w, h]) => {
    const {page, ctx} = await aabn(w, h); await A.vis(page, ['rx', 'opg']);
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
