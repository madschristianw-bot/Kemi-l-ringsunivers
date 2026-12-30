/* Test 31: Farlige gasser ved lodning og svejsning. Facit står her: hvilken gas der opstår ved hvert arbejde, reaktionsskemaet,
   grænseværdierne (bekendtgørelse nr. 1129 af 01/12/2026, bilag 2), hvor den rammer i kroppen, og hvornår det kan mærkes. */
const A = require('./app.cjs');
const SKAERME = [[1366, 680], [1536, 730], [1920, 950], [1280, 640]];
/* [gassen, skemaerne i teksten, molekylerne før og efter på tegningen, ppm, hvor, hvornår] */
const JOB = {
  tig:['O3', ['3 O₂ → 2 O₃'], {O2:3}, {O3:2}, .1, 'I lungen', /med det samme/],
  flamme:['NO2', ['N₂ + O₂ → 2 NO', '2 NO + O₂ → 2 NO₂'], {N2:1, O2:2}, {NO2:2}, .5, 'I lungen', /efter 4–8 timer/],
  mag:['CO', ['2 CO₂ → 2 CO + O₂'], {CO2:2}, {CO:2, O2:1}, 20, 'I blodet', /ca\. halvdelen/],
  r32:['HF', ['CH₂F₂ + O₂ → CO₂ + 2 HF'], {CF2H2:1, O2:1}, {CO2:1, FH:2}, 1.8, 'I lungen', /med det samme/],
  affedt:['COCl2', ['C₂Cl₄ + O₂ → 2 COCl₂'], {C2Cl4:1, O2:1}, {CCl2O:2}, .02, 'I lungen', /op til et døgn/],
  baggas:['ilt', [], null, null, null, 'I blodet', /uden varsel/]};
const GAS = ['O3', 'NO2', 'CO', 'HF', 'COCl2', 'ilt'];
/* forkerte svar, der er halvt rigtige i virkeligheden: de skal have deres egen forklaring og ikke bare et nej */
const HALVT = [['tig', 'NO2', /Lidt NO₂ kommer der også/], ['flamme', 'CO', /for lidt oxygen laver CO/], ['mag', 'O3', /også lidt ozon/], ['mag', 'NO2', /Lidt NO₂/], ['r32', 'CO', /Lidt CO/], ['r32', 'NO2', /også lidt NO₂/], ['affedt', 'O3', /også ozon/], ['affedt', 'CO', /Lidt CO/], ['affedt', 'NO2', /Lidt NO₂/]];
const SUB = '₀₁₂₃₄₅₆₇₈₉';
const atomer = led => { const m = led.trim().match(/^(\d*)\s*(.+)$/), n = m[1] ? +m[1] : 1, ud = {}; for(const q of m[2].matchAll(/([A-Z][a-z]?)([₀-₉]*)/g)) ud[q[1]] = (ud[q[1]] || 0) + n*(q[2] ? +[...q[2]].map(c => SUB.indexOf(c)).join('') : 1); return ud; };
const stemmer = r => { const [v, h] = r.split('→').map(q => q.split(' + ').map(atomer).reduce((a, b) => { for(const k in b) a[k] = (a[k] || 0) + b[k]; return a; }, {})); return Object.keys({...v, ...h}).every(k => v[k] === h[k]); };

const LAES = t => { const s = LOD.sc.lodGasCv, foer = {t:s.t, koer:s.koer}; if(t !== null){ s.t = t; s.koer = false; } const g = CanvasRenderingContext2D.prototype, ft = g.fillText, T = []; g.fillText = function(q){ T.push(String(q)); return ft.apply(this, arguments); }; lodTegn('lodGasCv'); g.fillText = ft; Object.assign(s, foer); return T; };
/* de store atomer i forstørrelsen, samlet til molekyler: to atomer hører sammen, når de er tættere end 1,5 atomradius */
const MOLEKYLER = t => { const s = LOD.sc.lodGasCv, foer = {t:s.t, koer:s.koer}, gl = window.lodAtom, gr0 = window.korrRund, P = []; let R = null; s.t = t; s.koer = false; window.korrRund = function(g, x, y, w, h, r){ if(!P.length && r === 14) R = {x, y, w, h}; return gr0.apply(this, arguments); }; window.lodAtom = function(g, x, y, r, f, el){ P.push({x, y, r, el}); return gl.apply(this, arguments); }; lodTegn('lodGasCv'); window.lodAtom = gl; window.korrRund = gr0; Object.assign(s, foer);
  const gr = P.map((p, i) => i), find = i => gr[i] === i ? i : gr[i] = find(gr[i]); P.forEach((p, i) => P.forEach((q, j) => { if(j > i && Math.hypot(p.x - q.x, p.y - q.y) < .86*(p.r + q.r)) gr[find(j)] = find(i); }));
  const ud = {}, M = {}; P.forEach((p, i) => (M[find(i)] = M[find(i)] || []).push(p.el)); Object.values(M).forEach(m => { const n = {}; m.forEach(e => { n[e] = (n[e] || 0) + 1; }); const k = Object.keys(n).sort().map(e => e + (n[e] > 1 ? n[e] : '')).join(''); ud[k] = (ud[k] || 0) + 1; });
  return {ud, ude:R ? P.filter(p => p.x - p.r < R.x || p.y - p.r < R.y || p.x + p.r > R.x + R.w || p.y + p.r > R.y + R.h).length : 'ingen ramme'}; };
