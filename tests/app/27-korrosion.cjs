/* Test 27: Oxidation og korrosion. Normalpotentialerne og ionernes ladning er skrevet af fra en tabel og
   står her, så appens egne tal bliver holdt op mod noget andet end sig selv. */
const A = require('./app.cjs');
const SKAERME = [[1366, 680], [1536, 730], [1920, 950], [1280, 640]];
const E0 = {Li:-3.04, K:-2.93, Ca:-2.87, Na:-2.71, Mg:-2.37, Al:-1.66, Zn:-.76, Cr:-.74, Fe:-.44, Ni:-.25, Sn:-.14, Pb:-.13, Cu:.34, Ag:.80, Pt:1.20, Au:1.50};
const LAD = {Li:1, K:1, Na:1, Ca:2, Mg:2, Zn:2, Fe:2, Ni:2, Sn:2, Cu:2};
const RAEK = Object.keys(E0).sort((a, b) => E0[a] - E0[b]);
/* hvad tegningen skal vise for hvert metal: huller i overfladen, brint, et lag */
const VIS = {Li:'hul brint', K:'hul brint', Na:'hul brint', Ca:'hul brint korn', Mg:'hul brint korn', Al:'film', Cr:'film', Pb:'film', Zn:'hul korn', Fe:'hul korn', Ni:'hul film', Sn:'hul film', Cu:'hul', Ag:'', Pt:'', Au:''};
const volt = u => u.toFixed(2).replace('.', ',') + ' V';

