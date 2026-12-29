/* Test 22: Ionbinding.
   Elektroner og ladninger går op i alle tegninger, størrelserne er i rigtig målestok, filmen venter på gættet og
   kan standses ved hvert trin, det hele er på skærmen samtidig, og opgaverne hjælper uden at røbe svaret. */
const A = require('./app.cjs');
const SKAERME = [[1366, 680], [1536, 730], [1920, 950], [1280, 640]];
/* tabelværdier: ionernes radius i pm (Shannon, 6 naboer), ladning og antal protoner */
const ION = {Li:[76, 1, 3], Na:[102, 1, 11], K:[138, 1, 19], Mg:[72, 2, 12], Ca:[100, 2, 20], Al:[54, 3, 13], O:[140, -2, 8], F:[133, -1, 9], S:[184, -2, 16], Cl:[181, -1, 17]};
const YDERST = {Li:1, Na:1, K:1, Mg:2, Ca:2, Al:3, O:6, S:6, F:7, Cl:7};
/* det, der ville røbe svaret på »Gæt først« */
const ROEBER = /afgive|optage|giver slip|overfør|tager imod|flytte|mangler|\bion(er|en)?\b/i;

(async () => {
  const t = A.test('22 ionbinding'), b = await A.browser();

  /* ---------- elektronerne og ladningerne tælles i selve tegningerne ---------- */
  const regnskab = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 768); await A.vis(page, ['salt', 'ion']);
    const r = await page.evaluate(() => {
      const lav = html => { const d = document.createElement('div'); d.innerHTML = html; return d.firstChild; };
      /* tegningen uden forklaringen nederst: krydsene er metallets, prikkerne ikke-metallets */
      const tael = (svg, bund = 24) => { const lad = [...svg.querySelectorAll('text')].map(e => ({t:e.textContent, x:+e.getAttribute('x'), y:+e.getAttribute('y')})), H = +svg.getAttribute('viewBox').split(' ')[3];
        const kryds = [...svg.querySelectorAll('path')].filter(e => /^M\S+ \S+L\S+ \S+M/.test(e.getAttribute('d'))).map(e => +e.getAttribute('d').match(/-?[\d.]+/g)[1]);
        const prik = [...svg.querySelectorAll('circle')].filter(e => +e.getAttribute('r') < 5 && e.getAttribute('fill') !== 'none').map(e => +e.getAttribute('cy'));
        return {kryds:kryds.filter(y => y < H - bund).length, prik:prik.filter(y => y < H - bund).length, lad}; };
      const q = s => { const m = s.match(/^(\d?)([+−])$/); return m ? (m[2] === '+' ? 1 : -1) * (+m[1] || 1) : null; };
      return IB_SALT.map(s => {
        const P = tael(lav(ibPrikSVG(s))), S = tael(lav(ibSkalSVG(s))), svg = lav(ibSkalSVG(s, {klik:true, tael:1})), ring = svg.querySelector('.kb-taelring'), R = ['cx', 'cy', 'r'].map(k => +ring.getAttribute(k));
        const ioner = P.lad.filter(l => q(l.t) != null).map(l => ({q:q(l.t), k:Math.round(l.x / 108), r:Math.round(l.y / 92)}));
        return {id:s.id, m:s.m, x:s.x, nm:s.nm, nx:s.nx, prik:[P.kryds, P.prik], skal:[S.kryds, S.prik], sum:ioner.reduce((a, i) => a + i.q, 0), n:ioner.length,
          ens:ioner.some(a => ioner.some(c => a !== c && Math.abs(a.k - c.k) + Math.abs(a.r - c.r) === 1 && a.q * c.q > 0)), hel:R[0] - R[2] >= 0 && R[1] - R[2] >= 0 && R[0] + R[2] <= 340,
          q:[ibQ(s.m), ibQ(s.x)], regn:ibRegn(s), foer:IB_PAR[s.id] ? (v => [v.kryds, v.prik])(tael(lav(ibReaktionSVG(IB_PAR[s.id], false)), 0)) : null, efter:IB_PAR[s.id] ? (v => [v.kryds, v.prik])(tael(lav(ibReaktionSVG(IB_PAR[s.id], true)), 0)) : null};
      });
    });
    t.lig(r.length, 12, 'tolv salte');
    r.forEach(s => {
      const flyt = s.nm * YDERST[s.m], [qm, qx] = [ION[s.m][1], ION[s.x][1]];
      t.lig(s.q, [qm, qx], s.id + ': ladningerne'); t.lig(s.nm * qm + s.nx * qx, 0, s.id + ': formlen er neutral');
      const led = (n, q) => n + ' · (' + (q > 0 ? '+' : '−') + Math.abs(q) + ')'; t.lig(s.regn, led(s.nm, qm) + ' + ' + led(s.nx, qx) + ' = 0', s.id + ': regnestykket for ladningerne');
      t.lig(s.prik, [flyt, s.nx * YDERST[s.x]], s.id + ': elektronprikmodellen har metallets ' + flyt + ' og alle ikke-metallets egne'); t.lig(s.prik[0] + s.prik[1], 8 * s.nx, s.id + ': hver negativ ion har 8');
      t.lig([s.sum, s.n, s.ens], [0, s.nm + s.nx, false], s.id + ': ladningerne på tegningen går op i nul, og to ens står aldrig op ad hinanden');
      t.lig(s.skal, [ION[s.m][2] - qm - qx, ION[s.x][2]], s.id + ': skalmodellen har alle elektroner'); t.sand(s.hel, s.id + ': ringen i skalmodellen er hel');
      if(s.foer){ t.lig(s.foer, [YDERST[s.m], YDERST[s.x]], s.id + ': reaktionen før: hvert atoms egne elektroner'); t.lig(s.efter, [YDERST[s.m] + flyt, YDERST[s.x] * (1 + s.nx)], s.id + ': reaktionen efter: ' + flyt + ' er flyttet'); }
    });

    /* størrelserne på lærredet til højre er de rigtige, og teksterne går ikke ud over kanten eller ind over hinanden */
    const maal = await page.evaluate(() => {
      const ud = {radier:{}, tekst:[], nabo:{}}; ib.playing = false; gaetSvaret.ionb = 1;
      const Prik = window.kbPrik, Txt = window.kbTxt, c1 = document.getElementById('ib_cv').getContext('2d'), c2 = document.getElementById('ib_cvG').getContext('2d'); let kugler = [], tx = [];
      window.kbPrik = function(c, x, y, r, f){ if(c === c2) kugler.push({x, y, r, f, a:c.globalAlpha}); return Prik.apply(this, arguments); };
      window.kbTxt = function(c, x, y, s, o){ if(s) tx.push({c:c === c1 ? 1 : 2, x, y, s, st:(o || {}).size || 12, al:(o || {}).align || 'center', w:0, o}); return Txt.apply(this, arguments); };
      for(const id of IB_PAR_ORDEN) for(const f of [0.1, 0.17, 0.42, 0.46, 0.55, 0.62, 0.8, 1]){
        ib.par = id; ib.fase = ''; ib.t = f * IB_T; kugler = []; tx = []; ibTegnAlt(); const P = IB_PAR[id];
        if(f === 0.1) ud.radier[id + '0'] = kugler.slice(0, P.nm + P.nx).map(k => k.r); if(f === 0.42) ud.radier[id + '1'] = kugler.filter(k => k.f === ION_POS || k.f === ION_NEG).map(k => k.r);
        if(f === 0.62) ud.nabo[id] = kugler.filter(k => k.f === ION_POS || k.f === ION_NEG).map(k => [k.x, k.r]);
        /* kun billedets egne linjer — bogstaverne i kuglerne og skallerne måles ikke */
        const L = tx.filter(l => l.s.length > 5).map(l => { const c = l.c === 1 ? c1 : c2; c.save(); c.font = (l.o.weight || 500) + ' ' + l.st + 'px system-ui, Segoe UI, sans-serif'; const w = c.measureText(l.s).width; c.restore(); const v = l.al === 'center' ? l.x - w / 2 : l.al === 'right' ? l.x - w : l.x; return Object.assign(l, {v, h:v + w}); });
        L.forEach(l => { if(l.v < 4 || l.h > 716) ud.tekst.push(id + ' ' + f + ': ' + l.s); L.forEach(m => { if(m !== l && m.c === l.c && Math.abs(m.y - l.y) < 14 && m.v < l.h && l.v < m.h) ud.tekst.push(id + ' ' + f + ': »' + l.s + '« og »' + m.s + '«'); }); });
      }
      window.kbPrik = Prik; window.kbTxt = Txt; ud.atom = IB_ATOM_PM; ud.par = IB_PAR; return ud;
    });
    t.lig(maal.tekst.slice(0, 4), [], 'teksterne i filmen holder sig på billedet og går ikke ind over hinanden');
    for(const [id, P] of Object.entries(maal.par)){
      const [m0, x0] = P.nm === 1 && P.nx === 2 ? [maal.radier[id + '0'][0], maal.radier[id + '0'][1]] : P.nm === 2 ? [maal.radier[id + '0'][1], maal.radier[id + '0'][0]] : maal.radier[id + '0'];
      const [m1, x1] = P.nm === 1 && P.nx === 2 ? [maal.radier[id + '1'][0], maal.radier[id + '1'][1]] : P.nm === 2 ? [maal.radier[id + '1'][1], maal.radier[id + '1'][0]] : maal.radier[id + '1'];
      t.sand(Math.abs(m0 / x0 - maal.atom[P.m] / maal.atom[P.x]) < 0.01, id + ': atomerne har det rigtige størrelsesforhold'); t.sand(Math.abs(m1 / x1 - ION[P.m][0] / ION[P.x][0]) < 0.01, id + ': ionerne har det rigtige størrelsesforhold (' + (m1 / x1).toFixed(2) + ')');
      t.sand(m1 < m0 && x1 > x0, id + ': metallet skrumper, og ikke-metallet vokser');
      const [a, c] = maal.nabo[id]; t.sand(Math.abs(Math.abs(a[0] - c[0]) - a[1] - c[1]) < (a[1] + c[1]) * 0.05, id + ': ionerne rører hinanden, når de har trukket sig sammen');
    }
    /* 3D-gitteret: begge slags er der, og antallene passer med formlen */
    const git = await page.evaluate(() => { const d = document.createElement('div'); document.body.append(d); return IB_SALT.map(s => { const g = gitterModel(d, ibIonObj(s.m), ibIonObj(s.x), s.nm, s.nx, 200, 160, s.nm === s.nx ? 'kalot' : 'aaben'); d.innerHTML = ''; return [s.id, g.kat * s.nx === g.ani * s.nm && g.kat > 5]; }); });
    t.lig(git.filter(g => !g[1]), [], '3D-gitteret har de to ioner i formlens forhold');
    A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- filmen venter på gættet ---------- */
  const gaet = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1920, 950); await page.evaluate(() => { window.__tx = new Set(); const T = window.kbTxt; window.kbTxt = function(c, x, y, s){ window.__tx.add(String(s)); return T.apply(this, arguments); }; });
    await A.vis(page, ['salt', 'ion']); await page.evaluate(() => { const s = document.getElementById('ib_speed'); s.value = '1.6'; s.dispatchEvent(new Event('change')); document.querySelector('#ibAfsnit .nb-grid').scrollIntoView({block:'center', behavior:'instant'}); });
    await page.waitForFunction(() => !ib.playing, null, {timeout:9000}); await page.waitForTimeout(150);
    const foer = await page.evaluate(() => ({f:ib.t / IB_T, tekst:document.querySelector('#ibAfsnit .nb').innerText + ' ' + [...window.__tx].join(' ')}));
    t.sand(Math.abs(foer.f - 0.12) < 0.001, 'filmen bliver stående ved de to atomer, til der er gættet (' + foer.f + ')'); t.lig(foer.tekst.match(ROEBER), null, 'hverken tekst eller billede røber svaret før gættet'); t.sand(/Gæt øverst/.test(foer.tekst), 'der står, hvad filmen venter på');
    await page.evaluate(() => { ibVaelgPar('CaCl2'); }); await page.waitForFunction(() => !ib.playing, null, {timeout:9000}); t.sand(await page.evaluate(() => Math.abs(ib.t / IB_T - 0.12) < 0.001), 'et andet salt venter også');
    await page.evaluate(() => gaetVaelg('ionb', 0)); t.sand(await page.evaluate(() => ib.playing), 'når der er gættet, fortsætter filmen'); await page.waitForFunction(() => !ib.playing, null, {timeout:15000}); t.lig(await page.evaluate(() => ib.t / IB_T), 1, 'og bliver stående, når gitteret er færdigt');
    await page.evaluate(() => { gaetNulstil('ionb'); ibSpil(0); }); t.lig(await page.evaluate(() => [ib.stop, ib.playing]), [1, true], '»Afspil« kører hele filmen, også uden et gæt');
    A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- det hele er på skærmen ---------- */
  const film = async ([w, h]) => {
    const {page, ctx, fejl} = await A.aaben(b, w, h), hvor = w + '×' + h + ', filmen: ';
    await A.vis(page, ['salt', 'ion']); await page.evaluate(() => { document.getElementById('ib_speed').value = '1.6'; document.getElementById('ib_speed').dispatchEvent(new Event('change')); });
    if(w === 1366){
      await page.click('#ib_btnAll'); await page.waitForFunction(() => { const y = scrollY; return new Promise(o => setTimeout(() => o(scrollY === y && y > 0), 180)); }, null, {timeout:6000});
      for(const f of ['gitter', 'flyt', 'traek', 'foer']){ await A.mus(page, '#ib_trin button[data-fase="' + f + '"]'); await page.waitForFunction(() => !ib.playing, null, {timeout:9000});
        t.lig(await page.evaluate(() => [ibFaseAf(ib.t / IB_T), document.querySelector('#ib_trin [aria-current]').dataset.fase]), [f, f], hvor + 'trinet »' + f + '« bliver stående'); }
    }
    await page.evaluate(() => gaetVaelg('ionb', 1)); await page.evaluate(() => scrollBy({top:document.querySelector('#ibAfsnit .nb').getBoundingClientRect().top, behavior:'instant'})); await page.waitForTimeout(60);
    for(const par of ['NaCl', 'LiF', 'MgO', 'CaCl2', 'Na2O']) for(const f of [0.1, 0.42, 0.55, 1]){
      const r = await page.evaluate(([par, f]) => { ibVaelgPar(par); ib.playing = false; ib.t = f * IB_T; ibTegnAlt();
        const R = q => document.querySelector(q).getBoundingClientRect(); return {ned:['#ib_cv', '#ib_cvG', '#ib_legend', '#ib_cap', '#ib_forkl', '#ib_eqnote'].map(q => Math.round(R(q).bottom)), top:R('#ib_cv').top, k:R('#ibAfsnit .nb-controls').bottom, bred:Math.round(R('#ib_cv').width)}; }, [par, f]);
      t.sand(r.top >= r.k && Math.max(...r.ned) <= h + (w < 1300 ? 20 : 0), hvor + par + ' ved ' + f + ': begge billeder, forklaring og reaktion er på skærmen (' + r.ned + ')');
      if(par === 'NaCl' && f === 1) t.sand(r.bred >= 500, hvor + 'filmen er stadig stor (' + r.bred + ' px)');
    }
    await A.mus(page, '#ib_parValg button[data-par="MgO"]'); t.lig(await page.evaluate(() => [ib.par, ib.t / IB_T, ib.playing]), ['MgO', 1, false], hvor + 'et nyt salt bliver vist ved samme trin');
    await A.mus(page, '#ib_btnAll'); await page.waitForTimeout(120); t.sand(await page.evaluate(() => ib.playing && ib.t / IB_T < 0.2), hvor + '»Afspil« begynder forfra, når filmen er slut');
    for(const [salt, m] of [['CaCl2', 'prik'], ['Al2O3', 'prik'], ['CaCl2', 'skal'], ['CaCl2', 'gitter'], ['Na2O', 'ladning'], ['NaCl', 'alle'], ['Al2O3', 'alle']]){
      const r = await page.evaluate(([salt, m]) => { ibVaelgSalt(salt); ibVaelgModel(m); document.getElementById('ib_saltChips').scrollIntoView({block:'start', behavior:'instant'}); const R = e => e.getBoundingClientRect(), v = [...document.querySelectorAll('#ib_modelHost .kb-model')].map(R), kort = R(document.getElementById('ib_modelHost'));
        return {b:Math.max(...v.map(x => x.bottom)), raekker:new Set(v.map(x => Math.round(x.top))).size, n:v.length, ude:[...document.querySelectorAll('#ib_modelHost svg, #ib_modelHost canvas')].filter(e => R(e).right > kort.right + 1 || R(e).bottom > kort.bottom + 1).length}; }, [salt, m]);
      t.sand(r.b <= h && r.ude === 0 && (m !== 'alle' || (r.n === 6 && r.raekker === 2)), hvor + salt + ' som »' + m + '« er på skærmen sammen med knapperne (' + JSON.stringify(r) + ')');
    }
    await page.evaluate(() => { ibVaelgSalt('CaCl2'); ibVaelgModel('prik'); });
    await A.mus(page, '#ib_modelHost [data-kb="0"]'); const txt = () => page.evaluate(() => document.querySelector('#ib_modelHost .kb-taeltxt').textContent); t.sand(/7 egne \+ 1 fra Ca = 8/.test(await txt()), hvor + 'klik på Cl⁻: 7 egne + 1 fra Ca = 8');
    await page.evaluate(() => ibVaelgModel('skal')); await page.focus('#ib_modelHost [data-kb="0"]'); await page.keyboard.press('Enter');
    t.sand(/20 protoner i kernen og 2 \+ 8 \+ 8 = 18 elektroner. 20 − 18 = \+2, så ladningen er 2\+/.test(await txt()) && await page.evaluate(() => document.activeElement.dataset.kb === '0'), hvor + 'tastaturet: Ca²⁺ har 20 protoner og 18 elektroner');
    t.lig(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, hvor + 'ingen vandret rulning');
    A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- opgaverne ---------- */
  const opgaver = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 680); await A.vis(page, ['salt', 'ion']);
    const r = await page.evaluate(() => {
      const ud = {roeber:[], skaev:[], regn:[], typer:new Set(), n:0, tael:new Set(), skal:0}, tal = v => (v[0] === '−' ? -1 : 1) * +v.slice(1);
      for(let i = 0; i < 80; i++){ ibOpgNyRunde(); const l = ib.opg.liste; ud.typer.add(l.map(o => o.type).sort().join()); if(l[4].type !== 'flyt' || l[7].type !== 'flyt') ud.skaev.push('rækkefølge'); if(/<sub>|₂|₃/.test(l[4].spm + l[7].spm)) ud.roeber.push(l[7].spm);
        l.forEach(o => { ud.n++; if(o.type === 'flyt') return; const ret = o.svar.filter(s => s.ok), s = ibSaltAf(o.salt); if(ret.length !== 1 || new Set(o.svar.map(s => s.t)).size !== o.svar.length) ud.skaev.push(o.id + ' ' + o.svar.map(s => s.t));
          if(o.type !== 'tael' && o.type !== 'skal') return;
          const f = ret[0].t, v = o.type === 'tael' ? +o.id.split(':')[2] : 3; ud.tael.add(v); if(o.svar.length !== 4) ud.skaev.push(o.id);
          if(v === 1){ const facit = s.nx === 1 && s.nm > 1 ? s.nm : s.nx; if(+f !== facit) ud.skaev.push(o.id); if(ibSumHtml(s) !== ibSumHtml(s).replace(/<sub>/, '') && o.spm.includes(ibSumHtml(s))) ud.roeber.push(o.spm); if(/2 [A-Z]/.test(o.vis.replace(/<[^>]*>/g, ' '))) ud.roeber.push(o.vis); }
          if(v === 0 && +f !== ibQ(s.m)) ud.skaev.push(o.id); if(v === 2 && f !== ibLadTxt(ibQ(s.x))) ud.skaev.push(o.id);
          if(v === 3){ ud.skal++; const e = (o.vis.match(/r="3\.\d*"|fill="none" stroke="#3f4650"/g) || []).length; if(/elektroner om/.test(o.vis + o.spm)) ud.roeber.push(o.id); }
          o.svar.filter(x => !x.ok).forEach(x => {
            if(v === 1){ const m = x.f.match(/giver ([+−]\d+), og .* giver ([+−]\d+)\. Tilsammen er det ([+−]\d+)/); if(!m || tal(m[1]) + tal(m[2]) !== tal(m[3]) || tal(m[3]) === 0) ud.regn.push(x.f); return; }
            const navn = v === 3 ? f : v === 2 ? f : '(^|\\D)' + f + '(\\D|$)'; if(v === 0 ? new RegExp(navn).test(x.f) : v === 2 ? /ladningen|[1-7][+−]/.test(x.f.replace('hvilken ladning', '')) : x.f.includes(f)) ud.roeber.push(o.id + ': ' + x.f); }); }); }
      return {roeber:ud.roeber.slice(0, 4), skaev:ud.skaev.slice(0, 4), regn:ud.regn.slice(0, 3), typer:[...ud.typer], n:ud.n, tael:[...ud.tael].sort().join(), skal:ud.skal};
    });
    t.sand(r.n === 640 && r.tael === '0,1,2,3' && r.skal >= 80, '640 opgaver prøvet, alle fire slags spørgsmål er med'); t.lig(r.typer, ['flyt,flyt,model,skal,tael,tael,udsagn,udsagn'], 'de otte opgaver i en runde');
    t.lig(r.roeber, [], 'hverken spørgsmål, tegning eller et forkert svar røber facit'); t.lig(r.skaev, [], 'fire forskellige svar og ét rigtigt'); t.lig(r.regn, [], 'hjælpen til ladningerne regner rigtigt');

    /* flyt elektronerne: tilfældige klik på alle salte. Godkendt bliver det netop, når alle har fuld skal, og forholdet er det mindste */
    const fl = await page.evaluate(() => IB_FLYTSALT.flat().map(id => { const s = ibSaltAf(id), rng = kbRng(77), gcd = (a, b) => b ? gcd(b, a % b) : a; let galt = 0, ok = 0, n = 0, tavs = 0; ib.opg.i = 7; const tegn = window.ibOpgTegn; window.ibOpgTegn = () => {};
      for(let k = 0; k < 300; k++){ const o = ib.opg.liste[7] = ibNyFlyt([id], () => 0), klik = 4 + Math.floor(rng() * 26);
        for(let j = 0; j < klik; j++){ const v = rng(); if(v < 0.2) ibFlytAntal(rng() < 0.5 ? 0 : 1, rng() < 0.65 ? 1 : -1); else if(v < 0.9) ibFlytKlik('m', Math.floor(rng() * o.antal[0])); else ibFlytKlik('x', Math.floor(rng() * o.antal[1])); n++;
          const giv = ibRaekke(o.antal[0]).map(i => ibGivet(o, i)), faa = ibRaekke(o.antal[1]).map(j => ibFaaet(o, j)), sum = l => l.reduce((a, b) => a + b, 0);
          if(sum(giv) !== o.flyt.length || sum(faa) !== o.flyt.length || Math.max(...giv) > ibQ(s.m) || Math.max(...faa) > -ibQ(s.x)) galt++;
          const skal = giv.every(g => g === ibQ(s.m)) && faa.every(g => 8 + ibQ(s.x) + g === 8) && gcd(o.antal[0], o.antal[1]) === 1; if(skal !== ibFlytOk(s, o)) galt++; if(skal) ok++; else if(ibFlytFejl(s, o).length < 30 || ibFlytFejl(s, o).includes(ibSumTxt(s))) tavs++; } }
      window.ibOpgTegn = tegn; return {id, galt, ok, tavs}; }));
    fl.forEach(m => t.sand(m.galt === 0 && m.tavs === 0 && m.ok > 0, m.id + ': kun formel-enheden bliver godkendt, og alt andet får hjælp (' + JSON.stringify(m) + ')'));

    /* med mus og tastatur, som en elev */
    const kort = () => page.evaluate(() => { const o = ib.opg.liste[7], R = q => { const e = document.querySelector('#ib_opg ' + q); return e ? e.getBoundingClientRect().bottom : 0; }; return {klar:o.klaret, fb:(document.querySelector('#ib_opg .kb-fb') || {textContent:''}).textContent, foerste:ib.opg.foerste, loest:ib.opg.loest, ned:Math.max(R('.kb-opg-vis'), R('.kb-svar'), R('.kb-fb'), R('.kb-opg-fod')), klammer:[...document.querySelectorAll('#ib_opg svg path')].filter(e => /v68/.test(e.getAttribute('d'))).length}; });
    const start = id => page.evaluate(id => { ib.opg.i = 7; ib.opg.loest = ib.opg.foerste = 0; ib.opg.liste[7] = ibNyFlyt([id], () => 0); ibOpgTegn(); document.getElementById('ib_opg').parentElement.scrollIntoView({block:'start', behavior:'instant'}); }, id);
    const tryk = async (k, n) => { for(let i = 0; i < n; i++) await A.mus(page, '#ib_opg [data-kb="' + k + '"]'); };
    const knap = async s => { await page.evaluate(s => { const b = [...document.querySelectorAll('#ib_opg button')].find(b => b.textContent === s || b.getAttribute('aria-label') === s); if(!b) throw new Error('ingen knap: ' + s); b.dataset.proev = '1'; }, s); await A.mus(page, '#ib_opg [data-proev]'); };
    await start('MgCl2'); await knap('Tjek'); let k = await kort(); t.sand(!k.klar && /Klik på et Mg-atom/.test(k.fb), 'intet er flyttet: hjælpen siger, hvor man begynder');
    await tryk('m0', 2); k = await kort(); t.sand(/ingen ledig plads/.test(k.fb), 'MgCl₂ med ét Cl: der er ikke plads til den anden elektron'); await knap('Tjek'); k = await kort(); t.sand(!k.klar && /Mg har stadig 1 elektron på den yderste skal.*Hvilket atom mangler der\?/.test(k.fb), 'og »Tjek« peger på, at der mangler et atom');
    await knap('Ét Cl-atom mere'); await tryk('m0', 1); await knap('Tjek'); k = await kort(); t.sand(k.klar && /Mg afgiver 2 elektroner, og 2 Cl optager 1 hver\. Formel-enheden er MgCl2/.test(k.fb) && k.foerste === 0 && k.loest === 1 && k.klammer === 3 && k.ned <= 680, 'MgCl₂ løst, ionerne står i klammer, og det hele er på skærmen (' + JSON.stringify(k) + ')');
    await start('NaCl'); await knap('Ét Na-atom mere'); await knap('Ét Cl-atom mere'); await tryk('m0', 1); await tryk('m1', 1); await knap('Tjek'); k = await kort(); t.sand(!k.klar && /mindste forhold/.test(k.fb), '2 Na og 2 Cl går op, men er ikke formel-enheden');
    await start('Na2O'); await page.focus('#ib_opg [data-kb="m0"]'); await page.keyboard.press('Enter'); t.lig(await page.evaluate(() => [document.activeElement.dataset.kb, ib.opg.liste[7].flyt.length]), ['m0', 1], 'med tastaturet: elektronen flytter, og fokus bliver, hvor man er');
    await page.focus('#ib_opg [data-kb="x0"]'); await page.keyboard.press('Space'); t.lig(await page.evaluate(() => ib.opg.liste[7].flyt.length), 0, 'klik på ikke-metallet giver den tilbage'); await knap('Ét Na-atom mere'); await tryk('m0', 1); await tryk('m1', 1); await knap('Tjek'); k = await kort(); t.sand(k.klar && k.foerste === 1, 'Na₂O løst i første forsøg');
    await start('Al2O3'); for(let i = 0; i < 3; i++){ t.sand(await page.evaluate(() => ![...document.querySelectorAll('#ib_opg button')].some(b => /Vis løsningen/.test(b.textContent))), '»Vis løsningen« er ikke fremme efter ' + i + ' forsøg'); await knap('Tjek'); }
    await knap('Vis løsningen'); k = await kort(); t.sand(k.klar && k.loest === 0 && k.foerste === 0 && k.klammer === 5, '»Vis løsningen« tæller ikke som løst'); t.lig(await page.evaluate(() => ibFlytOk(ibSaltAf('Al2O3'), ib.opg.liste[7])), true, 'og den viste løsning er rigtig');
    A.ingenFejl(t, fejl); await ctx.close();
  };

  await Promise.all([regnskab(), opgaver(), gaet(), film(SKAERME[0])]); await Promise.all([film(SKAERME[1]), film(SKAERME[2]), film(SKAERME[3])]);

  /* telefon */
  { const {page, ctx, fejl} = await A.aaben(b, 390, 844, {ctx:{isMobile:true, hasTouch:true}}); await A.vis(page, ['salt', 'ion']);
    for(const m of ['prik', 'alle']) for(const id of ['CaCl2', 'Al2O3']) t.lig(await page.evaluate(([m, id]) => { ibVaelgSalt(id); ibVaelgModel(m); return document.documentElement.scrollWidth - innerWidth; }, [m, id]), 0, '390 px: ingen vandret rulning, ' + id + ' som »' + m + '«');
    t.sand(await page.evaluate(() => { ib.opg.i = 7; ib.opg.liste[7] = ibNyFlyt(['Al2O3'], () => 0); ibFlytAntal(1, 1); ibFlytAntal(1, 1); return [...document.querySelectorAll('#ib_opg .kb-plads, #ib_opg .ib-antal button')].every(e => { const r = e.getBoundingClientRect(); return r.width >= 32 && r.height >= 32 && r.left >= 0 && r.right <= innerWidth; }); }), '390 px: atomerne og knapperne kan rammes med en finger');
    A.ingenFejl(t, fejl); await ctx.close(); }
  await b.close(); t.slut();
})();
