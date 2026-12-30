/* Test 25: Fasediagrammer. Tilstande, tryk og densiteter er skrevet af fra CoolProp 8 og IAPWS, ikke fra appen. */
const A = require('./app.cjs');
const SKAERME = [[1366, 680], [1536, 730], [1920, 950], [1280, 640]], ATM = 1.01325;
/* [stof, °C, bar, tilstand] */
const PUNKTER = [['H2O', -40, ATM, 'fast'], ['H2O', 20, ATM, 'vaeske'], ['H2O', 150, ATM, 'gas'], ['H2O', 450, 400, 'superkrit'], ['H2O', 100, ATM, 'damp'], ['H2O', 0, ATM, 'smelt'], ['H2O', 0.01, 0.00611657, 'tripel'], ['H2O', -20, 0.001032, 'sub'], ['H2O', 373.946, 220.64, 'kritisk'], ['H2O', 200, 0.001, 'gas'],
  ['CO2', -100, ATM, 'fast'], ['CO2', -50, 100, 'vaeske'], ['CO2', 20, ATM, 'gas'], ['CO2', 50, 100, 'superkrit'], ['CO2', 20, 57.29, 'damp'], ['CO2', -54.503, 102.2, 'smelt'], ['CO2', -56.558, 5.1795, 'tripel'], ['CO2', -78.46, ATM, 'sub'], ['CO2', 30.978, 73.773, 'kritisk']];
/* hvilke af [fast, væske, gas] der skal være molekyler af */
const FASER = {fast:[1, 0, 0], vaeske:[0, 1, 0], gas:[0, 0, 1], superkrit:[0, 0, 1], kritisk:[0, 0, 1], damp:[0, 1, 1], smelt:[1, 1, 0], sub:[1, 0, 1], tripel:[1, 1, 1]};
/* densitet i kg/m³ fra CoolProp */
const RHO = [['H2O', 450, 400, 270.9, 'superkrit'], ['H2O', 120, 400, 961.9, 'vaeske'], ['H2O', 120, 0.2, 0.110, 'gas'], ['H2O', 450, 0.2, 0.060, 'gas'], ['CO2', 50, 100, 384.3, 'superkrit'], ['CO2', 0, 100, 974.1, 'vaeske'], ['CO2', 0, 20, 45.61, 'gas'], ['CO2', 50, 20, 35.60, 'gas'], ['CO2', 38, 90, 575.9, 'superkrit'], ['CO2', 95, 90, 169.5, 'superkrit']], RHO_TRIPEL = {H2O:999.79, CO2:1178.46};

