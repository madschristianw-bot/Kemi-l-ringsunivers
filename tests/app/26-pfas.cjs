/* Test 26: PFAS og HFO. Molmasser, sammensætninger og udbytter er skrevet af fra kilderne på fanen (EEAP 2022,
   WMO 2022, ASHRAE 34) og regnet ud her, ikke hentet fra appen. */
const A = require('./app.cjs');
const SKAERME = [[1366, 680], [1536, 730], [1920, 950], [1280, 640]];
const AFSNIT = ['hvad', 'luft', 'regn', 'vand', 'kilde', 'krop', 'regler', 'tjek'];
const M = {'R1234yf':114.04, 'R1234ze(E)':114.04, 'R134a':102.03, 'R32':52.02, 'R125':120.02, 'R143a':84.04, 'R290':44.10, 'R744':44.01};
const UDB = {'R1234yf':[1, 1, 1], 'R1234ze(E)':[.02, .02, .3], 'R134a':[.07, .09, .2], 'R125':[.01, null, .1], 'R143a':[.02, .02, .3], 'R32':[0, 0, 0], 'R290':[0, 0, 0], 'R744':[0, 0, 0]};
const BLAND = {R454B:{R32:68.9, R1234yf:31.1}, R455A:{R744:3, R32:21.5, R1234yf:75.5}, R513A:{R1234yf:56, R134a:44}, R449A:{R32:24.3, R125:24.7, R1234yf:25.3, R134a:25.7}, R410A:{R32:50, R125:50}, R404A:{R125:44, R143a:52, R134a:4}};
const GULD = '#f1c75e';