/* hvor mange CO og O₂ sidder på de fire pladser i blodet? */
const PLADS = t => { const s = LOD.sc.lodGasCv, foer = {t:s.t, koer:s.koer}, N = ['lodCO', 'lodO2m'], gl = N.map(n => window[n]), ud = {lodCO:0, lodO2m:0}; s.t = t; s.koer = false; N.forEach((n, i) => { window[n] = function(g, x){ if(x > s.B*.62 && g.globalAlpha > .5) ud[n]++; return gl[i].apply(this, arguments); }; }); lodTegn('lodGasCv'); N.forEach((n, i) => { window[n] = gl[i]; }); Object.assign(s, foer); return [ud.lodCO, ud.lodO2m]; };
const txt = (page, id) => page.evaluate(id => document.getElementById(id).innerText.replace(/\s+/g, ' ').trim(), id);
const mrk = page => page.evaluate(() => document.getElementById('opgmrk-lodgas').textContent);

(async () => {
  const t = A.test('31 gasser'), b = await A.browser();

  /* ---------- de seks arbejder ---------- */
  const job = async () => {
    const {page, ctx, fejl, net} = await A.aaben(b, 1366, 680); await A.vis(page, ['lod', 'gas']); await page.waitForTimeout(80); let n = 0; const forkert = new Set();
    t.lig(await page.evaluate(() => [...document.querySelectorAll('#lodGasV button')].map(e => e.dataset.v)), Object.keys(JOB), 'de seks arbejder');
    for(const k in JOB){ const [gas, rx, foer, efter, ppm, hvor, naar] = JOB[k]; await A.mus(page, '#lodGasV [data-v="' + k + '"]'); await page.waitForTimeout(40);
      /* før svaret: kun det, der er der i forvejen */
      let T = await page.evaluate(LAES, null), u = await txt(page, 'lodGasUd'); t.sand(T.includes('Hvor rammer gassen?') && !T.includes(hvor) && !T.some(q => naar.test(q)), k + ': tegningen siger ikke noget før svaret'); t.sand(/^Her kommer/.test(u), k + ': kortet venter på svaret'); t.lig(await page.evaluate(() => document.getElementById('lodGasGo').disabled), true, k + ': »Se igen« er slukket, før der er noget at se'); t.lig(await page.evaluate(() => document.querySelectorAll('#lodGasOpg .vak-svar button').length), 6, k + ': seks svar');
      if(foer) { const m = await page.evaluate(MOLEKYLER, 0); t.lig(m.ud, foer, k + ': udgangsstofferne er tegnet'); t.lig(m.ude, 0, k + ': udgangsstofferne er ikke skåret af'); } else t.sand(T.includes('oxygen: ?'), k + ': måleren venter');
      for(const v of GAS.filter(v => v !== gas)){ await page.evaluate(v => document.querySelector('#lodGasOpg [data-v="' + v + '"]').click(), v); const s = (await txt(page, 'lodGasOpg')).split('Nej.')[1] || ''; t.sand(s.length > 25, k + ', ' + v + ': forkert, og der står hvorfor'); forkert.add(k + s); const h = HALVT.find(q => q[0] === k && q[1] === v); if(h) t.sand(h[2].test(s), k + ', ' + v + ': det halvt rigtige bliver sagt (' + s.trim().slice(0, 40) + ')'); }
      t.sand(n ? (await mrk(page)).includes(n + ' af 6') : !/løst/.test(await mrk(page)), k + ': forkerte svar tæller ikke');
      await A.mus(page, '#lodGasOpg [data-v="' + gas + '"]'); n++; u = await txt(page, 'lodGasUd'); t.sand((await txt(page, 'lodGasOpg')).includes('Rigtigt.'), k + ': ' + gas + ' er rigtigt'); t.sand((await mrk(page)).includes(n === 6 ? 'ALLE 6' : n + ' af 6'), k + ': tælleren'); t.sand(['Opstår', 'Gør', 'Grænse', 'Husk'].every(q => u.includes(q)), k + ': hvordan, hvorfor og hvad du gør');
      for(const r of rx) t.sand(u.includes(r) && stemmer(r), k + ': skemaet står der og går op: ' + r); if(ppm) t.sand(u.includes(String(ppm).replace('.', ',') + ' ppm: 1 ud af'), k + ': grænsen er ' + ppm + ' ppm');
      if(ppm){ const m = u.match(/1 ud af ([\d.,]+)( millioner)?/), tal = +m[1].replace(/\./g, '').replace(',', '.')*(m[2] ? 1e6 : 1); t.sand(Math.abs(tal*ppm/1e6 - 1) < .02, k + ': 1 ud af ' + m[1] + (m[2] || '') + ' passer med ' + ppm + ' ppm'); } else t.sand(/21 % oxygen/.test(u) && /Under 10 %/.test(u), k + ': oxygen i luften');
      if(n === 1) await page.waitForFunction(() => LOD.sc.lodGasCv.t >= LOD.sc.lodGasCv.slut, null, {timeout:30000}); else await page.evaluate(() => { const s = LOD.sc.lodGasCv; s.t = s.slut; s.koer = false; });
      if(efter){ for(const q of [4.2, 10]){ const m = await page.evaluate(MOLEKYLER, q); t.lig(m.ud, efter, k + ': det nye stof er tegnet efter ' + q + ' s'); t.lig(m.ude, 0, k + ': ingen atomer er skåret af'); } } T = await page.evaluate(LAES, 10); t.sand(T.includes(hvor) && T.some(q => naar.test(q)), k + ': tegningen viser hvor og hvornår'); }
    t.lig(await page.evaluate(PLADS, 10), [0, 1], 'brønden: der er O₂ på én plads'); await page.evaluate(() => lodGasNy('mag')); t.lig([await page.evaluate(PLADS, 3), await page.evaluate(PLADS, 10)], [[0, 4], [2, 2]], 'CO tager to af de fire pladser'); t.sand(/løst|ALLE/.test(await mrk(page)) && /Rigtigt/.test(await txt(page, 'lodGasOpg')), 'et løst arbejde bliver ved med at være løst');
    /* i brønden falder oxygenet, og det rammer 10 %, før personen besvimer */
    await page.evaluate(() => lodGasNy('baggas')); const O = []; for(const q of [0, 2, 3, 4, 5, 6, 7, 10]) O.push(+(await page.evaluate(LAES, q)).find(s => /^oxygen: \d/.test(s)).match(/\d+/)[0]); t.sand(O[0] === 21 && O.every((v, i) => !i || v <= O[i - 1]) && O[6] < 10, 'brønden: oxygenet falder fra 21 % (' + O.join(', ') + ')');
    t.lig(net, [], 'ingen netkald'); A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- næste arbejde, tastatur, gættet og teksterne ---------- */
  const tekst = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 680); await A.vis(page, ['lod', 'gas']); await page.waitForTimeout(80); const synligt = await page.evaluate(() => { const p = document.getElementById('ufp-lod-gas'), g = document.getElementById('gaet-lodgas'); g.style.display = 'none'; const x = p.innerText; g.style.display = ''; return x; }); t.sand(!/flere timer|døgn|Giftlinjen,|væske/i.test(synligt), 'teksten før gættet røber ikke svaret');
    await page.focus('#lodGasOpg [data-v="O3"]'); await page.keyboard.press('Enter'); await page.waitForTimeout(120); t.lig(await page.evaluate(() => document.activeElement.dataset.v), 'O3', 'tastatur: fokus bliver på svaret'); await page.focus('#lodGasOpg [data-naeste]'); await page.keyboard.press('Enter'); t.lig(await page.evaluate(() => [LOD.gasJob, document.activeElement.dataset.v]), ['flamme', 'O3'], 'tastatur: »Næste arbejde« går videre til det næste uløste');
    await A.rolig(page); await page.click('#gaet-lodgas .gaet-svar button:nth-child(2)'); t.sand(/rigtigt/i.test(await txt(page, 'gaet-lodgas')), 'gættet: andet svar er det rigtige'); const x = await page.evaluate(() => document.getElementById('ufp-lod-gas').textContent.replace(/\s+/g, ' '));
    for(const [p, n] of [[/82 12 12 12/, 'Giftlinjens nummer'], [/Ring 112/, 'alarmcentralen'], [/P3-filter stopper røgens partikler.*går lige igennem/, 'støvmasken stopper ikke gas'], [/hjælper ingen filtermaske/, 'ingen filtermaske ved for lidt oxygen'], [/gå aldrig selv ind/, 'gå ikke selv ind'], [/bekendtgørelse nr\. 1129 af 01\/12\/2026, bilag 2, afsnit A/, 'henvisningen til grænseværdierne'], [/ca\. 240 gange/, 'CO binder stærkere'], [/KHF₂ → KF \+ HF/, 'flusmiddel']]) t.sand(p.test(x), 'der står: ' + n); t.sand(stemmer('KHF₂ → KF + HF') && !stemmer('O₂ → O₃'), 'skemaet for flusmiddel går op, og testen kan se et, der ikke gør');
    await A.vis(page, ['lod', 'metode']); await page.evaluate(() => { document.querySelectorAll('#ufp-lod-metode details').forEach(d => { d.open = true; }); document.querySelector('#ufp-lod-metode .nyt-link').click(); }); t.sand(await page.evaluate(() => document.getElementById('ufp-lod-gas').getClientRects().length > 0), 'linket fra Svejsemetoder fører hertil'); A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- pladsen, telefon og færre bevægelser ---------- */
  const plads = async ([w, h]) => {
    const {page, ctx, fejl} = await A.aaben(b, w, h); await A.vis(page, ['lod', 'gas']); await page.waitForTimeout(100); const hvor = w + '×' + h + ': ';
    const m = await page.evaluate(() => { const r = e => e.getBoundingClientRect(); return {opg:Math.round(r(document.getElementById('lodGasOpg')).bottom), svar:Math.round(r(document.querySelector('#gaet-lodgas .gaet-svar button:last-child')).bottom), uf:new Set([...document.querySelectorAll('#ufr-lod .uf-knap')].map(e => Math.round(r(e).top))).size, rk:new Set([...document.querySelectorAll('#lodGasOpg .vak-svar button')].map(e => Math.round(r(e).top))).size}; });
    t.sand(m.opg <= h && m.svar <= h, hvor + 'opgaven og gættet er på skærmen (' + m.opg + ', ' + m.svar + ')'); t.lig([m.uf, m.rk], [1, 1], hvor + 'afsnittene og de seks svar står på hver sin linje');
    /* teksterne til højre må ikke dække hinanden */
    for(const k of ['flamme', 'mag', 'baggas']){ const d = await page.evaluate(k => { LOD.gasLoest[k] = true; lodGasNy(k); const g = CanvasRenderingContext2D.prototype, ft = g.fillText, L = []; g.fillText = function(q, x, y){ if(x > LOD.sc.lodGasCv.B*.62 && q.length > 6) L.push([q, y]); return ft.apply(this, arguments); }; lodTegn('lodGasCv'); g.fillText = ft; L.sort((a, b) => a[1] - b[1]); return Math.min(...L.slice(1).map((q, i) => q[1] - L[i][1])); }, k); t.sand(d >= 17, hvor + k + ': teksterne dækker ikke hinanden (' + Math.round(d) + ')'); }
    A.ingenFejl(t, fejl); await ctx.close();
  };
  const lille = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 390, 844, {ctx:{isMobile:true, hasTouch:true}}); await A.vis(page, ['lod', 'gas']); await page.waitForTimeout(80); for(const k in JOB){ await page.evaluate(k => { LOD.gasLoest[k] = true; lodGasNy(k); }, k); if(JOB[k][3]) t.lig((await page.evaluate(MOLEKYLER, 10)).ude, 0, 'telefon, ' + k + ': ingen atomer er skåret af'); } t.sand(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'telefon: siden kan ikke skubbes sidelæns'); A.ingenFejl(t, fejl); await ctx.close();
    const r = await A.aaben(b, 1366, 680, {ctx:{reducedMotion:'reduce'}}); await A.vis(r.page, ['lod', 'gas']); await A.mus(r.page, '#lodGasOpg [data-v="O3"]'); await r.page.waitForTimeout(150); t.lig(await r.page.evaluate(() => [LOD.raf, LOD.sc.lodGasCv.t >= LOD.sc.lodGasCv.slut]), [0, true], 'færre bevægelser: resultatet står der med det samme'); A.ingenFejl(t, r.fejl); await r.ctx.close();
  };

  await Promise.all([job(), (async () => { await tekst(); await lille(); })(), (async () => { for(const s of SKAERME) await plads(s); })()]);
  await b.close(); t.slut();
})();