(async () => {
  const t = A.test('25 fasediagrammer'), b = await A.browser();

  /* ---------- molekylerne i cylinderen ---------- */
  const kar = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 680); await A.vis(page, ['fase', 'diagram']);
    const R = await page.evaluate(P => P.map(([s, T, p]) => { faseVaelg(s); FASE_KAR[s].mol = []; faseSaet(s, T, p, {raa:true}); const k = FASE_KAR[s], skrevet = [], g = CanvasRenderingContext2D.prototype, f = g.fillText; cancelAnimationFrame(k.raf); k.raf = 0;
      for(let i = 0; i < 240; i++) faseKarSkridt(k, s, 1/60);
      g.fillText = function(x){ skrevet.push(x); return f.apply(this, arguments); }; faseKarTegn(document.getElementById('faseKar-' + s), k, s); g.fillText = f;
      let taet = 99; k.mol.forEach((a, i) => k.mol.slice(i + 1).forEach(c => { taet = Math.min(taet, Math.hypot(a.x - c.x, a.y - c.y)); }));
      const midt = r => { const l = k.mol.filter(o => o.rolle === r); return l.reduce((u, o) => u + o.y, 0)/l.length; };
      return {hv:k.hv, n:['fast', 'vaeske', 'gas'].map(r => k.mol.filter(o => o.rolle === r).length), ude:k.mol.filter(o => o.x < k.m.x0 || o.x > k.m.x1 || o.y < k.top || o.y > k.m.y1).length, hoej:(k.m.y1 - k.top)/k.m.s, taet:taet/k.m.s, midt:['fast', 'vaeske', 'gas'].map(midt), is:(l => l.length ? [(Math.min(...l) - k.flade)/k.m.s, (k.m.y1 - Math.max(...l))/k.m.s] : 0)(k.mol.filter(o => o.plads).map(o => o.plads[1])), skrevet, tag:document.getElementById('faseKarTag-' + s).textContent, max:k.m.y1 - 40 > k.m.y1 - k.top}; }), PUNKTER);
    const hoej = {};
    PUNKTER.forEach(([s, T, p, hv], i) => { const r = R[i], navn = s + ' ved ' + T + ' °C og ' + p + ' bar: ';
      t.lig(r.hv, hv, navn + 'tilstanden'); t.lig([r.n.reduce((a, c) => a + c), r.n.map(x => +!!x)], [54, FASER[hv]], navn + 'de 54 molekyler er fordelt på de rigtige faser (' + r.n + ')');
      t.sand(r.ude === 0 && r.taet > 4.5 && r.max, navn + 'alle er i cylinderen, og ingen ligger oven i hinanden (' + r.ude + ', ' + r.taet.toFixed(1) + ')');
      const Tt = T.toFixed(Math.abs(T) < 1 && T ? 2 : Number.isInteger(T) ? 0 : 1).replace('-', '−').replace('.', ',') + ' °C', pt = p === ATM ? '1 atm' : (+p.toPrecision(3)).toLocaleString('da-DK', {maximumFractionDigits:6}) + ' bar';
      t.sand(r.skrevet.includes(Tt) && r.skrevet.includes(pt), navn + 'trykket og temperaturen står på cylinderen (' + r.skrevet + ' — ventede ' + pt + ', ' + Tt + ')');
      if(!hoej[s + hv]) hoej[s + hv] = r.hoej;
      if(hv === 'damp' || hv === 'tripel') t.sand(r.midt[2] < r.midt[1], navn + 'gassen er over væsken'); if(hv === 'smelt' || hv === 'tripel') t.sand(s === 'H2O' ? r.is[0] < 10 && r.is[1] > 12 : r.is[0] > 8 && r.is[1] < 7, navn + (s === 'H2O' ? 'isen flyder i overfladen med vand under' : 'tørisen ligger på bunden') + ' (' + r.is.map(x => x.toFixed(1)) + ')'); });
    t.sand(Math.abs(hoej.H2Ofast/hoej.H2Ovaeske - 999.79/916.7) < .02, 'isen fylder 9 % mere end vandet (' + (hoej.H2Ofast/hoej.H2Ovaeske).toFixed(3) + ')'); t.sand(Math.abs(hoej.CO2fast/hoej.CO2vaeske - 1178.46/1512.4) < .05, 'tørisen fylder ca. 22 % mindre end den flydende CO₂ (' + (hoej.CO2fast/hoej.CO2vaeske).toFixed(3) + ')');
    for(const s of ['H2O', 'CO2']) t.sand(hoej[s + 'gas'] > 1.8*hoej[s + 'superkrit'] && hoej[s + 'superkrit'] > 1.2*hoej[s + 'vaeske'], s + ': gassen fylder mest, den superkritiske mindre og væsken mindst');
    const F = await page.evaluate(L => L.map(([s, T, p,, hv]) => faseFylder(s, T, p, hv)), RHO); RHO.forEach(([s, T, p, rho], i) => { const x = Math.max(1, RHO_TRIPEL[s]/rho); t.sand(Math.abs(F[i]/x - 1) < .2, s + ' ved ' + T + ' °C og ' + p + ' bar fylder ' + x.toFixed(1) + ' gange væsken (appen: ' + F[i].toFixed(1) + ')'); });
    /* uden om det kritiske punkt er der ingen spring; gennem kurven er der et */
    const spring = await page.evaluate(() => { const S = (s, V) => { let g = null, m = 0; for(let i = 1; i < V.length; i++) for(let j = 0; j <= 60; j++){ const T = V[i-1][0] + (V[i][0] - V[i-1][0])*j/60, p = Math.pow(10, Math.log10(V[i-1][1]) + (Math.log10(V[i][1]) - Math.log10(V[i-1][1]))*j/60), k = {mol:[]}, m0 = faseKarMaal(250, 340); faseKarOpstil(k, s, m0, T, p, faseHvor(s, T, p)); const h = m0.y1 - k.stempel; if(g != null) m = Math.max(m, Math.abs(h - g)/m0.maks); g = h; } return m; };
      return [S('H2O', [[120, .2], [450, .2], [450, 400], [120, 400]]), S('H2O', [[120, .2], [120, 400]]), S('CO2', [[0, 20], [50, 20], [50, 100], [0, 100]]), S('CO2', [[0, 20], [0, 100]])]; });
    t.sand(spring[0] < .05 && spring[2] < .05, 'uden om det kritiske punkt går gassen jævnt over i væske (' + spring.map(x => x.toFixed(3)) + ')'); t.sand(spring[1] > .2 && spring[3] > .15, 'tværs over kurven er der et spring');
    /* uret går kun, når cylinderen kan ses */
    await page.evaluate(() => faseSaet(FASE.valg, 20, 1.01325, {atm:true})); await page.waitForTimeout(120); const a = await page.evaluate(() => FASE_KAR[FASE.valg].raf > 0); await A.vis(page, ['fase', 'koel']); await page.waitForTimeout(120); t.lig([a, await page.evaluate(() => FASE_KAR[FASE.valg].raf)], [true, 0], 'molekylerne bevæger sig kun, når de kan ses');
    A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- luppen på smeltekurven ---------- */
  const lup = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 680); await A.vis(page, ['fase', 'diagram']); const S = () => page.evaluate(() => ({lup:FASE.lup, ...FASE.pkt.H2O, ud:document.querySelector('#faseUd-H2O').innerText, hv:faseHvor('H2O', FASE.pkt.H2O.T, FASE.pkt.H2O.p), knap:document.getElementById('faseLupKnap').textContent, y:document.getElementById('faseHjaelp').textContent}));
    /* et sted i diagrammet ud fra aksernes tal, som de er tegnet */
    const sted = (T, p) => page.evaluate(([T, p]) => { const v = document.querySelector('#fasePlot-H2O svg'), r = v.getBoundingClientRect(), tx = [...v.querySelectorAll('text')].filter(e => /^[−\d.,]+$/.test(e.textContent)), n = e => +e.textContent.replace('−', '-').replace('.', '').replace(',', '.'), xs = tx.filter(e => e.getAttribute('text-anchor') === 'middle' && !e.getAttribute('font-weight')), ys = tx.filter(e => e.getAttribute('text-anchor') === 'end');
      const lin = (l, k, w) => { const a = l[0], c = l[l.length - 1]; return +a.getAttribute(k) + (w - n(a))/(n(c) - n(a))*(c.getAttribute(k) - a.getAttribute(k)); }; return [r.left + 1 + lin(xs, 'x', T), r.top + 1 + lin(ys, 'y', p)]; }, [T, p]);
    await A.mus(page, '#faseLupKnap'); await page.waitForTimeout(400); let s = await S(); t.lig([s.lup, s.T, s.p, s.hv], [true, -5, ATM, 'fast'], 'luppen: punktet starter i isen'); t.sand(/hele diagrammet/.test(s.knap) && /12 grader i bredden/.test(s.y), 'luppen: knappen fører tilbage, og teksten forklarer akserne');
    for(const [T, p, hv] of [[-7, 200, 'fast'], [-1.5, 700, 'vaeske'], [-3, 375.72, 'smelt'], [-7, 808.87, 'smelt'], [-0.8, 420, 'vaeske']]){ await page.mouse.click(...await sted(T, p)); s = await S(); t.sand(s.hv === hv && Math.abs(s.T - T) < .12 && Math.abs(s.p - p) < 14, 'luppen: klik ved ' + T + ' °C og ' + p + ' bar giver ' + hv + ' (' + [s.hv, s.T.toFixed(2), s.p.toFixed(0)] + ')'); }
    await page.evaluate(() => faseSaet('H2O', -5, 500, {raa:true})); await page.focus('#faseHaand-H2O'); await page.keyboard.press('ArrowUp'); s = await S(); t.lig([s.p, s.hv], [510, 'fast'], 'luppen: pil op er 10 bar'); for(let i = 0; i < 2; i++) await page.keyboard.press('Shift+ArrowUp'); s = await S(); t.lig([s.p, s.hv], [710, 'vaeske'], 'luppen: over 600 bar er isen ved −5 °C smeltet');
    await A.mus(page, '#faseLupKnap'); s = await S(); t.sand(!s.lup && s.T === -5 && s.p === 710, 'tilbage i det store diagram står punktet, hvor det var');
    /* vejen »Øg trykket« bruger luppen, de andre gør ikke, og CO₂ har ingen */
    for(const id of ['tryk', 'opvarm', 'kritisk', 'tripel']){ await A.mus(page, '#faseVejRk [data-vej="' + id + '"]'); t.lig((await S()).lup, id === 'tryk', 'vejen »' + id + '«: luppen'); if(id !== 'tryk') continue;
      await page.evaluate(() => { FASE.vej.spiller = false; clearTimeout(FASE.vej.ur); }); await page.waitForTimeout(100); await page.evaluate(() => faseVejSkridt(1)); await page.waitForFunction(() => FASE.pkt.H2O.p === 599.83, null, {timeout:5000}); const q = await sted(-5, 599.83), h = await page.evaluate(() => { const r = document.getElementById('faseHaand-H2O').getBoundingClientRect(); return [r.left + r.width/2, r.top + r.height/2]; }); t.sand(Math.hypot(q[0] - h[0], q[1] - h[1]) < 2, 'vejen »tryk«: trin 2 står på smeltekurven ved 600 bar'); t.lig(await page.evaluate(() => FASE_KAR.H2O.hv), 'smelt', 'vejen »tryk«: cylinderen viser is og vand'); }
    await page.evaluate(() => faseVaelg('CO2')); t.lig(await page.evaluate(() => [FASE.lup, !!document.getElementById('faseLupKnap')]), [false, false], 'CO₂ har ingen lup'); A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- alt det, der hører sammen, er på skærmen samtidig ---------- */
  const skaerm = async ([w, h]) => {
    const {page, ctx, fejl} = await A.aaben(b, w, h), hv = w + '×' + h + ': '; await A.vis(page, ['fase', 'diagram']); await page.waitForTimeout(120);
    const trin = () => page.evaluate(() => { const ud = [], B = q => { const e = document.querySelector(q); return e && e.offsetParent ? Math.round(e.getBoundingClientRect().bottom) : 0; }, d = B('.fase-svg'), k = B('.fase-kar canvas'), begge = FASE.valg === 'begge';
      FASE_VEJE.forEach(v => { faseVejStart(v.id); FASE.vej.spiller = false; clearTimeout(FASE.vej.ur); cancelAnimationFrame(FASE.vej.raf); for(let i = 0; i < FASE.vej.n; i++){ FASE.vej.i = i; faseVejKnapper(); const T = [...document.querySelectorAll('.fase-trin')].filter(e => e.offsetParent); ud.push({v:v.id + (i + 1), styr:B('#faseStyr'), trin:Math.max(...T.map(e => Math.round(e.getBoundingClientRect().bottom))), top:Math.max(...T.map(e => Math.round(e.getBoundingClientRect().top))), dia:Math.max(...[...document.querySelectorAll('.fase-svg')].filter(e => e.closest('.fase-plot')).map(e => Math.round(e.getBoundingClientRect().bottom)))}); } faseVejStop(); }); return {d, k, ud, begge}; });
    for(const s of ['H2O', 'CO2']){ await page.evaluate(s => faseVaelg(s), s); await page.waitForTimeout(60); const m = await trin(); t.sand(m.d <= h && m.k <= h && m.k > 0, hv + s + ': diagrammet og cylinderen er på skærmen (' + m.d + ', ' + m.k + ')'); const u = m.ud.filter(x => Math.max(x.styr, x.trin, x.dia) > h + 2); t.lig(u, [], hv + s + ': knapper, trin og diagram er på skærmen på alle veje');
      const tag = await page.evaluate(([s, P]) => P.filter(x => x[0] === s).map(x => { faseSaet(s, x[1], x[2], {raa:true}); const r = document.createRange(), e = document.getElementById('faseKarTag-' + s); r.selectNodeContents(e); return r.getBoundingClientRect().right - e.getBoundingClientRect().right; }), [s, PUNKTER]); t.sand(Math.max(...tag) <= 1, hv + s + ': teksten over cylinderen er ikke bredere end den'); }
    await page.evaluate(() => faseVaelg('begge')); await page.waitForTimeout(60); const m = await trin(), u = m.ud.filter(x => x.styr > h || x.dia > h || x.top > h - 58); t.lig(u, [], hv + 'Sammenlign: knapperne, begge diagrammer og starten på teksten er på skærmen');
    await A.vis(page, ['fase', 'koel']); await page.waitForTimeout(100); const k = await page.evaluate(() => [...document.querySelectorAll('.fase-mini svg')].map(e => Math.round(e.getBoundingClientRect().bottom))); t.sand(k.length === 3 && Math.max(...k) <= h, hv + 'I køleteknikken: de tre diagrammer er på skærmen (' + k + ')');
    t.lig(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, hv + 'ingen vandret rulning'); A.ingenFejl(t, fejl); await ctx.close();
  };
  /* tekst i de små diagrammer: inden for rammen og ikke oven i hinanden */
  const tekst = async (w, h, ctx0) => {
    const {page, ctx, fejl} = await A.aaben(b, w, h, ctx0 ? {ctx:ctx0} : {}); await A.vis(page, ['fase', 'koel']); await page.waitForTimeout(100);
    t.lig(await page.evaluate(() => [...document.querySelectorAll('.fase-mini')].flatMap(v => { const s = v.querySelector('svg').getBoundingClientRect(), T = [...v.querySelectorAll('text')].map(e => [e.textContent, e.getBoundingClientRect()]), ud = []; T.forEach(([a, r], i) => { if(r.left < s.left || r.right > s.right || r.top < s.top || r.bottom > s.bottom) ud.push(a + ' (uden for)'); T.slice(i + 1).forEach(([c, q]) => { if(Math.min(r.right, q.right) - Math.max(r.left, q.left) > 1 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 3) ud.push(a + ' / ' + c); }); }); return ud; })), [], w + ' px: teksterne i de små diagrammer kan læses');
    const P = await page.evaluate(() => { const B = (st, l) => l.map(([T, p]) => faseHvor(st, T, p)); return {varm:B('CO2', FASE_MINI.koeler.pile[0].v), kold:B('CO2', FASE_MINI.koeler.pile[1].v.concat(FASE_MINI.koeler.pkt)), fugt:B('H2O', FASE_MINI.fugt.pile.flatMap(p => p.v).concat(FASE_MINI.fugt.pkt))}; });
    t.lig(P, {varm:['superkrit', 'superkrit'], kold:['gas', 'vaeske', 'damp'], fugt:['vaeske', 'fast', 'vaeske', 'gas', 'smelt', 'damp']}, w + ' px: pilene går gennem de tilstande, teksten fortæller om');
    for(const a of ['diagram', 'sammen', 'koel']){ await A.vis(page, ['fase', a]); await page.waitForTimeout(80); t.lig(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, w + ' px, ' + a + ': ingen vandret rulning'); } A.ingenFejl(t, fejl); await ctx.close();
  };
  const roligt = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 680, {ctx:{reducedMotion:'reduce'}}); await A.vis(page, ['fase', 'diagram']); await page.waitForTimeout(150); const M = () => page.evaluate(() => JSON.stringify(FASE_KAR.H2O.mol.map(o => [o.x, o.y])));
    const a = await M(); await page.waitForTimeout(200); t.sand(a === await M() && await page.evaluate(() => !FASE_KAR.H2O.raf), 'reducer bevægelse: molekylerne står stille'); await A.mus(page, '#faseVejRk [data-vej="opvarm"]'); for(let i = 0; i < 3; i++) await page.evaluate(() => faseVejSkridt(1)); t.lig(await page.evaluate(() => FASE_KAR.H2O.hv), 'damp', 'reducer bevægelse: cylinderen følger trinene'); A.ingenFejl(t, fejl); await ctx.close();
  };

  await Promise.all([kar(), lup(), roligt()]); await Promise.all(SKAERME.map(skaerm)); await Promise.all([tekst(1366, 680), tekst(1280, 640), tekst(390, 844, {isMobile:true, hasTouch:true})]);
  await b.close(); t.slut();
})();
