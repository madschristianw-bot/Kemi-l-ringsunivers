/* Computeren: svaret er på skærmen, mens man arbejder. Byg-bordet (dommen ved siden af tegningen, opgaven under den),
   Flasken i praksis (trykket ved siden af skyderne), PFAS-tjekket (spørgsmålet fra starten), Fordampningsvarme
   (temperatur og enhed følger med ned gennem listen) og R-nummeret (cifre, formel og model side om side). */
const A = require('./app.cjs');
const SKAERME = [[1280, 640], [1366, 680], [1536, 730], [1920, 950]];
const R = (page, sel) => page.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return {t:Math.round(r.top), b:Math.round(r.bottom), l:Math.round(r.left), r:Math.round(r.right)}; }, sel);
const BYG = ([a, bo]) => { mbClear(); a.forEach(mbAdd); const ids = mb.atoms.map(x => x.id); bo.forEach(([i, j, o]) => mb.bonds.push({a:ids[i], b:ids[j], order:o})); mb.atoms.some(x => mbFree(x.id) > 0) && bo.length ? mbFillH() : mbRender(); };

(async () => {
  const t = A.test('19 svar'), b = await A.browser();

  const mol = async (w, h) => {
    const {page, ctx, fejl} = await A.aaben(b, w, h), hvor = w + '×' + h + ', Byg-bordet: ';
    await A.vis(page, ['mol', 'byg']);
    const opgave = x => page.evaluate(x => [...document.querySelectorAll('#mbTasks .mb-task')].find(e => e.textContent.includes(x)).click(), x);
    /* klik på bordets egne knapper uden at rulle: ellers måles der på en side, prøven selv har flyttet */
    const klik = sel => page.evaluate(s => document.querySelector(s).click(), sel), C = () => klik('#mbPalette .mbcell[onclick*="\'C\'"]');
    await opgave('Propan'); const knap0 = await R(page, '.mb-toolbar');
    for(let i = 0; i < 3; i++) await C();
    const svar = await R(page, '#mbTaskBox'), dom = await R(page, '#mbVerdict'), bord = await R(page, '#mbStage');
    t.sand(svar.t >= bord.b && (w < 1300 ? svar.t + 40 <= h : svar.b <= h + 40), hvor + 'svaret på opgaven er på skærmen (' + svar.b + ')');
    t.sand(dom.t >= 0 && dom.b <= h && dom.l >= bord.r, hvor + 'dommen står ved siden af tegningen (' + dom.b + ')');
    const tekst = await page.evaluate(() => [document.getElementById('mbTaskBox').innerText.replace(/\s+/g, ' '), document.getElementById('mbVerdict').innerText.replace(/\s+/g, ' ')]);
    t.sand(/Lige nu har du C3\./.test(tekst[0]) && /3 separate dele/.test(tekst[1]), hvor + 'opgave og dom passer til bordet (' + tekst.join(' / ').slice(0, 90) + ')');
    /* listen over det, der mangler, står ved dommen, til alt er på plads — kun hvor analysen ligger under bordet */
    t.lig(await page.evaluate(() => document.getElementById('mbSide').contains(document.getElementById('mbNeed'))), w < 1690, hvor + 'det, der mangler, står ved dommen');
    await page.evaluate(() => { const [a, c, d] = mb.atoms.map(x => x.id); mb.bonds.push({a, b:c, order:1}, {a:c, b:d, order:1}); mbRender(); });
    await klik('.mb-toolbar .primary');
    t.sand(/løst ✓/.test(await page.textContent('#mbTaskBox')), hvor + 'propan er løst');
    t.lig((await R(page, '.mb-toolbar')).t, knap0.t, hvor + 'knapperne bliver stående, mens man bygger');
    t.lig(await page.evaluate(() => document.getElementById('mbSide').contains(document.getElementById('mbNeed'))), false, hvor + 'er alt på plads, står listen i analysen');
    /* atomerne er store, når der er få, men de rører ikke hinanden og er inden for bordet */
    const M = {vand:[['O','H','H'], [[0,1,1],[0,2,1]]], CO2:[['C','O','O'], [[0,1,2],[0,2,2]]], R12:[['C','Cl','Cl','F','F'], [[0,1,1],[0,2,1],[0,3,1],[0,4,1]]], isobutan:[['C','C','C','C'], [[0,1,1],[1,2,1],[1,3,1]]], pentan:[['C','C','C','C','C'], [[0,1,1],[1,2,1],[2,3,1],[3,4,1]]]};
    for(const [n, m] of Object.entries(M)){
      await page.evaluate(BYG, m);
      const g = await page.evaluate(() => { mbTidy(true); let naer = 1e9, ud = 0; mb.atoms.forEach((a, i) => { const r = mbR(a.el); if(a.x - r < 0 || a.x + r > 560 || a.y - r < 0 || a.y + r > 380) ud++; mb.atoms.forEach((c, j) => { if(j > i) naer = Math.min(naer, Math.hypot(a.x - c.x, a.y - c.y) - r - mbR(c.el)); }); }); const s = document.getElementById('mbSide'); return {naer:Math.round(naer), ud, klip:s.scrollHeight - s.clientHeight}; });
      t.sand(g.naer >= 6 && !g.ud, hvor + n + ': atomerne står fri af hinanden (' + g.naer + ') og inden for bordet');
      if(w === 1366) t.sand(g.klip <= 40, hvor + n + ': dommen kan være i feltet (' + g.klip + ')');
    }
    A.ingenFejl(t, fejl); await ctx.close();
  };

  const flaske = async (w, h) => {
    const {page, ctx, fejl} = await A.aaben(b, w, h), hvor = w + '×' + h + ', Flasken i praksis: ';
    await A.vis(page, ['flaske', 'prak']); await page.waitForTimeout(200);
    const tal = () => page.evaluate(() => [...document.querySelectorAll('#igTal .ig-res > div')].map(e => { const r = e.getBoundingClientRect(); return {k:e.querySelector('.k').textContent.replace(/\s+/g, ' ').trim(), v:e.querySelector('.v').textContent.trim(), b:r.bottom, t:r.top, klip:e.scrollWidth > e.clientWidth + 1}; }));
    const foer = await tal(), s0 = await R(page, '#igTS'), graf = await R(page, '#igGraf svg');
    const man = foer.find(x => /^Manometer/.test(x.k));
    t.sand(foer.length === 7 && s0.t > 0 && man && man.b <= h, hvor + 'skyder og manometer er på skærmen på samme tid (' + Math.round(man.b) + ')');
    if(w >= 1366) t.sand(foer.every(x => x.b <= h + 30), hvor + 'alle syv tal er på skærmen (' + Math.round(foer[6].b) + ')');
    t.sand(!foer.some(x => x.klip), hvor + 'ingen tal er klippet');
    t.sand((await R(page, '#igTal .ig-maks')).l > (await R(page, '#igTal .ig-res')).r, hvor + 'grænserne står under kurven og ikke i den smalle spalte');
    t.sand(graf.t < h * 0.6 && (h - graf.t) / (graf.b - graf.t) >= 0.6, hvor + 'kurven er på skærmen (' + graf.t + '–' + graf.b + ')');
    await page.evaluate(() => { const e = document.getElementById('igTS'); e.value = 60; e.dispatchEvent(new Event('input', {bubbles:true})); });
    const efter = await tal(), vent = await page.evaluate(() => mbNum(igTryk(igKM, igMasse / (igVol / 1000), igTemp) - 1.013, 1) + ' bar');
    t.lig(efter.find(x => /^Manometer/.test(x.k)).v, vent, hvor + 'manometeret følger skyderen');
    t.sand(efter.find(x => /^Manometer/.test(x.k)).v !== man.v, hvor + 'tallet har ændret sig fra ' + man.v);
    t.lig(await R(page, '#igTS'), s0, hvor + 'skyderen bliver stående'); t.lig(efter.map(x => Math.round(x.t)), foer.map(x => Math.round(x.t)), hvor + 'tallene bliver stående');
    A.ingenFejl(t, fejl); await ctx.close();
  };

  const pfas = async (w, h) => {
    const {page, ctx, fejl} = await A.aaben(b, w, h), hvor = w + '×' + h + ', PFAS-tjekket: ';
    await A.vis(page, ['pfas', 'hvad']); await page.waitForTimeout(200);
    const regel = await R(page, '#ufp-pfas-hvad .ell-blok-pointe'), ja = await R(page, '#pfasTjekUd [data-svar="ja"]'), vaelg = await R(page, '#pfasTjekRk'), naeste = await R(page, '#pfasTjekNaeste');
    t.sand(ja.b <= h && ja.l > regel.r && vaelg.t >= 0, hvor + 'spørgsmålet er på skærmen og står ved siden af reglen (' + ja.b + ')');
    t.sand(naeste.b <= vaelg.t || naeste.l >= vaelg.r, hvor + '»Næste stof« dækker ikke valgene');
    await page.click('#pfasTjekUd [data-svar="ja"]'); await page.waitForTimeout(150);
    const fb = await R(page, '#pfasTjekFb'); t.sand(fb.b > fb.t && (w < 1300 ? fb.t + 40 <= h : fb.b <= h + (h < 700 ? 60 : 0)), hvor + 'svaret kan læses (' + fb.b + ')');
    A.ingenFejl(t, fejl); await ctx.close();
  };

  const varme = async (w, h) => {
    const {page, ctx, fejl} = await A.aaben(b, w, h), hvor = w + '×' + h + ', Fordampningsvarme: ';
    await A.vis(page, ['fridge', 'fordamp']);
    const raek = () => page.evaluate(() => [...document.querySelectorAll('#vcRows .vc-row')].filter(e => e.querySelector('.vc-val')).map(e => [e.dataset.r, parseFloat(e.querySelector('.vc-val').textContent.replace(/\./g, '').replace(',', '.'))]));
    const falder = l => l.every((x, i) => !i || x[1] <= l[i - 1][1]);
    const l0 = await raek();
    t.sand(l0.length > 25 && falder(l0), hvor + l0.length + ' kølemidler står i rækkefølge');
    /* rul til bunden af listen: temperatur og enhed er der stadig, og siden bliver stående, når man vælger */
    await page.evaluate(() => { const e = document.querySelector('#vcRows .vc-row:last-child').getBoundingClientRect(); scrollTo(0, scrollY + e.bottom - innerHeight + 40); }); await page.waitForTimeout(100);
    const y = await page.evaluate(() => scrollY), top = await R(page, '.vc-top');
    t.sand(y > 0 ? top.t >= 0 && top.b < h * 0.35 : true, hvor + 'temperatur og enhed er på skærmen nederst i listen (' + top.t + '–' + top.b + ')');
    await A.mus(page, '#vcToggle [data-u="kg"]');
    const gang = await page.evaluate(() => document.getElementById('vcRows').getAnimations({subtree:true}).length);
    t.sand(gang > 5, hvor + 'kølemidlerne glider til deres nye plads (' + gang + ')');
    /* vent, til de er faldet på plads — højst fem sekunder */
    await page.waitForFunction(() => !document.getElementById('vcRows').getAnimations({subtree:true}).some(a => a.playState === 'running'), null, {timeout:5000}).catch(() => {});
    const l1 = await raek();
    t.sand(falder(l1) && l1[0][0] !== l0[0][0] && l1.length === l0.length, hvor + 'ny enhed, ny rækkefølge (' + l0[0][0] + ' → ' + l1[0][0] + ')');
    t.lig(await page.evaluate(() => [scrollY, document.getElementById('vcRows').getAnimations({subtree:true}).filter(a => a.playState === 'running').length]), [y, 0], hvor + 'siden bliver stående, og alt er faldet på plads');
    A.ingenFejl(t, fejl); await ctx.close();
  };

  const rnr = async (w, h) => {
    const {page, ctx, fejl} = await A.aaben(b, w, h), hvor = w + '×' + h + ', R-nummeret: ';
    await A.vis(page, ['fridge', 'rnr']);
    const ventet = {R22:['CHClF2', '1 Cl'], 'R1234ze(E)':['C3H2F4', '0 Cl'], R12:['CCl2F2', '2 Cl'], R717:['NH3', null], R134a:['C2H2F4', '0 Cl']};
    /* åbner man fanen, tegnes svaret igen 180 ms efter. Det må ikke slette det, eleven er ved at skrive */
    await page.evaluate(() => { const f = document.getElementById('rnrFelt'); f.value = 'R2'; window.dispatchEvent(new Event('resize')); }); await page.waitForTimeout(400);
    t.lig(await page.evaluate(() => document.getElementById('rnrFelt').value), 'R2', hvor + 'det, man er ved at skrive, bliver stående');
    for(const [n, [formel, klor]] of Object.entries(ventet)){
      /* som en elev: skriv i feltet, og tryk Enter */
      const skriv = async () => { await page.evaluate(() => { const f = document.getElementById('rnrFelt'); f.focus({preventScroll:true}); f.select(); }); await page.keyboard.type(n); return page.evaluate(() => document.getElementById('rnrFelt').value + ' (' + (document.activeElement.id || document.activeElement.tagName) + ')'); };
      t.lig(await skriv(), n + ' (rnrFelt)', hvor + n + ': feltet tager imod det, man skriver');
      await page.keyboard.press('Enter'); await page.waitForTimeout(60);
      const m = await page.evaluate(() => { const R = s => { const e = document.querySelector(s); return e && e.getClientRects().length ? e.getBoundingClientRect() : null; }, x = s => { const e = document.querySelector('#view-fridge ' + s); return e ? e.textContent.trim() : null; };
        const k = R('.rnr-comb'), f = R('.rnr-brutto'), c = R('.rnr-rest'), mo = R('#rnrMolHost'); return {y:scrollY, k:k.bottom, f:f.bottom, c:c ? c.bottom : 0, mo:mo.bottom, side:k.right <= f.left + 1 && f.right <= mo.left + 1, top:R('.rnr-top').top, formel:x('.rnr-formel'), klor:x('.rnr-rest b')}; });
      t.sand(m.y === 0 && Math.max(m.k, m.f, m.mo) <= h && m.c <= h + (w < 1300 ? 30 : 0), hvor + n + ': cifre, formel og model er på skærmen (' + [m.k, m.c, m.f, m.mo].map(Math.round) + ')');
      t.sand(m.side, hvor + n + ': cifre, facit og model står side om side');
      t.lig([m.formel, m.klor], [formel, klor], hvor + n + ': formel og klor');
    }
    /* en blanding: delene med procent, der giver 100 */
    await page.evaluate(() => rnrSaet('R448A'));
    const bl = await page.evaluate(() => { const e = document.querySelector('.rnr-bland'), p = [...e.querySelectorAll('span')].map(x => parseFloat(x.textContent.replace(',', '.'))), u = [...e.querySelectorAll('u')].map(x => x.getBoundingClientRect().width / x.parentNode.getBoundingClientRect().width * 100); return {b:e.getBoundingClientRect().bottom, sum:Math.round(p.reduce((a, c) => a + c, 0) * 10) / 10, skaev:p.filter((x, i) => Math.abs(x - u[i]) > 1).length, n:p.length, formel:document.querySelectorAll('#rnrFacit .rnr-formel').length}; });
    t.lig([bl.sum, bl.n, bl.skaev, bl.formel], [100, 5, 0, 0], hvor + 'R448A: fem dele, der giver 100 %, og søjler, der passer'); t.sand(bl.b <= h, hvor + 'blandingen er på skærmen (' + Math.round(bl.b) + ')');
    /* opgaverne ved siden af regnestykket, og et ulæseligt nummer efterlader ikke det gamle svar */
    const op = await page.evaluate(() => { const o = document.querySelector('#ufp-fridge-rnr .rnr-opgfelt').getBoundingClientRect(), m = document.getElementById('rnrMere').getBoundingClientRect(); return o.left >= m.right && Math.abs(o.top - m.top) < 30; });
    t.sand(op, hvor + 'opgaverne står ved siden af regnestykket');
    await page.evaluate(() => rnrSaet('hej')); t.lig(await page.evaluate(() => [document.getElementById('rnrFacit').textContent, document.querySelectorAll('.rnr-fejl').length]), ['', 1], hvor + 'et ulæseligt nummer giver kun en forklaring');
    A.ingenFejl(t, fejl); await ctx.close();
  };

  await Promise.all(SKAERME.map(async s => { await mol(...s); await flaske(...s); await pfas(...s); await varme(...s); await rnr(...s); }));

  /* aflæseren og kølemiddel-listen er enige om formlen for hvert eneste rene stof */
  {
    const {page, ctx} = await A.aaben(b, 1366, 768); await A.vis(page, ['fridge', 'rnr']);
    const u = await page.evaluate(() => { const ud = [], ene = REFR.filter(x => !x.blend); ene.forEach(x => { const r = rnrLaes(x.r); if(r.fejl){ if(x.r !== 'Cyclopentan') ud.push(x.r + ': ' + r.fejl); return; } const a = rnrAtomTal(r.vis || rnrFormel(r.atomer)), c = rnrAtomTal(x.formula.replace(/[^A-Za-z0-9₀-₉]/g, '')); if(!a || a !== c) ud.push(x.r + ' ' + a + ' / ' + x.formula); });
      const bl = REFR.filter(x => x.blend).filter(x => { const d = (rnrLaes(x.r).dele || '').match(/R[\w]+(?:\([EZ]\))? [\d,]+/g) || []; return d.join('|') !== x.blend.map(k => k.r + ' ' + k.pct.replace(/\s*%/, '')).join('|') && d.sort().join('|') !== x.blend.map(k => k.r + ' ' + k.pct.replace(/\s*%/, '')).sort().join('|'); }).map(x => x.r + ': ' + rnrLaes(x.r).dele + ' / ' + x.blend.map(k => k.r + ' ' + k.pct).join(', ')); return {n:ene.length, ud, bl}; });
    t.sand(u.n > 15, 'der er sammenlignet ' + u.n + ' rene stoffer'); t.lig(u.ud, [], 'R-nummeret og Vælg kølemiddel har samme formel'); t.lig(u.bl, [], 'og samme blandingsforhold');
    /* linjerne kommer frem ved et nyt nummer, men ikke, når et atom fremhæves */
    const ny = await page.evaluate(() => { rnrSaet('R32'); const a = document.querySelectorAll('.rnr-comb.ny').length; rnrSaetFrem('F'); const c = document.querySelectorAll('.rnr-comb.ny').length; rnrSaetFrem('F'); return [a, c]; });
    t.lig(ny, [1, 0], 'R-nummeret: linjerne tegnes kun forfra ved et nyt nummer');
    await ctx.close();
  }

  /* vinduet trækkes smalt og bredt: dom, liste og opgavesvar følger med og findes kun ét sted */
  {
    const {page, ctx} = await A.aaben(b, 1366, 768);
    await A.vis(page, ['mol', 'byg']); await page.click('#mbTasks button:nth-child(4)'); await page.click('#mbPalette .mbcell:has-text("Carbon")');
    for(const [w, side, svar] of [[1750, false, true], [1366, true, true], [390, false, false], [1100, false, false], [1200, true, true], [1600, true, true], [1700, false, true]]){
      await page.setViewportSize({width:w, height:768}); await page.waitForTimeout(80);
      t.lig(await page.evaluate(() => { const g = i => document.querySelectorAll('#' + i), s = document.getElementById('mbSide'); return [g('mbVerdict').length, g('mbNeed').length, g('mbTaskBox').length, s.contains(g('mbVerdict')[0]), s.contains(g('mbNeed')[0]), !!document.querySelector('#mbOpgSvar #mbTaskBox'), /ikke færdigt/.test(g('mbVerdict')[0].textContent), /Methan/.test(g('mbTaskBox')[0].textContent)]; }),
        [1, 1, 1, side, side, svar, true, true], w + ' px: dommen og opgaven står, hvor de skal');
    }
    /* de to HFO'er med formlen C3H2F4 kendes fra hinanden, og andre isomerer får ikke et forkert navn */
    const cf3 = [[0,1,1],[0,2,1],[0,3,1],[0,4,1]];
    for(const [n, a, bo, ja, koel] of [['CF3–CF=CH2', ['C','F','F','F','C','F','C'], [...cf3, [4,5,1],[4,6,2]], /2,3,3,3-tetrafluorpropen/, true], ['CF3–CH=CHF', ['C','F','F','F','C','C','F'], [...cf3, [4,5,2],[5,6,1]], /1,3,3,3-tetrafluorpropen \(R1234ze\)/, false], ['CHF2–CF=CHF', ['C','F','F','C','F','C','F'], [[0,1,1],[0,2,1],[0,3,1],[3,4,1],[3,5,2],[5,6,1]], /med formlen C3H2F4/, false]]){
      await page.evaluate(BYG, [a, bo]);
      const d = await page.evaluate(() => [document.getElementById('mbVerdict').textContent.replace(/\s+/g, ' '), document.getElementById('mbKoel').getClientRects().length > 0]);
      t.sand(ja.test(d[0]) && /færdigt/.test(d[0]), n + ' får det rigtige navn'); t.lig(d[1], koel, n + ': køl-koblingen');
    }
    await ctx.close();
  }

  /* den, der har slået bevægelse fra, får listen på plads med det samme */
  {
    const {page, ctx} = await A.aaben(b, 1366, 768, {ctx:{reducedMotion:'reduce'}});
    await A.vis(page, ['fridge', 'fordamp']); await page.click('#vcToggle [data-u="kg"]');
    t.lig(await page.evaluate(() => [...document.querySelectorAll('#vcRows .vc-row')].reduce((s, e) => s + e.getAnimations().length, 0)), 0, 'uden bevægelse: ingen glidende rækker');
    await ctx.close();
  }

  /* telefonen: ingen fast bjælke, tallene som bokse, og intet stikker ud */
  {
    const {page, ctx, fejl} = await A.aaben(b, 390, 800);
    for(const x of [['mol', 'byg'], ['flaske', 'prak'], ['pfas', 'hvad'], ['fridge', 'fordamp'], ['fridge', 'rnr']]){ await A.vis(page, x); t.sand(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '390 px: ' + x + ' stikker ikke ud'); }
    t.lig(await page.evaluate(() => { const k = document.querySelector('.rnr-top').getBoundingClientRect(); return [...document.querySelectorAll('.rnr-top>*')].filter(e => e.getBoundingClientRect().right > k.right + 1).length; }), 0, '390 px: molekyle og formel holder sig inden for kortet');
    t.lig(await page.evaluate(() => getComputedStyle(document.querySelector('.vc-top')).position), 'static', '390 px: temperaturerne ruller med op');
    A.ingenFejl(t, fejl); await ctx.close();
  }
  await b.close(); t.slut();
})();