(async () => {
  const t = A.test('27 korrosion'), b = await A.browser();

  /* ---------- spændingsrækken: afstanden på skalaen er drivkraften ---------- */
  const raek = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 680); await A.vis(page, ['korr', 'raek']);
    const se = () => page.evaluate(() => { const g = document.querySelector('.korr-kraft'), P = [...g.querySelectorAll(':scope > path')].map(p => p.getAttribute('d').match(/^M([\d.]+)/)[1]*1);
      return {tekst:g.querySelector('text').textContent, bred:P[1] - P[0], el:g.querySelectorAll('circle').length, gang:g.querySelector('.korr-el') ? getComputedStyle(g.querySelector('.korr-el')).animationName : '', flise:document.querySelectorAll('.korr-res .v')[2].textContent,
        an:[...document.querySelectorAll('.korr-m.on')].map(e => [e.dataset.tast.slice(5), e.querySelector('rect').getAttribute('stroke')]).sort().join()}; });
    const maal = [];
    for(const [a, k] of [['Fe', 'Cu'], ['Zn', 'Fe'], ['Li', 'Au'], ['Al', 'Cu'], ['Cr', 'Zn'], ['Sn', 'Pb'], ['Ag', 'Au'], ['Pt', 'Au']]){
      for(const m of [a, k]) if(!(await page.evaluate(m => korrB === m, m))) await A.mus(page, '[data-tast="korr-' + m + '"]');
      const s = await se(), [u, v] = E0[a] < E0[k] ? [a, k] : [k, a], U = E0[v] - E0[u];
      t.lig([s.tekst, s.flise], [volt(U), volt(U)], a + ' og ' + k + ': spændingen på skalaen og i resultatet'); maal.push(s.bred/U);
      t.lig(s.an, [[u, '#ff9d83'], [v, '#5ad19a']].sort().join(), a + ' og ' + k + ': det uædleste er orange, det ædleste er grønt');
      if(['Ag', 'Pt', 'Au'].includes(u)) t.lig(s.el, 0, a + ' og ' + k + ': ingen elektroner løber fra et ædelt metal'); else if(U > .3) t.sand(s.el > 1 && s.gang === 'korrEl', a + ' og ' + k + ': elektronerne løber');
    }
    t.sand(Math.max(...maal)/Math.min(...maal) < 1.05, 'dobbelt så mange volt er dobbelt så langt (' + maal.map(Math.round) + ')');
    /* gættet kommer først i næste afsnit: det må ikke stå her, at vand eller ilt skal til */
    await A.mus(page, '[data-tast="korr-Fe"]'); await A.mus(page, '[data-tast="korr-Cu"]');
    t.lig((await page.evaluate(() => document.getElementById('ufp-korr-raek').innerText)).match(/elektrolyt|\bfugt|\bilt\b/i), null, 'spændingsrækken røber ikke svaret på »Gæt først« under To metaller mødes');
    A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- to metaller mødes: metallerne skiftes lige over karret ---------- */
  const par = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 680); await A.vis(page, ['korr', 'par']);
    t.lig(await page.evaluate(() => [...document.querySelectorAll('#kr_met button')].map(e => e.innerText.trim())), RAEK, 'valget over karret står i spændingsrækkens orden');
    const se = () => page.evaluate(() => ({a:[...document.querySelectorAll('#kr_met .an')].map(e => e.dataset.m), k:[...document.querySelectorAll('#kr_met .ka')].map(e => e.dataset.m), tryk:document.querySelectorAll('#kr_met [aria-pressed="true"]').length, U:document.getElementById('kr_uRead').textContent, fokus:(document.activeElement.dataset || {}).m}));
    for(const [f, g] of [['Zn', 'Fe'], ['Cu', 'Al'], ['Mg', 'Ag'], ['Pt', 'Sn']]){ const [u, v] = [f, g].sort((x, y) => E0[x] - E0[y]);
      await A.mus(page, '#kr_met [data-m="' + f + '"]'); await page.focus('#kr_met [data-m="' + g + '"]'); await page.keyboard.press('Enter'); await page.waitForTimeout(60);
      const s = await se(); t.lig([s.a, s.k, s.tryk, s.U, s.fokus], [[u], [v], 2, volt(E0[v] - E0[u]), g], f + ' og ' + g + ': rollerne, spændingen i modellen og fokus');
      await A.vis(page, ['korr', 'raek']); t.lig(await page.evaluate(() => [...document.querySelectorAll('.korr-m.on')].map(e => e.dataset.tast.slice(5)).sort()), [f, g].sort(), f + ' og ' + g + ': spændingsrækken viser de samme to'); await A.vis(page, ['korr', 'par']);
    }
    A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- metal for metal: tegningen passer med rækken, og ladningerne går op ---------- */
  const tabel = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 680); await A.vis(page, ['korr', 'tabel']);
    t.lig(await page.evaluate(() => [...document.querySelectorAll('#metalTabel .mt-r')].map(e => e.dataset.s)), RAEK, '16 metaller i spændingsrækkens orden');
    for(const s of RAEK){
      await A.mus(page, '#metalTabel [data-s="' + s + '"]');
      const m = await page.evaluate(() => { cancelAnimationFrame(MT.raf); MT.raf = 0; const ud = {maks:0, brint:0, korn:0, film:0, hul:0, gal:[], ion:0};
        const F = {}, gem = {}; for(const n of ['mtIon', 'mtOH', 'mtBoble', 'mtKorn', 'korrKugle']){ gem[n] = window[n]; window[n] = function(...a){ (F[n] = F[n] || []).push([a, a[0].globalAlpha]); return gem[n].apply(this, a); }; }
        const g = CanvasRenderingContext2D.prototype, fr = g.fillRect; g.fillRect = function(x, y, w, h){ if(h > 4 && h < 15 && w > 40 && w <= MT.B) (F.film = F.film || []).push(w); return fr.apply(this, arguments); };
        let atomer = 0; const metal = KORR_METFARVE[MT.s];
        for(let i = 0; i <= 44; i++){ MT.t = i/4; MT.ur = i/4; for(const k in F) F[k] = []; mtTegn(); const a = F.korrKugle.filter(x => x[0][5] === metal || x[0][4] === metal).length; if(!i) atomer = a; ud.hul = atomer - a;
          const ioner = (F.mtIon || []).length, oh = (F.mtOH || []).length, n = mtMetal(MT.s).n; ud.ion = Math.max(ud.ion, ioner); if(oh % n || oh > ioner*n) ud.gal.push([MT.t, ioner, oh]); ud.brint += (F.mtBoble || []).length; ud.korn = (F.mtKorn || []).length; ud.film = (F.film || []).length; if(i === 44) ud.slut = [ioner, oh]; }
        g.fillRect = fr; for(const n in gem) window[n] = gem[n];
        return Object.assign(ud, {n:mtMetal(MT.s).n, navn:document.getElementById('mtnNavn').innerText, linje:document.getElementById('mtnLinje').textContent, aria:document.getElementById('mtCv').getAttribute('aria-label'), on:[...document.querySelectorAll('#metalTabel .on')].map(e => e.dataset.s), b:Math.round(document.getElementById('mtNaer').getBoundingClientRect().bottom)}); });
      const vist = [m.hul > 0 && 'hul', m.brint > 0 && 'brint', m.film > 0 && 'film', m.korn > 0 && 'korn'].filter(Boolean).sort().join(' ');
      t.lig(vist, VIS[s].split(' ').filter(Boolean).sort().join(' '), s + ': tegningen viser det, der sker med metallet'); t.lig(m.gal, [], s + ': hver ion har enten ingen eller lige så mange OH⁻, som den har plusladninger');
      if(LAD[s] && m.ion) t.lig(m.n, LAD[s], s + ': ionens ladning'); if(m.slut[0]) t.lig(m.slut[1], m.slut[0]*m.n, s + ': når filmen er slut, går ladningerne op');
      t.lig(m.on, [s], s + ': rækken er markeret'); t.sand(m.aria.includes(m.linje) && m.linje.length > 15 && !/%/.test(m.linje), s + ': teksten under tegningen (' + m.linje + ')'); t.sand(m.b <= 680, s + ': feltet er på skærmen (' + m.b + ')');
    }
    await A.mus(page, '#metalTabel [data-s="Zn"]'); await page.waitForFunction(() => MT.t > .2, null, {timeout:20000}).catch(() => {}); const t1 = await page.evaluate(() => MT.t); await A.mus(page, '#mtnIgen'); const t2 = await page.evaluate(() => MT.t); t.sand(t1 > .2 && t2 < t1, '»Se igen« begynder forfra (' + t1 + ', ' + t2 + ')');
    await A.vis(page, ['korr', 'raek']); await page.waitForTimeout(120); t.lig(await page.evaluate(() => MT.raf), 0, 'tegningen står stille, når den ikke kan ses');
    await A.vis(page, ['korr', 'tabel']); await page.waitForTimeout(120); t.sand(await page.evaluate(() => MT.raf > 0), 'og går i gang igen');
    await A.mus(page, '#mtnModel'); t.lig(await page.evaluate(() => [korrParret()[0].s, document.getElementById('ufp-korr-par').getClientRects().length > 0]), ['Zn', true], '»Se zink i modellen« sætter zink ind som anode');
    A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- det, der hører sammen, er på skærmen samtidig ---------- */
  const plads = async ([w, h]) => {
    const {page, ctx, fejl} = await A.aaben(b, w, h), S = w + '×' + h + ', ', bund = q => page.evaluate(q => Math.round(document.querySelector(q).getBoundingClientRect().bottom), q);
    const top = () => page.evaluate(() => window.scrollTo({top:0, behavior:'instant'}));
    await A.vis(page, ['korr', 'raek']); await top(); t.sand(await bund('#korrResultat') <= h, S + 'spændingsrækken med hele resultatet (' + await bund('#korrResultat') + ')');
    await A.vis(page, ['korr', 'tabel']); await top(); t.sand(await bund('#metalTabel') <= h + 24 && await bund('#mtNaer') <= h + 10, S + 'alle 16 metaller og nærbilledet (' + await bund('#metalTabel') + ', ' + await bund('#mtNaer') + ')');
    await A.vis(page, ['korr', 'rust']); await top(); t.sand(await bund('#ufp-korr-rust .rust-koel') <= h + 20, S + 'rustforsøget med gæt og KØL (' + await bund('#ufp-korr-rust .rust-koel') + ')');
    await A.vis(page, ['korr', 'besk']); await top(); t.sand(await bund('.korr-besk') <= h + 20, S + 'de fem måder at beskytte på (' + await bund('.korr-besk') + ')');
    await A.vis(page, ['korr', 'par']); await page.waitForTimeout(80); await A.mus(page, '#kr_btnAll'); await A.rolig(page);
    const m = await page.evaluate(() => { const P = '#ufp-korr-par ', r = q => document.querySelector(P + q).getBoundingClientRect(); return {met:r('#kr_met').top, cv:[r('#kr_cvOverview').bottom, r('#kr_cvZoom').bottom], forkl:r('#kr_expPanel').bottom, alt:Math.max(r('#kr_eqPanel').bottom, r('#kr_uRead').bottom) - r('.nb-controls').top, side:r('#kr_cvOverview').right <= r('#kr_cvZoom').left && r('#kr_cvZoom').right <= r('#kr_expPanel').left}; });
    t.sand(m.met >= 0 && Math.max(...m.cv, m.forkl) <= h && m.side, S + 'efter »Afspil«: metalvalg, karret, nærbilledet og forklaringen (' + JSON.stringify(m) + ')'); t.sand(m.alt <= h, S + 'filmen med knapper, halvreaktioner og spænding kan være på én skærm (' + m.alt + ')');
    await A.vis(page, ['korr', 'galv']); await page.waitForTimeout(80); await A.mus(page, '#gv_replay'); await A.rolig(page);
    const g = await page.evaluate(() => ['#gv_cv', '#gv_panel', '#gv_rolle'].map(q => Math.round(document.querySelector(q).getBoundingClientRect().bottom))); t.sand(Math.max(...g) <= h, S + 'galvanisering: ridsen, forløbet og hvem der er anode (' + g + ')');
    for(const k of ['raek', 'par', 'case', 'galv', 'tabel', 'rust', 'besk']){ await A.vis(page, ['korr', k]); t.lig(await page.evaluate(k => { const P = document.getElementById('ufp-korr-' + k), r = P.getBoundingClientRect(); return [document.documentElement.scrollWidth <= innerWidth, [...P.querySelectorAll('button,p,h2,canvas,svg,li')].filter(e => { const q = e.getBoundingClientRect(); return q.width && !e.closest('svg svg') && q.right > r.right + 1; }).length]; }, k), [true, 0], S + k + ': intet stikker ud'); }
    A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- henvisninger, tegningerne under Beskyttelse, »reducer bevægelse« og telefon ---------- */
  const rest = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 680); await A.vis(page, ['korr', 'besk']);
    const f = await page.evaluate(() => [...document.querySelectorAll('.korr-besk>div')].map(d => { const s = d.querySelector('svg'); if(!s) return {navn:'mangler'}; const k = s.getBoundingClientRect(), T = [...s.querySelectorAll('text')].map(e => [e.textContent, e.getBoundingClientRect(), !!e.closest('.ude-ion')]);
      const oven = T.filter(x => !x[2]).flatMap((a, i, L) => L.slice(i + 1).filter(c => Math.min(a[1].right, c[1].right) - Math.max(a[1].left, c[1].left) > 1 && Math.min(a[1].bottom, c[1].bottom) - Math.max(a[1].top, c[1].top) > 2).map(c => a[0] + '/' + c[0]));
      return {navn:d.querySelector('b').textContent, alt:s.getAttribute('aria-label').length > 20, ude:T.filter(x => x[1].left < k.left || x[1].right > k.right || x[1].top < k.top || x[1].bottom > k.bottom).map(x => x[0]), oven, el:s.querySelectorAll('.ude-el').length, ion:s.querySelectorAll('.ude-ion').length}; }));
    t.lig(f.map(x => x.navn), ['Offeranode', 'Galvanisering', 'Eloxering', 'Adskillelse', 'Konstruktion'], 'fem måder med hver sin tegning'); for(const x of f) t.lig([x.alt, x.ude, x.oven], [true, [], []], x.navn + ': beskrivelse, og ingen tekster går ud over kanten eller ind over hinanden');
    t.sand(f[0].el > 5 && f[0].ion === 2 && f[3].el > 0 && f[3].ion === 0, 'offeranoden afgiver elektroner og ioner; ved isoleringen går ingen i opløsning');
    /* missionerne ligger lukket inde i appen, så henvisningerne læses i filen: spørgsmålet og det afsnit, der står ved det */
    const kilde = require('fs').readFileSync(A.FIL, 'utf8'), mis = [...kilde.matchAll(/k:'(ox-[a-z]+)', *fane:'korr', *uf:'([a-z]+)'/g)].map(m => ({k:m[1], uf:m[2], q:kilde.slice(kilde.lastIndexOf("{q:'", m.index), m.index)}));
    t.sand(mis.length >= 8 && mis.every(m => /^(raek|par|case|galv|tabel|rust|besk)$/.test(m.uf)), 'missionernes henvisninger rammer et afsnit, der findes (' + mis.map(m => m.uf) + ')');
    for(const [ord, uf] of [[/facit:'Zink'/, 'raek'], [/svar:0\.78/, 'raek'], [/Isolér skruen/, 'besk']]) t.lig([...new Set(mis.filter(m => ord.test(m.q)).map(m => m.uf))], [uf], 'spørgsmålet med ' + ord.source + ' peger på det afsnit, hvor svaret står');
    A.ingenFejl(t, fejl); await ctx.close();

    const ro = await A.aaben(b, 1366, 680, {ctx:{viewport:{width:1366, height:680}, reducedMotion:'reduce'}}); await A.vis(ro.page, ['korr', 'tabel']); await ro.page.waitForTimeout(100);
    t.lig(await ro.page.evaluate(() => [MT.t === MT_SLUT, MT.raf]), [true, 0], 'med »reducer bevægelse« vises resultatet med det samme'); await A.vis(ro.page, ['korr', 'raek']); t.lig(await ro.page.evaluate(() => getComputedStyle(document.querySelector('.korr-el')).animationName), 'none', 'og elektronerne på skalaen står stille');
    A.ingenFejl(t, ro.fejl); await ro.ctx.close();

    const tlf = await A.aaben(b, 390, 800); for(const k of ['raek', 'par', 'tabel', 'besk']){ await A.vis(tlf.page, ['korr', k]); t.sand(await tlf.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'telefon: ' + k + ' er ikke bredere end skærmen'); }
    await A.vis(tlf.page, ['korr', 'tabel']); t.sand(!(await tlf.page.isVisible('#mtNaer')) && await tlf.page.isVisible('#metalTabel .mt-anl'), 'telefon: rækkerne har stadig hele teksten'); await tlf.page.click('#metalTabel [data-s="Al"]'); t.lig(await tlf.page.evaluate(() => [korrParret()[0].s, document.getElementById('ufp-korr-par').getClientRects().length > 0]), ['Al', true], 'telefon: et tryk på en række går til modellen');
    A.ingenFejl(t, tlf.fejl); await tlf.ctx.close();
  };

  await Promise.all([raek().then(par), tabel(), rest(), plads(SKAERME[0]).then(() => plads(SKAERME[1])), plads(SKAERME[2]).then(() => plads(SKAERME[3]))]);
  await b.close(); t.slut();
})().catch(e => { console.error(e); process.exit(1); });
