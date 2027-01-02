/* Olie: strukturformlerne (2D) og »Vand i olien«. Ingen atomer oven i hinanden, rigtige bindinger, samme målestok for
   olie og kølemiddel — og i reaktionen forsvinder intet atom, og svaret vises ikke, før eleven har gættet. */
const A = require('./app.cjs');
const SKAERME = [[1366, 680], [1440, 810], [1920, 950], [1200, 800]];
const C = 'olieHydCv';
(async () => {
  const t = A.test('36-olie-og-vand'), b = await A.browser();
  const stil = (page, tid) => page.evaluate(([id, tid]) => { const s = LOD.sc[id]; s.koer = false; s.t = tid == null ? s.slut : tid; lodTegn(id); }, [C, tid]);
  const scene = page => page.evaluate(id => { const s = LOD.sc[id]; return {t:s.t, koer:s.koer, slut:s.slut}; }, C);

  /* ---------- formlerne ---------- */
  {
    const {page, ctx, fejl} = await A.aaben(b, 1440, 810); await A.vis(page, ['olie', 'mol']);
    const F = await page.evaluate(() => [...Object.keys(OLIER), ...Object.keys(OLIE_KM)].map(navn => {
      const f = olieFlad(navn), taet = [], val = f.el.map(() => 0); f.b.forEach(([i, j, o]) => { val[i] += o; val[j] += o; });
      for(let i = 0; i < f.el.length; i++) for(let j = 0; j < i; j++){ if(f.b.some(x => (x[0] === i && x[1] === j) || (x[0] === j && x[1] === i))) continue;
        const d = Math.hypot(f.p[i][0] - f.p[j][0], f.p[i][1] - f.p[j][1]) - olieR(f.el[i]) - olieR(f.el[j]); if(d < .05) taet.push(f.el[j] + j + '–' + f.el[i] + i); }
      const n = {}; f.el.forEach(e => n[e] = (n[e] || 0) + 1);
      return {navn, taet, skaev:f.el.filter((e, i) => val[i] !== {C:4, N:3, O:2, H:1, F:1}[e]).length, n, tom:f.p.filter(p => !p || p.some(x => !isFinite(x))).length};
    }));
    F.forEach(f => { t.lig(f.taet, [], f.navn + ': ingen atomer oven i hinanden'); t.lig(f.skaev, 0, f.navn + ': hvert atom har sine bindinger'); t.lig(f.tom, 0, f.navn + ': alle atomer har en plads'); });
    const n = k => F.find(f => f.navn === k).n;
    t.lig([n('MO'), n('AB'), n('PAO')], [{C:12, H:24}, {C:12, H:18}, {C:12, H:26}], 'kulbrinterne: ring, aromatisk ring og kæde'); t.lig(n('POE'), {C:13, O:8, H:20}, 'POE: fire estere på ét centralt carbon'); t.lig(n('PAG').O, 3, 'PAG: tre oxygen-led');
    for(const [w, h] of SKAERME){
      await page.setViewportSize({width:w, height:h}); await page.waitForTimeout(150);
      for(const ol of ['MO', 'AB', 'POE', 'PAG', 'PAO']) for(const km of ol === 'POE' ? ['R717', 'R744', 'R134a'] : ['R134a']){
        const m = await page.evaluate(([km, ol]) => { olieSaetKM(km); olieSaetOlie(ol); const R = e => e.getBoundingClientRect();
          return [...document.querySelectorAll('#olieMol .ol-boks')].map(k => { const s = k.querySelector('svg'), r = R(s), q = R(k), v = s.viewBox.baseVal, atomer = [...s.querySelectorAll('circle')].map(R), hd = R(k.querySelector('.ol-hd')), fod = R(k.querySelector('.ol-fod'));
            return {k:Math.min(r.width/v.width, r.height/v.height)*40, inde:atomer.every(a => a.left >= q.left && a.right <= q.right && a.top >= hd.bottom - 1 && a.bottom <= fod.top + 1), bund:q.bottom, skrift:Math.min(...[...s.querySelectorAll('text')].map(x => parseFloat(getComputedStyle(x).fontSize)*r.width/v.width))}; }); }, [km, ol]);
        const hvor = `${w}×${h}, ${km} og ${ol}: `;
        t.sand(m.every(x => x.inde), hvor + 'formlen bliver i sin boks'); t.sand(Math.abs(m[0].k - m[1].k) < .6, hvor + 'samme målestok (' + m.map(x => x.k.toFixed(1)) + ')'); t.sand(m[1].skrift >= 8, hvor + 'bogstaverne kan læses (' + m[1].skrift.toFixed(1) + ' px)');
      }
    }
    t.lig(await page.evaluate(() => { olieSaetKM('R134a'); return [document.querySelectorAll('#olieMol .ol-guld').length, document.querySelector('#olieMol .ol-boks:nth-child(2) .ol-fod').textContent.includes('ester-gruppen')]; }), [1, true], 'den polære gruppe er markeret og forklaret');
    A.ingenFejl(t, fejl); await ctx.close();
  }

  /* ---------- reaktionen: atomerne er de samme før og efter, og bindingerne går op ---------- */
  {
    const {page, ctx, fejl} = await A.aaben(b, 1440, 810); await A.vis(page, ['olie', 'hydro']);
    const maal = (km, tid) => page.evaluate(([km, tid]) => { if(olieKM !== km || olieValg !== 'POE'){ olieSaetKM(km); olieSaetOlie('POE'); } const s = LOD.sc.olieHydCv, M = olieHydBillede(tid == null ? s.slut : tid), n = {}, v = M.at.map(() => 0);
      M.at.forEach(a => n[a.el] = (n[a.el] || 0) + 1); M.b.forEach(x => { const a = x[3] == null ? 1 : x[3]; v[x[0]] += x[2]*a; v[x[1]] += x[2]*a; });
      const ion = M.at.map((a, i) => a.q && a.qa > .5 ? a.el + a.q + Math.round(v[i]) : '').filter(Boolean); let taet = [];
      for(let i = 0; i < M.at.length; i++) for(let j = 0; j < i; j++){ if(M.b.some(x => ((x[0] === i && x[1] === j) || (x[0] === j && x[1] === i)) && (x[3] == null || x[3] > .5))) continue; const d = Math.hypot(M.at[i].p[0] - M.at[j].p[0], M.at[i].p[1] - M.at[j].p[1]) - olieR(M.at[i].el) - olieR(M.at[j].el); if(d < .05) taet.push(M.at[j].el + j + '–' + M.at[i].el + i); }
      return {n, ion, taet, skaev:M.at.filter((a, i) => !(a.q && a.qa > .5) && Math.abs(v[i] - {C:4, N:3, O:2, H:1}[a.el]) > .01).length}; }, [km, tid]);
    for(const [km, forventet, ion] of [['R134a', {C:13, O:9, H:22}, []], ['R717', {C:13, O:9, H:25, N:1}, ['O−1', 'N+4']]]){
      for(const tid of [0, 2.6, 3.4, 4.6, 6, 8, 9.5, null]){ const m = await maal(km, tid); t.lig(m.n, forventet, `${km}, ${tid == null ? 'slut' : tid + ' s'}: ingen atomer er kommet til eller forsvundet`);
        if(tid === 0 || tid === 4.6 || tid == null){ t.lig(m.skaev, 0, `${km}, ${tid == null ? 'slut' : tid + ' s'}: bindingerne går op`); t.lig(m.taet, [], `${km}, ${tid == null ? 'slut' : tid + ' s'}: intet ligger oven i noget`); } if(tid == null) t.lig(m.ion.sort(), ion.sort(), km + ': ladningerne til sidst'); }
    }
    /* det er bindingen mellem O og C=O, der brydes: den frie syre har to O, og alkoholen ét O med H */
    t.lig(await page.evaluate(() => { olieSaetKM('R134a'); const M = olieHydBillede(99), nabo = i => M.b.filter(x => (x[0] === i || x[1] === i) && (x[3] == null || x[3] > .5)).map(x => x[0] === i ? x[1] : x[0]), fri = new Set([3]), koe = [3]; while(koe.length) nabo(koe.pop()).forEach(n => { if(!fri.has(n)){ fri.add(n); koe.push(n); } }); const n = {}; fri.forEach(i => n[M.at[i].el] = (n[M.at[i].el] || 0) + 1); return [n, nabo(2).map(i => M.at[i].el).sort().join('')]; }), [{C:2, O:2, H:4}, 'CH'], 'syren er CH₃COOH, og resten får O–H');
    A.ingenFejl(t, fejl); await ctx.close();
  }

  /* ---------- eleven gætter først ---------- */
  {
    const {page, ctx, fejl} = await A.aaben(b, 1440, 810); await A.vis(page, ['olie', 'hydro']); await page.waitForTimeout(500);
    const status = () => page.evaluate(() => ({forkl:document.querySelector('[data-gaet="oliehyd"]').hidden, igen:document.getElementById('olieHydIgen').hidden, knapper:document.querySelectorAll('#gaet-oliehyd .gaet-svar button:not([disabled])').length}));
    t.lig(await status(), {forkl:true, igen:true, knapper:4}, 'før gættet: fire muligheder, ingen forklaring og ingen film'); t.lig(await scene(page).then(s => [s.t, s.koer]), [0, false], 'vandet venter ved siden af molekylet');
    /* et klik på tallet ved bindingen i tegningen er et svar */
    const pos = i => page.evaluate(i => { const c = document.getElementById('olieHydCv').getBoundingClientRect(); return [c.left + OLH.mx + OLH_MRK[i][0]*OLH.k, c.top + OLH.my - OLH_MRK[i][1]*OLH.k]; }, i);
    await page.mouse.click(...await pos(3)); await page.waitForTimeout(120);
    t.sand(await page.evaluate(() => gaetSvaret.oliehyd === 3 && document.querySelector('#gaet-oliehyd .gaet.forkert') && /Det rigtige svar:.*O–C/.test(document.getElementById('gaet-oliehyd').textContent)), 'klik på 4 i tegningen: forkert, og det rigtige svar forklares');
    await page.waitForTimeout(700); t.sand((await scene(page)).t > .2, 'så kører forløbet'); t.lig(await status(), {forkl:false, igen:false, knapper:0}, 'forklaringen og »Se igen« er fremme');
    await A.mus(page, '#gaet-oliehyd .gaet-igen'); await page.waitForTimeout(150); t.lig([await status(), await scene(page).then(s => s.t)], [{forkl:true, igen:true, knapper:4}, 0], '»Prøv igen« spoler tilbage og gemmer svaret');
    await A.mus(page, '#gaet-oliehyd .gaet-svar button:nth-child(2)'); await page.waitForTimeout(150); t.sand(await page.evaluate(() => !!document.querySelector('#gaet-oliehyd .gaet.rigtig')), 'binding 2 er rigtig');
    await stil(page); await page.evaluate(() => olieSaetKM('R744')); await page.waitForTimeout(80); t.sand((await scene(page)).t > 6, 'et nyt anlæg med samme reaktion spoler ikke tilbage');
    await page.evaluate(() => { olieSaetKM('R717'); olieSaetOlie('POE'); }); await page.waitForTimeout(80); t.sand((await scene(page)).t < 1 && (await scene(page)).slut > 10, 'ved ammoniak kører den forfra med ét trin mere');
    /* skyderen: antallet af vandmolekyler følger med, og skyderen bygges ikke om */
    const r = await page.evaluate(() => { const i = document.querySelector('#olieHydro .ol-styr input'); let n = 0; const org = window.olieHydLille; window.olieHydLille = function(){ n++; return org.apply(this, arguments); };
      const ud = [0, 50, 60, 310, 600].map(v => { i.value = v; i.dispatchEvent(new Event('input', {bubbles:true})); OLH.nr = ''; n = 0; lodTegn('olieHydCv'); return [n - 1, document.querySelector('.ol-niv').className.split(' ').pop()]; }); window.olieHydLille = org; return [ud, i === document.querySelector('#olieHydro .ol-styr input')]; });
    t.lig(r, [[[0, 'ok'], [1, 'ok'], [2, 'ok'], [7, 'lav'], [12, 'lav']], true], 'ét vandmolekyle for hver 50 ppm, og skyderen er den samme');
    for(const [ol, ord] of [['PAG', 'bliver hængende'], ['MO', 'gribe fat']]){ await page.evaluate(o => olieSaetOlie(o), ol); await page.waitForTimeout(300); t.lig(await page.evaluate(() => [!!document.getElementById('gaet-oliehyd'), document.getElementById('olieHydIgen').hidden]), [false, false], ol + ': intet spørgsmål, for der er ingen ester'); t.sand(await page.evaluate(o => document.getElementById('olieHydCv').getAttribute('aria-label').includes(o), ord), ol + ': billedet er beskrevet'); }
    await A.mus(page, '#olieHydro .ol-hydt .btn'); t.lig(await page.evaluate(() => olieValg), 'POE', '»Vis POE« skifter olie');
    A.ingenFejl(t, fejl); await ctx.close();
  }

  /* ---------- pladsen: skrift og atomer bliver på tegningen og går fri af knappen ---------- */
  for(const [w, h, mob] of [...SKAERME, [390, 844, true]]){
    const {page, ctx, fejl} = await A.aaben(b, w, h, mob ? {ctx:{isMobile:true, hasTouch:true}} : {}), hvor = w + '×' + h + ': ';
    await A.vis(page, ['olie', 'hydro']); await page.evaluate(() => { gaetVaelg('oliehyd', 1); olieHydGaet(); });
    for(const km of ['R134a', 'R717']){
      await page.evaluate(k => { olieSaetKM(k); olieSaetOlie('POE'); }, km); await stil(page);
      const m = await page.evaluate(() => { const c = document.getElementById('olieHydCv').getBoundingClientRect(), k = document.getElementById('olieHydIgen').getBoundingClientRect(), M = olieHydBillede(LOD.sc.olieHydCv.slut), X = p => OLH.mx + p[0]*OLH.k, Y = p => OLH.my - p[1]*OLH.k;
        const kn = {l:k.left - c.left, b:k.bottom - c.top}, ny = M.at.slice(41).concat(M.at.slice(3, 6)), rum = a => olieR(a.el)*OLH.k; const tekst = []; const org = window.lodMrk; window.lodMrk = function(g, s, x, y, o){ g.font = `600 ${o.px}px Koelekemi Sans`; const b = g.measureText(s).width + 14; tekst.push([s, x - b/2, x + b/2, y - o.px*.85, y + o.px*.85]); return org.apply(this, arguments); }; OLH.nr = ''; lodTegn('olieHydCv'); window.lodMrk = org;
        return {ude:ny.filter(a => X(a.p) - rum(a) < 0 || X(a.p) + rum(a) > c.width || Y(a.p) - rum(a) < 0 || Y(a.p) + rum(a) > c.height).length, knap:M.at.filter(a => X(a.p) + rum(a) > kn.l && Y(a.p) - rum(a) < kn.b).length, tekst:tekst.filter(q => q[1] < 0 || q[2] > c.width || q[3] < 0 || q[4] > c.height).map(q => q[0]), ord:tekst.map(q => q[0]), over:tekst.flatMap(q => M.at.filter(a => X(a.p) + rum(a)*.75 > q[1] && X(a.p) - rum(a)*.75 < q[2] && Y(a.p) + rum(a)*.75 > q[3] && Y(a.p) - rum(a)*.75 < q[4]).map(a => q[0] + '/' + a.el))}; });
      t.lig([m.ude, m.tekst], [0, []], hvor + km + ': syren og teksterne er på tegningen'); t.lig(m.knap, 0, hvor + km + ': »Se igen« dækker ikke et atom'); t.lig(m.over, [], hvor + km + ': teksterne dækker ikke atomerne'); t.sand(m.ord.includes('alkohol') && m.ord.includes(km === 'R717' ? 'ammoniumsalt' : 'carboxylsyre'), hvor + km + ': stofferne har navn (' + m.ord + ')');
      t.lig(await page.evaluate(() => [document.documentElement.scrollWidth - innerWidth, [...document.querySelectorAll('#olieHydro *')].filter(e => e.clientWidth && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').length]), [0, 0], hvor + km + ': intet stikker ud');
      t.lig(await page.evaluate(() => [...document.querySelectorAll('.ol-foelge li')].map(l => l.querySelectorAll('svg *').length > 5 && l.textContent.length > 40)), [true, true, true], hvor + km + ': tre følger med billede og tekst');
    }
    A.ingenFejl(t, fejl); await ctx.close();
  }

  /* ---------- står molekylerne stille, tegnes de ikke igen ---------- */
  {
    const {page, ctx, fejl} = await A.aaben(b, 1440, 810); await A.vis(page, ['olie', 'hydro']); await page.waitForTimeout(400);
    t.lig(await page.evaluate(async () => { let n = 0, k = 0; const a = window.rxMal, c = window.olieHydVand; window.rxMal = function(){ n++; return a.apply(this, arguments); }; window.olieHydVand = function(){ k++; return c.apply(this, arguments); }; await new Promise(r => setTimeout(r, 700)); window.rxMal = a; window.olieHydVand = c; return [n, k > 5]; }), [0, true], 'kun vandet i baggrunden tegnes, mens der ventes');
    A.ingenFejl(t, fejl); await ctx.close();
  }

  /* ---------- færre bevægelser: slutbilledet med det samme ---------- */
  {
    const {page, ctx, fejl} = await A.aaben(b, 1440, 810, {ctx:{reducedMotion:'reduce'}}); await A.vis(page, ['olie', 'hydro']); t.lig((await scene(page)).t, 0, 'færre bevægelser: svaret vises ikke i forvejen');
    await A.mus(page, '#gaet-oliehyd .gaet-svar button:nth-child(2)'); await page.waitForTimeout(200); const s = await scene(page); t.lig(s.t, s.slut, 'færre bevægelser: slutbilledet kommer med det samme'); A.ingenFejl(t, fejl); await ctx.close();
  }
  await b.close(); t.slut();
})();