(async () => {
  const t = A.test('26 pfas'), b = await A.browser();

  /* ---------- rejsen: antallet af molekyler på hvert trin ---------- */
  const rejse = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 680); await A.vis(page, ['pfas', 'luft']); await page.waitForTimeout(150);
    const flise = () => page.evaluate(() => document.querySelectorAll('#pfasVejStat .v')[2].innerText);
    for(const [km, n, tal, tfa, flisen] of [['R1234yf', 100, 'ca. 100', /^ca\. 100 af 100/, 'ca. 1.000 g'], ['R1234ze(E)', 2, 'ca. 2', /^ca\. 2 af 100/, 'ca. 20–300 g'], ['R134a', 9, '7–20', /^7–20 af 100/, 'ca. 78–220 g']]){
      await A.mus(page, '#pfasVejTrin [data-trin="0"]'); await A.mus(page, '#pfasVejKm [data-km="' + km + '"]');
      for(let trin = 0; trin < 4; trin++){
        await A.mus(page, '#pfasVejTrin [data-trin="' + trin + '"]');
        const m = await page.evaluate(GULD => { const L = PFAS_LUFT; for(let i = 0; i < 400; i++) pfasLuftSkridt(1/60);
          const g = CanvasRenderingContext2D.prototype, arc = g.arc, fill = g.fill, ft = g.fillText, C = [], T = []; let sidste = null;
          g.arc = function(x, y, r){ sidste = [x, y, r]; return arc.apply(this, arguments); }; g.fill = function(){ if(sidste && this.fillStyle === GULD) C.push(sidste); sidste = null; return fill.apply(this, arguments); }; g.fillText = function(x){ T.push(x); return ft.apply(this, arguments); };
          pfasLuftTegn(); g.arc = arc; g.fill = fill; g.fillText = ft;
          return {s:L.s, n:C.length, ude:C.filter(c => c[0] < 0 || c[0] > L.B || c[1] < -3 || c[1] > L.H).length, midt:C.reduce((a, c) => a + c[0], 0)/C.length/L.B, T, aria:document.getElementById('pfasLuft').getAttribute('aria-label')}; }, GULD);
        const navn = km + ', trin ' + (trin + 1) + ': ';
        t.lig([m.s, m.n], [trin, trin === 3 ? n : 100], navn + 'antallet af CF₃-grupper i landskabet'); t.sand(m.ude === 0, navn + 'alle er inde i billedet (' + m.ude + ')');
        t.sand(Math.abs(m.midt - (trin + .5)/4) < (trin ? .06 : .1), navn + 'molekylerne er over trinets knap (' + m.midt.toFixed(2) + ')');
        t.lig(m.T.some(x => tfa.test(x)), trin === 3, navn + 'udbyttet står i billedet på trin 4 og ikke før (' + m.T + ')'); t.lig(/bliver til TFA/.test(m.aria), trin === 3, navn + 'skærmlæseren får det heller ikke før');
        t.lig((await flise()).replace(/\s/g, ' '), trin === 3 ? flisen : 'se trin 4', navn + 'flisen røber ikke svaret på gættet før trin 4');
      } }
    await A.mus(page, '#pfasVejTrin [data-trin="0"]'); t.lig((await flise()).replace(/\s/g, ' '), 'ca. 78–220 g', 'når molekylet er fulgt til ende, bliver tallet stående');
    await page.waitForTimeout(80); const a = await page.evaluate(() => PFAS_LUFT.raf > 0); await A.vis(page, ['pfas', 'regler']); await page.waitForTimeout(120); t.lig([a, await page.evaluate(() => PFAS_LUFT.raf)], [true, 0], 'landskabet bevæger sig kun, når det kan ses');
    A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- de 100 molekyler, borekernerne, regnen og flaskerne mod egne tal ---------- */
  const tal = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 680); await A.vis(page, ['pfas', 'regn']); const sted = () => page.evaluate(() => ['#pfasRegnRk1', '#pfasRegnRk2', '#pfasRegnKg', '#pfasRegnHurtig'].map(q => Math.round(document.querySelector(q).getBoundingClientRect().top))), s0 = await sted();
    for(const kode of ['R1234yf', 'R1234ze(E)', 'R134a', 'R32', 'R290', 'R744', ...Object.keys(BLAND)]){
      const K = Object.entries(BLAND[kode] || {[kode]:100}), mol = K.map(([k, w]) => w/M[k]), alt = mol.reduce((x, y) => x + y), S = j => K.reduce((s, [k], i) => s + mol[i]/alt*100*UDB[k][j], 0), best = K.every(([k]) => UDB[k][1] !== null);
      await A.mus(page, ':is(#pfasRegnRk1,#pfasRegnRk2) [data-km="' + kode + '"]');
      const m = await page.evaluate(() => { const h = document.getElementById('pfasAf100'), n = q => h.querySelectorAll('circle' + q).length; return {n:n(''), tfa:n('.tfa'), maaske:n('.maaske'), tekst:h.querySelector('p').innerText, dele:[...h.querySelectorAll('li')].map(e => e.innerText)}; });
      const lo = Math.round(S(0)), hi = Math.round(S(2)), vis = Math.round(best ? S(1) : S(0));
      t.lig([m.n, m.tfa, m.tfa + m.maaske], [100, vis, Math.max(hi, vis)], kode + ': antal molekyler, der bliver til TFA, og måske gør det');
      t.sand(m.tekst.startsWith(hi === 0 ? '0 af 100' : best ? 'ca. ' + vis + ' af 100' : lo + '–' + hi + ' af 100') && (hi === lo || m.tekst.includes(lo + '–' + hi)), kode + ': teksten siger det samme (' + m.tekst + ')');
      if(K.length > 1) t.sand(K.every(([k], i) => { const d = m.dele.find(x => x.startsWith(k + ':')); return d && Math.abs(+d.split(': ')[1] - mol[i]/alt*100) < 1; }), kode + ': delene er regnet om til molekyler (' + m.dele.join(', ') + ')');
      t.lig(await sted(), s0, kode + ': knapperne og feltet bliver stående');
    }
    await A.vis(page, ['pfas', 'vand']); await page.waitForTimeout(80);
    const ark = await page.evaluate(GULD => { const cv = document.getElementById('pfasArkiv'), g = CanvasRenderingContext2D.prototype, arc = g.arc, fill = g.fill, P = []; let s = null; g.arc = function(x, y, r){ s = [x, y, r]; return arc.apply(this, arguments); }; g.fill = function(){ if(s && this.fillStyle === GULD) P.push(s); s = null; return fill.apply(this, arguments); }; pfasTegnArkiv(); g.arc = arc; g.fill = fill;
      const B = cv.clientWidth, H = cv.clientHeight, felt = f => [0, 1, 2, 3, 4, 5].map(i => P.filter(p => Math.floor(p[0]/B*6) === i && f(p[1])).length), li = [...document.querySelectorAll('.pfas-tid li')].map(e => { const r = e.getBoundingClientRect(), c = cv.getBoundingClientRect(); return Math.round(((r.left + r.right)/2 - c.left)/c.width*600)/100; }); return {vand:felt(y => y < H/2), is:felt(y => y > H/2), li}; }, GULD);
    t.sand(ark.vand[0] === 0 && ark.vand.every((n, i) => !i || n > ark.vand[i-1]), 'borekernen med grundvand: ingen TFA før 1960 og mere og mere siden (' + ark.vand + ')'); t.sand(ark.is[0] + ark.is[1] === 0 && ark.is[3] > 3*ark.is[2] && ark.is[5] > ark.is[4] && ark.is[4] > ark.is[3], 'iskernen: stiger fra omkring 1990 (' + ark.is + ')');
    t.sand(ark.li.every((x, i) => Math.abs(x - i - .5) < .12), 'hvert punkt på listen står under sit felt (' + ark.li + ')');
    /* TFA og eddikesyre */
    const mol = () => page.evaluate(() => [[...document.querySelectorAll('#pfasTfaMol text')].map(e => e.textContent).sort().join(''), document.querySelectorAll('#pfasTfaMol .pfas-traek').length, document.querySelectorAll('#pfasTfaMol line[stroke-dasharray]').length, document.querySelectorAll('#pfasTfaMol rect').length]);
    t.lig(await mol(), ['CCFFFHOO', 2, 1, 1], 'TFA: atomerne, pilene mod CF₃, det løse H og den gule ramme'); await A.mus(page, '#pfasTfaByt'); t.lig(await mol(), ['CCHHHHOO', 0, 0, 0], 'eddikesyre: tre H i stedet for F, og ingen pile');
    await A.vis(page, ['pfas', 'kilde']); const ses = () => page.evaluate(() => document.getElementById('pfasHvemFig').getClientRects().length); const foer = await ses(); for(const [n, a] of [[0, 'land'], [1, 'ngo'], [2, 'ind']]) await A.mus(page, '[data-hi="' + n + '"] [data-afs="' + a + '"]');
    t.lig([foer, await ses(), await page.evaluate(GULD => { const p = [...document.querySelectorAll('#pfasHvemFig figure:first-child path')].slice(1); return [p.length, p.filter(e => e.getAttribute('fill') === GULD).length]; }, GULD)], [0, 1, [100, 48]], 'målingerne vises først, når de tre udsagn er placeret: 48 af 100 dråber fra HFO\'er');
    await A.vis(page, ['pfas', 'krop']); for(const kg of [50, 70, 100]) for(const [k, ug] of [['g1', 2], ['dk', 18], ['de', 120], ['vin', 16.5]]){ await page.evaluate(([kg, k]) => { document.querySelector('#pfasAdiVaegt [data-kg="' + kg + '"]').click(); document.querySelector('#pfasAdiDrik [data-drik="' + k + '"]').click(); }, [kg, k]);
      const f = await page.evaluate(() => { const cv = document.getElementById('pfasFlasker'), g = CanvasRenderingContext2D.prototype, c = g.closePath, l = g.lineTo, gem = [c, l, g.quadraticCurveTo]; let n = 0, X = 0, Y = 0; g.closePath = function(){ n++; return c.apply(this, arguments); }; g.lineTo = function(x, y){ X = Math.max(X, x); Y = Math.max(Y, y); return l.apply(this, arguments); }; pfasTegnFlasker(); g.closePath = gem[0]; g.lineTo = gem[1]; return {n, ud:X > cv.clientWidth || Y > cv.clientHeight, txt:document.getElementById('pfasFlaskeTxt').innerText, liter:(document.getElementById('pfasAdiUd').innerText.match(/ca\. ([\d.]+)\s+liter/) || [])[1]}; });
      const n = Math.round(14*kg/ug); t.sand(f.n === n && !f.ud && f.txt.includes('ca. ' + n.toLocaleString('da-DK') + (k === 'vin' ? ' glas' : ' flasker')), kg + ' kg, ' + k + ': ' + n + (k === 'vin' ? ' glas' : ' flasker') + ' til ADI (' + [f.n, f.ud, f.txt] + ')'); if(k !== 'vin') t.sand(Math.abs(+f.liter.replace('.', '') - 2*n) <= 1, kg + ' kg, ' + k + ': flaskerne passer med literne (' + f.liter + ')'); }
    /* »Se mere« fører hen til svaret */
    for(const [id, kasse, afsnit, svar] of [['d1', 'd', 'hvad', /mindst to F/], ['d2', 'd', 'regn', /Lækage-regneren/], ['d3', 'd', 'vand', /Før 1960/i], ['u1', 'u', 'krop', /Fare eller risiko/], ['u3', 'u', 'kilde', /naturlig TFA i havet/], ['n1', 'n', 'luft', /lav GWP/], ['n2', 'n', 'kilde', /naturlig TFA i havet/], ['n3', 'n', 'luft', /blå ring/]]){
      await A.vis(page, ['pfas', 'tjek']); await page.evaluate(([id, k]) => { document.querySelector('[data-dom="' + id + '"]').click(); document.querySelector('.pfas-stempel.' + k + '[data-bunke]').click(); document.querySelector('#pfasDomFb .btn').click(); }, [id, kasse]);
      const q = await page.evaluate(k => { const e = document.getElementById('ufp-pfas-' + k); return e.getClientRects().length ? e.innerText : ''; }, afsnit); t.sand(svar.test(q), '»Se mere« ved ' + id + ' åbner det afsnit, hvor svaret står (' + afsnit + ')'); }
    A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- molekylerne som kugler ---------- */
  const kugler = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 680); await A.vis(page, ['pfas', 'hvad']);
    const R = await page.evaluate(() => { const ud = [], se = (navn, rod) => rod.querySelectorAll('.pfas-mol svg').forEach((v, i) => { const vb = v.getAttribute('viewBox').split(' ').map(Number), at = [...v.querySelectorAll('.pfas-atom')].map(g => { const c = g.querySelector('circle'); return {el:g.querySelector('text').textContent, x:+c.getAttribute('cx'), y:+c.getAttribute('cy'), r:+c.getAttribute('r')}; }), ram = [...v.querySelectorAll('rect')].map(r => ['x', 'y', 'width', 'height'].map(k => +r.getAttribute(k)));
        let taet = 99; at.forEach((a, n) => at.slice(n + 1).forEach(c => { taet = Math.min(taet, Math.hypot(a.x - c.x, a.y - c.y) - a.r - c.r); }));
        const i2 = r => at.filter(a => a.x > r[0] && a.x < r[0] + r[2] && a.y > r[1] && a.y < r[1] + r[3]).map(a => a.el).sort().join(''), ring = [...v.querySelectorAll(':scope > circle')].map(c => (at.find(a => Math.hypot(a.x - c.getAttribute('cx'), a.y - c.getAttribute('cy')) < 1 && +c.getAttribute('r') > a.r + 2) || {}).el);
        ud.push({navn:navn + ' ' + i, taet, ude:at.some(a => a.x - a.r < vb[0] || a.x + a.r > vb[0] + vb[2] || a.y - a.r < vb[1] || a.y + a.r > vb[1] + vb[3]), ram:ram.map(i2), ring}); });
      PFAS_TJEK.forEach(s => { pfasTjekValg = s.r; pfasTjekSvar.set(s.r, {valgt:s.pfas, foersteOk:true}); pfasTegnTjek(); se('tjek ' + s.r, document.getElementById('pfasTjekMol')); });
      Object.keys(PFAS_VEJ).forEach(km => PFAS_VEJ[km].forEach((_, i) => { pfasVejKm = km; pfasVejTrin = i; pfasTegnVej(); se(km + ' trin ' + (i + 1), document.getElementById('pfasVejScene')); })); return ud; });
    t.lig(R.filter(r => r.taet < 4 || r.ude).map(r => r.navn), [], 'ingen kugler rører hinanden eller er skåret af (' + R.length + ' tegninger)'); t.lig(R.filter(r => r.ram.some(x => x !== 'CFFF')).map(r => r.navn + ' ' + r.ram), [], 'den gule ramme har netop CF₃ i sig');
    const ring = n => (R.find(r => r.navn === n) || {}).ring; t.lig([ring('R1234yf trin 1 0'), ring('R1234yf trin 4 0'), ring('R1234yf trin 4 1'), ring('R1234ze(E) trin 1 0'), ring('R1234ze(E) trin 4 0'), ring('R134a trin 1 0')], [['F'], ['F'], ['O'], ['H'], ['H'], []], 'den blå ring er om naboatomet hele vejen: F → F → O og H → H');
    t.lig([ring('tjek R32 0'), ring('tjek R23 0'), ring('tjek R134a 0')], [['H', 'H'], ['H'], []], 'de H, der bryder reglen, har en grå ring'); A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- det, der hører sammen, er på skærmen samtidig ---------- */
  const skaerm = async ([w, h]) => {
    const {page, ctx, fejl} = await A.aaben(b, w, h), hv = w + '×' + h + ': ', B = q => page.evaluate(q => Math.round(document.querySelector(q).getBoundingClientRect().bottom), q);
    t.lig((await A.faner(page)).filter(f => f[0] === 'pfas').map(f => f[1]), AFSNIT, hv + 'otte afsnit'); await A.vis(page, ['pfas', 'luft']); await page.waitForTimeout(150);
    t.lig(await page.evaluate(() => new Set([...document.querySelectorAll('#ufr-pfas .uf-knap')].map(e => Math.round(e.getBoundingClientRect().top))).size), 1, hv + 'afsnittene står på én linje');
    const L = await page.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(), ud = [], sted = new Set(), rul = []; pfasVejKm = 'R1234yf'; Object.keys(PFAS_VEJ).forEach(km => [0, 1, 2, 3].forEach(i => { pfasVejKm = km; pfasVejTrin = i; pfasTegnVej(); const T = document.querySelector('#pfasVejTekst > .on').getBoundingClientRect(), s = document.getElementById('pfasVejScene');
        ud.push(Math.max(r('#pfasVejScene').bottom, T.bottom)); if(s.scrollWidth > s.clientWidth + 1 || s.scrollHeight > s.clientHeight + 1) rul.push(km + (i + 1)); sted.add(['#pfasVejKm', '#pfasVejTrin .pfas-trinnav', '#pfasLuft', '#pfasVejTrin [data-trin="3"]', '#pfasVejScene', '#pfasVejStat'].map(q => Math.round(r(q).top) + '/' + Math.round(r(q).height)).join(' ')); })); return {bund:Math.round(Math.max(...ud)), sted:[...sted], rul, stat:Math.round(r('#pfasVejStat').bottom), gaet:Math.round(r('#gaet-pfasyf .gaet-svar button:last-child').bottom), luft:r('#pfasLuft').height}; });
    t.sand(L.bund <= h && L.gaet <= h && L.luft >= 66, hv + 'gættet, landskabet, molekylerne og teksten er på skærmen på alle trin (' + [L.bund, L.gaet, L.luft] + ')'); t.sand(L.stat <= h + (h < 660 ? 45 : 4), hv + 'levetid, GWP og TFA kan ses (' + L.stat + ')'); t.lig(L.sted.length, 1, hv + 'intet flytter sig fra trin til trin (' + L.sted.join(' | ') + ')'); t.lig(L.rul, [], hv + 'molekylerne er ikke skåret af');
    await A.vis(page, ['pfas', 'regn']); t.sand(await B('#pfasAf100') <= h && await B('#pfasRegnUd') <= h && await B('#pfasRegnKg') <= h, hv + 'regneren: valg, molekyler og resultat er på skærmen (' + [await B('#pfasAf100'), await B('#pfasRegnUd')] + ')');
    await A.vis(page, ['pfas', 'vand']); await page.waitForTimeout(60); t.sand(await B('#pfasArkiv') <= h, hv + 'Mød TFA: molekylet og borekernerne er på skærmen (' + await B('#pfasArkiv') + ')');
    await A.vis(page, ['pfas', 'krop']); await page.waitForTimeout(60); t.sand(await B('#pfasFlasker') <= h && await B('#gaet-pfaskrop') <= h, hv + 'gættet, ADI og flaskerne er på skærmen (' + [await B('#pfasFlasker'), await B('#gaet-pfaskrop')] + ')');
    await A.vis(page, ['pfas', 'kilde']); t.sand(await B('#pfasHvem') <= h, hv + 'de tre udsagn er på skærmen'); await A.vis(page, ['pfas', 'regler']); t.sand(await B('#pfasMyte') <= h, hv + 'myte eller fakta er på skærmen');
    await A.vis(page, ['pfas', 'tjek']); t.sand(await B('#pfasDomKasser') <= h && (h < 680 || await page.evaluate(() => document.getElementById('pfasDomFb').getBoundingClientRect().top + 40 <= innerHeight)), hv + 'påstandene, de fire stempler og starten på svaret er på skærmen (' + [await B('#pfasDomKasser'), await B('#pfasDomFb')] + ')');
    A.ingenFejl(t, fejl); await ctx.close();
  };
  const andet = async () => {
    const m = await A.aaben(b, 390, 844, {ctx:{isMobile:true, hasTouch:true}}); for(const a of AFSNIT){ await A.vis(m.page, ['pfas', a]); await m.page.waitForTimeout(60); t.lig(await m.page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, '390 px, ' + a + ': ingen vandret rulning'); }
    A.ingenFejl(t, m.fejl); await m.ctx.close();
    const r = await A.aaben(b, 1366, 680, {ctx:{reducedMotion:'reduce'}}); await A.vis(r.page, ['pfas', 'luft']); await A.mus(r.page, '#pfasVejTrin [data-trin="3"]'); t.lig(await r.page.evaluate(() => [PFAS_LUFT.s, PFAS_LUFT.raf]), [3, 0], 'reducer bevægelse: landskabet hopper til trinet og står stille'); A.ingenFejl(t, r.fejl); await r.ctx.close();
  };

  await Promise.all([rejse(), tal(), kugler(), andet()]); await Promise.all(SKAERME.map(skaerm));
  await b.close(); t.slut();
})();
