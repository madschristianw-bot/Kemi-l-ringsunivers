/* Test 20: Atomspillet og Olie på computeren.
   Spillet: atomet, felterne, det periodiske system og »Tjek« er på skærmen samtidig i alle slags opgaver, begrundelsen
   kommer dér, hvor det periodiske system stod, og knappen bliver stående i samme spalte.
   Olie: det, man skruer på, står ved siden af det, der sker. Og en 3D-model tegnes, også når den er det første, eleven møder. */
const A = require('./app.cjs');
const SKAERME = [[1366, 680], [1536, 730], [1920, 950], [1280, 640]];
(async () => {
  const t = A.test('20 spil og olie'), b = await A.browser();

  const spil = async (w, h) => {
    const {page, ctx, fejl} = await A.aaben(b, w, h, {ctx:{reducedMotion:'reduce'}}), hvor = w + '×' + h + ', Atomspillet: ', luft = w < 1300 ? 45 : 0;
    await A.vis(page, ['build', 'spil']);
    const typer = await page.evaluate(() => { const set = {}, ud = []; for(let niv = 1; niv <= 4; niv++) for(let seed = 1; seed < 400; seed++) aspLavSpil(niv, seed).forEach((d, i) => { const k = d.t + '-' + d.vis; if(!set[k]){ set[k] = 1; ud.push({k, niv, seed, i}); } }); return ud; });
    t.sand(typer.length >= 15, hvor + typer.length + ' slags opgaver');
    const maal = () => page.evaluate(() => { const R = q => { const e = document.querySelector(q); return e && e.getClientRects().length ? e.getBoundingClientRect() : null; };
      const kn = R('#aspHandling .btn:not([hidden])'), pt = R('#aspOpg .asp-pt'), fb = R('#aspFb.show'), sv = R('#aspStage') || R('#aspVenstre .bins'), fe = R('.asp-felter'), hv = R('.asp-hvorfor');
      const ude = [...document.querySelectorAll('#aspOpg .card')].map(k => { const r = k.getBoundingClientRect(); return [...k.querySelectorAll('*')].filter(e => e.getClientRects().length && !e.closest('svg') && !e.closest('.asp-sr')).filter(e => { const q = e.getBoundingClientRect(); return q.width > 1 && (q.right > r.right + 1 || q.left < r.left - 1); }).length; }).reduce((a, c) => a + c, 0);
      return {rul:scrollY, knap:kn && kn.bottom, fri:kn && ![...document.querySelectorAll('#aspOpg .card')].some(c => { const q = c.getBoundingClientRect(); return q.left < kn.right && q.right > kn.left && q.top < kn.bottom && q.bottom > kn.top; }), knapX:kn && document.getElementById('aspHandling').getBoundingClientRect().left, pt:pt && pt.bottom, ptX:pt && pt.left, fbT:fb && fb.top, fb:fb && fb.bottom, sv:sv.bottom, svR:sv.right, feL:fe.left, feR:fe.right, fe:fe.bottom, hvL:hv.left, ude, fase:ASP.fase}; });
    /* feedbacken rulles blødt frem: mål først, når siden står stille */
    const rolig = async () => { let m = await maal(); for(let i = 0, ens = 0; i < 30 && ens < 2; i++){ await page.waitForTimeout(60); const ny = await maal(); ens = ny.rul === m.rul ? ens + 1 : 0; m = ny; } return m; };
    /* udfyld med facit — eller med ét forkert svar */
    const svar = rigtig => page.evaluate(r => { const d = ASP.liste[ASP.i], f = aspFacit(d); ASP_TYPER[d.t].felter(d).forEach((k, j) => { let v = f[k];
      if(!r && j === 0) v = (k === 'Z' ? [1, 2] : typeof v === 'number' ? [v + 1, v - 1, v + 2] : k === 'valg' ? ['neutral', 'ion'] : ['ok', 'warn', 'bad']).find(x => x !== f[k] && !(d.t === 'ion' && x === d.s.p));
      if(['p', 'n', 'e'].includes(k)) ASP.byg[k] = v; else ASP.svar[k] = k === 'A' || k === 'Q' || k === 'skal' ? String(v) : v; }); aspTegnOpg(); }, rigtig);
    const spalter = new Set(); let medPT = 0;
    for(const o of typer){
      const start = () => page.evaluate(({niv, seed, i}) => { scrollTo(0, 0); aspStart(niv, seed); while(ASP.i < i){ ASP.i++; aspNyOpgave(); } aspTegnOpg(); }, o);
      await start(); let m = await maal(); spalter.add(Math.round(m.knapX));
      t.sand(m.rul === 0 && Math.max(m.knap, m.sv, m.fe, m.pt || 0) <= h + luft, hvor + o.k + ': alt er på skærmen (' + [m.sv, m.fe, m.pt || 0, m.knap].map(Math.round) + ')');
      t.sand(m.svR <= m.feL && (m.pt ? m.feR <= m.ptX : m.feR <= m.hvL), hvor + o.k + ': atom, felter og system står side om side');
      t.sand(m.fri, hvor + o.k + ': knappen ligger ikke oven i et kort'); t.lig(m.ude, 0, hvor + o.k + ': intet stikker ud af kortene'); if(m.pt) medPT++;
      await svar(false); await page.evaluate(() => aspTjek()); m = await rolig(); spalter.add(Math.round(m.knapX));
      t.sand(m.fase === 'igen' && m.fbT >= 0 && Math.max(m.fb, m.knap) <= h, hvor + o.k + ': hjælpen og »Prøv igen« er på skærmen (' + [m.fb, m.knap].map(Math.round) + ')');
      await start(); await svar(true); await page.evaluate(() => aspTjek()); m = await rolig(); spalter.add(Math.round(m.knapX));
      t.sand(m.fase === 'rigtig' && m.fbT >= 0 && Math.max(m.fb, m.knap) <= h && m.feR <= m.hvL, hvor + o.k + ': begrundelsen og »Næste« er på skærmen (' + [m.fb, m.knap].map(Math.round) + ')');
      t.lig(m.ude, 0, hvor + o.k + ': intet stikker ud efter svaret');
    }
    t.lig(spalter.size, 1, hvor + 'knappen står i samme spalte hele tiden'); t.sand(medPT >= 2, hvor + medPT + ' opgaver med det periodiske system');
    A.ingenFejl(t, fejl); await ctx.close();
  };

  const olie = async (w, h) => {
    const {page, ctx, fejl} = await A.aaben(b, w, h), hvor = w + '×' + h + ', Olie: ', luft = w < 1300 ? 45 : 0;
    const m = (q) => page.evaluate(q => q.map(s => { const e = [...document.querySelectorAll('#view-olie ' + s)].find(x => x.getClientRects().length); if(!e) return null; const r = e.getBoundingClientRect(); return {l:r.left, r:r.right, t:r.top, b:r.bottom}; }), q);
    await A.vis(page, ['olie', 'visk']);
    let [styr, tal, graf] = await m(['.ol-vside .ol-styr', '.ol-vtal', '.ol-vgraf svg']);
    t.sand(Math.max(styr.b, tal.b, graf.b) <= h + luft, hvor + 'skyder, tal og kurve er på skærmen (' + [styr.b, tal.b, graf.b].map(Math.round) + ')');
    t.sand(styr.r <= graf.l && Math.abs(styr.t - graf.t) < 25, hvor + 'skyderne står ved siden af kurven');
    const laes = () => page.evaluate(() => ['olie', 'bland', 'fald'].map(k => document.querySelector('#olieVisk [data-v="' + k + '"]').textContent.trim()));
    const foer = await laes(); await page.evaluate(() => { const i = document.querySelector('#olieVisk input[aria-label="Temperatur i olien"]'); i.value = 80; i.dispatchEvent(new Event('input', {bubbles:true})); }); const efter = await laes();
    t.sand(foer[0] !== efter[0] && foer[1] !== efter[1], hvor + 'skyderen flytter tallene (' + foer + ' → ' + efter + ')');
    /* en advarsel må ikke skubbe tallene væk fra skyderne */
    await page.evaluate(() => { olieSaetKM('R717'); olieSaetOlie('POE'); }); const [note, tal2] = await m(['.ol-vside .ol-bl', '.ol-vtal']); t.sand(note && tal2.b <= note.t && tal2.b <= h + luft, hvor + 'tallene står over advarslen');
    await A.vis(page, ['olie', 'glas']); const [glas, sk, tael, dom] = await m(['#olieGlas', '#olieGlasT input', '#olieStatus .ol-status', '#olieDom .ol-dom']);
    t.sand(Math.max(glas.b, sk.b, dom.b) <= h + luft && tael.t >= sk.b && dom.l >= glas.r, hvor + 'beholder, skyder og dom er på skærmen (' + [glas.b, sk.b, dom.b].map(Math.round) + ')');
    t.lig(await page.evaluate(() => [Math.round(document.getElementById('olieCv').getBoundingClientRect().height) === document.getElementById('olieGlas').clientHeight, olieAnim.H === document.getElementById('olieGlas').clientHeight]), [true, true], hvor + 'tegningen har beholderens højde');
    await page.evaluate(() => { olieSaetKM('R134a'); }); await A.vis(page, ['olie', 'hydro']); const [reak, vs, niv, tx] = await m(['.ol-reak', '.ol-hyd input', '.ol-niv', '.ol-hydt']);
    t.sand(Math.max(reak.b, vs.b, niv.b) <= h + luft && reak.r <= tx.l + 1, hvor + 'reaktion, vand-skyder og niveau er på skærmen (' + [reak.b, vs.b, niv.b].map(Math.round) + ')');
    await A.vis(page, ['olie', 'mol']); const boks = await page.evaluate(() => [...document.querySelectorAll('#olieMol .ol-mol')].map(e => e.getBoundingClientRect().bottom));
    t.sand(boks.length === 2 && Math.max(...boks) <= h + luft, hvor + 'de to molekyler er på skærmen (' + boks.map(Math.round) + ')');
    t.lig(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, hvor + 'ingen vandret rulning');
    A.ingenFejl(t, fejl); await ctx.close();
  };

  /* en 3D-model tegnes, også når den er den første, eleven møder: hver side åbnes for sig */
  const TRED = [['olie', 'mol', '#olieMol .ol-vis button:nth-child(2)'], ['fridge', 'rnr', null], ['mol', 'kov', null], ['salt', 'ion', null], ['gw', 'mol', null]];
  const tred = async ([f, u, knap]) => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 768); await A.vis(page, [f, u]); if(knap) await A.mus(page, knap); await page.waitForTimeout(900);
    const r = await page.evaluate(([f, u]) => [...document.querySelectorAll('#ufp-' + f + '-' + u + ' canvas.km-cv')].filter(c => c.getClientRects().length).map(c => { c.scrollIntoView({block:'center'}); return c.getClientRects().length; }).length, [f, u]);
    await page.waitForTimeout(500);
    const tomme = await page.evaluate(([f, u]) => [...document.querySelectorAll('#ufp-' + f + '-' + u + ' canvas.km-cv')].filter(c => { const q = c.getBoundingClientRect(); if(!q.width || q.bottom < 0 || q.top > innerHeight) return false; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for(let i = 3; i < d.length; i += 4) if(d[i] > 60) return false; return true; }).length, [f, u]);
    t.lig(tomme, 0, f + '/' + u + ' åbnet som det første: ingen tomme 3D-felter (' + r + ' modeller)'); if(knap) t.lig(r, 2, f + '/' + u + ': begge modeller er der');
    A.ingenFejl(t, fejl); await ctx.close();
  };

  await Promise.all([...SKAERME.map(s => spil(...s)), (async () => { for(const s of SKAERME) await olie(...s); for(const x of TRED) await tred(x); })()]);

  /* telefon: rækkefølgen er uændret, og intet stikker ud */
  { const {page, ctx, fejl} = await A.aaben(b, 390, 844, {ctx:{isMobile:true, hasTouch:true}});
    for(const u of ['mol', 'glas', 'visk', 'hydro']){ await A.vis(page, ['olie', u]); t.lig(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, '390 px: ingen vandret rulning i olie/' + u); }
    t.lig(await page.evaluate(() => { visUnderfane('olie', 'visk'); const y = q => document.querySelector('#olieVisk ' + q).getBoundingClientRect().top; return y('.ol-styr') < y('.ol-vtal') && y('.ol-vtal') < y('.ol-vgraf'); }), true, '390 px: skydere, tal og så kurven');
    A.ingenFejl(t, fejl); await ctx.close(); }
  await b.close(); t.slut();
})();
