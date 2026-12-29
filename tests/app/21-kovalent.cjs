/* Test 21: Kovalent binding.
   Elektronregnskabet går op i alle tegninger, energikurverne har de rigtige tal, filmen kan standses ved hvert trin,
   film, kurve, forklaring og reaktion er på skærmen samtidig, og opgaverne hjælper uden at røbe svaret. */
const A = require('./app.cjs');
const SKAERME = [[1366, 680], [1536, 730], [1920, 950], [1280, 640]];
/* tabelværdier: bindingslængde i pm og bindingsenergi i kJ/mol */
const TABEL = {H2:[74, 436], Cl2:[199, 243], HCl:[127, 431], O2:[121, 498], N2:[110, 945]};
const YDERST = {H:1, C:4, N:5, O:6, F:7, Cl:7};

(async () => {
  const t = A.test('21 kovalent'), b = await A.browser();

  /* ---------- elektronerne tælles i selve tegningerne ---------- */
  const regnskab = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 768); await A.vis(page, ['mol', 'kov']);
    const r = await page.evaluate(() => {
      /* hvert tegn er en prik, en ring eller et kryds. Forklaringen nederst ligger i en gruppe og tælles ikke med */
      const tegn = svg => [...svg.children].map(e => e.tagName === 'circle' && !e.getAttribute('class') ? [+e.getAttribute('cx'), +e.getAttribute('cy')]
        : e.tagName === 'path' && /M.*L.*M.*L/.test(e.getAttribute('d')) ? (([x, y]) => [x + 3, y + 3])(e.getAttribute('d').match(/-?[\d.]+/g).map(Number)) : null).filter(Boolean);
      const lav = html => { const d = document.createElement('div'); d.innerHTML = html; return d.firstChild; };
      return {
        mol:KB_MOL.map(m => ({id:m.id, els:m.els, n:tegn(lav(kbLewisSVG(m))).length, ringe:m.els.map((el, i) => {
          const svg = lav(kbLewisSVG(m, {klik:true, tael:i})), c = svg.querySelector('.kb-taelring'), [x, y, q] = ['cx', 'cy', 'r'].map(k => +c.getAttribute(k)), vb = svg.getAttribute('viewBox').split(' ').map(Number);
          return {el, inde:tegn(svg).filter(p => Math.hypot(p[0] - x, p[1] - y) < q).length, hel:x - q >= vb[0] && x + q <= vb[0] + vb[2] && y - q >= vb[1] && y + q <= vb[1] + vb[3] - 24};
        })})),
        par:KB_PAR_ORDEN.map(id => { const P = KB_PAR[id], f = tegn(lav(kbReaktionSVG(P, false))), e = tegn(lav(kbReaktionSVG(P, true)));
          return {id, a:P.a, b:P.b, n:P.n, foer:[f.filter(p => p[0] < 98).length, f.filter(p => p[0] >= 98 && p[0] < 216).length, f.filter(p => p[0] >= 216).length], efter:e.filter(p => p[0] >= 216).length, delte:e.filter(p => Math.abs(p[0] - 316) < 16).length,
            bund:kbEnergi(P, P.r0), r0:P.r0, E:P.E, lavest:[-6, 6].every(d => kbEnergi(P, P.r0 + d) > kbEnergi(P, P.r0)), fjern:kbEnergi(P, 390), taet:kbEnergi(P, kbAfstand(0.515, P).pm), deler:kbAfstand(0.445, P).pm}; })
      };
    });
    t.lig(r.mol.length, 14, 'fjorten molekyler');
    r.mol.forEach(m => {
      t.lig(m.n, m.els.reduce((s, e) => s + YDERST[e], 0), m.id + ': alle elektroner i yderste skal er tegnet');
      t.lig(m.ringe.map(x => x.inde), m.els.map(e => e === 'H' ? 2 : 8), m.id + ': ringen om hvert atom rammer netop en fuld skal'); t.sand(m.ringe.every(x => x.hel), m.id + ': ringene er hele');
    });
    r.par.forEach(p => {
      t.lig([p.foer, p.efter, p.delte], [[YDERST[p.a], YDERST[p.b], 0], YDERST[p.a] + YDERST[p.b], 2 * p.n], p.id + ': reaktionen skrevet med prikker går op');
      t.lig([p.r0, p.E, Math.round(p.bund)], [TABEL[p.id][0], TABEL[p.id][1], -TABEL[p.id][1]], p.id + ': bindingslængde, bindingsenergi og bunden af kurven');
      t.sand(p.lavest && Math.abs(p.fjern) < p.E * 0.06, p.id + ': kurven er lavest i bindingslængden og næsten nul langt væk (' + p.fjern.toFixed(1) + ')');
      t.sand(Math.abs(p.deler - p.r0) < 0.5 && p.taet > p.bund * 0.7, p.id + ': »De deler« stopper i bunden, og »For tæt« er højere oppe (' + p.taet.toFixed(0) + ')');
    });
    A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- filmen ---------- */
  const film = async ([w, h]) => {
    const {page, ctx, fejl} = await A.aaben(b, w, h), hvor = w + '×' + h + ', filmen: ';
    await A.vis(page, ['mol', 'kov']); await page.evaluate(() => { document.getElementById('kb_speed').value = '1.6'; document.getElementById('kb_speed').dispatchEvent(new Event('change')); });
    const tekst = () => page.evaluate(() => document.getElementById('kb_forkl').innerText);
    /* ruller scenen frem, som når man trykker på »Afspil« */
    await page.click('#kb_btnAll'); await page.waitForFunction(() => { const y = scrollY; return new Promise(o => setTimeout(() => o(scrollY === y && y > 0), 180)); }, null, {timeout:6000});
    const stop = async f => { await A.mus(page, '#kb_trin button[data-fase="' + f + '"]'); await page.waitForFunction(() => !kb.playing, null, {timeout:9000}); return page.evaluate(() => ({fase:kbFaseAf(kb.t / KB_T), nu:document.querySelector('#kb_trin [aria-current]').dataset.fase, t:kb.t / KB_T})); };
    if(w === 1366) for(const f of ['bundet', 'naer', 'taet', 'foer']){ const r = await stop(f); t.lig([r.fase, r.nu], [f, f], hvor + 'trinet »' + f + '« bliver stående'); if(f === 'bundet') t.lig(r.t, 1, hvor + 'og er slutningen'); }
    const p17 = /begge kerner trækker|trækker i det|det træk/i;
    await page.evaluate(() => { kb.playing = false; kb.t = 0.44 * KB_T; kbTegnAlt(); }); t.sand(!p17.test(await tekst()) && /Gæt øverst/.test(await tekst()), hvor + 'før gættet røber teksten ikke svaret');
    await page.evaluate(() => gaetVaelg('kov', 0)); t.sand(p17.test(await tekst()), hvor + 'efter gættet kommer forklaringen, også når filmen står stille');
    await page.evaluate(() => scrollBy({top:document.querySelector('#kbAfsnit .nb').getBoundingClientRect().top, behavior:'instant'})); await page.waitForTimeout(60);
    for(const par of Object.keys(TABEL)) for(const f of [0.1, 0.44, 0.515, 1]){
      const r = await page.evaluate(([par, f]) => { kbVaelgPar(par); kb.playing = false; kb.t = f * KB_T; kbTegnAlt();
        const R = q => document.querySelector(q).getBoundingClientRect(); return {ned:['#kb_cv', '#kb_cvE', '#kb_legend', '#kb_cap', '#kb_forkl', '#kb_eqnote'].map(q => Math.round(R(q).bottom)), top:R('#kb_cv').top, k:R('#kbAfsnit .nb-controls').bottom, bred:Math.round(R('#kb_cv').width)}; }, [par, f]);
      t.sand(r.top >= r.k && Math.max(...r.ned) <= h + (w < 1300 ? 20 : 0), hvor + par + ' ved ' + f + ': film, kurve, forklaring og reaktion er på skærmen (' + r.ned + ')');
      if(par === 'H2' && f === 1) t.sand(r.bred >= 500, hvor + 'filmen er stadig stor (' + r.bred + ' px)');
    }
    /* et nyt molekyle ved et trin bliver ved trinet, så de kan sammenlignes */
    await A.mus(page, '#kb_parValg button[data-par="O2"]'); t.lig(await page.evaluate(() => [kb.par, kb.t / KB_T, kb.playing]), ['O2', 1, false], hvor + 'et nyt molekyle bliver vist ved samme trin');
    await A.mus(page, '#kb_btnAll'); await page.waitForTimeout(120); t.sand(await page.evaluate(() => kb.playing && kb.t / KB_T < 0.2), hvor + '»Afspil« begynder forfra, når filmen er slut');
    /* modellerne */
    for(const m of ['prik', 'streg', 'kuglepind', 'kalot', 'sky', 'alle']){
      const r = await page.evaluate(m => { kbVaelgMol('CO2'); kbVaelgModel(m); const k = document.getElementById('kb_molChips'); k.scrollIntoView({block:'start'}); const R = e => e.getBoundingClientRect(), v = [...document.querySelectorAll('#kb_modelHost .kb-model')].map(R);
        const kort = R(document.getElementById('kb_modelHost')); return {b:Math.max(...v.map(x => x.bottom)), raekker:new Set(v.map(x => Math.round(x.top))).size, n:v.length, ude:[...document.querySelectorAll('#kb_modelHost svg, #kb_modelHost canvas')].filter(e => R(e).right > kort.right + 1 || R(e).bottom > kort.bottom + 1).length}; }, m);
      t.sand(r.b <= h && r.ude === 0 && (m !== 'alle' || (r.n === 6 && r.raekker === 2)), hvor + 'modellen »' + m + '« er på skærmen sammen med knapperne (' + JSON.stringify(r) + ')');
    }
    await page.evaluate(() => { kbVaelgMol('H2O'); kbVaelgModel('prik'); });
    await A.mus(page, '#kb_modelHost [data-kb="0"]'); t.sand(/4 elektroner i 2 frie par \+ 4 i 2 delte par = 8/.test(await page.evaluate(() => document.querySelector('.kb-taeltxt').textContent)), hvor + 'klik på O i vand: 4 + 4 = 8');
    await page.focus('#kb_modelHost [data-kb="1"]'); await page.keyboard.press('Enter');
    t.lig(await page.evaluate(() => [document.querySelectorAll('.kb-taelring').length, document.activeElement.dataset.kb, /2 i et delt par = 2/.test(document.querySelector('.kb-taeltxt').textContent)]), [1, '1', true], hvor + 'tastaturet: H har 2, og fokus bliver på atomet');
    t.lig(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, hvor + 'ingen vandret rulning');
    A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- opgaverne ---------- */
  const opgaver = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 680); await A.vis(page, ['mol', 'kov']);
    const r = await page.evaluate(() => {
      const ud = {roeber:[], skaev:[], typer:new Set(), n:0, tael:0, id:new Set()};
      for(let i = 0; i < 60; i++){ kbOpgNyRunde(); const l = kb.opg.liste; ud.typer.add(l.map(o => o.type).sort().join()); if(l[4].type !== 'tegn' || l[7].type !== 'tegn' || l[4].mol === l[7].mol) ud.skaev.push('rækkefølge');
        l.forEach(o => { ud.n++; if(o.type === 'tegn') return; if(o.svar.filter(s => s.ok).length !== 1) ud.skaev.push(o.id);
          if(o.type === 'tael'){ ud.tael++; ud.id.add(o.id.split(':')[2]); const v = o.svar.map(s => +s.t), f = o.svar.find(s => s.ok).t, ord = ['nul', 'én', 'to', 'tre', 'fire', 'fem', 'seks', 'syv', 'otte'][+f];
            if(v.length !== 4 || new Set(v).size !== 4 || v.some((x, j) => j && x < v[j - 1])) ud.skaev.push(o.id + ' ' + v);
            o.svar.filter(s => !s.ok).forEach(s => { if(new RegExp('(^|\\D)' + f + '(\\D|$)').test(s.f) || new RegExp('i alt|' + (ord || '#') + ' (par|elektroner)').test(s.f)) ud.roeber.push(o.id + ': ' + s.f); }); } }); }
      return {roeber:ud.roeber.slice(0, 4), skaev:ud.skaev.slice(0, 4), typer:[...ud.typer], n:ud.n, tael:ud.tael, varianter:ud.id.size};
    });
    t.sand(r.n === 480 && r.tael >= 100 && r.varianter === 3, '480 opgaver prøvet, heraf ' + r.tael + ' tælleopgaver af tre slags');
    t.lig(r.roeber, [], 'et forkert svar i »Tæl i modellen« røber ikke tallet'); t.lig(r.skaev, [], 'fire forskellige svar i rækkefølge, ét rigtigt, og to tegneopgaver med hver sit molekyle');
    t.lig(r.typer, ['model,oversaet,tael,tael,tegn,tegn,udsagn,udsagn'], 'de otte opgaver i en runde');

    /* sæt elektronerne: alle kombinationer prøves, og netop én bliver godkendt — den, tegningen i galleriet viser */
    const alle = await page.evaluate(() => KB_TEGNMOL.flat().map(id => {
      const m = kbMolAf(id), nb = m.bonds.length, ok = [], tavs = [], graense = m.els.map(e => e === 'H' ? 2 : 4); let n = 0;
      const o = {par:m.bonds.map(() => 0), frie:m.els.map(() => 0)};
      const gaa = k => { if(k === nb + m.els.length){ n++; if(kbTegnOk(m, o)) ok.push(o.par.join('') + '/' + o.frie.join('')); else if(n % 37 === 0 && !/^(Ikke endnu|Næsten)\. .{20}/.test(kbTegnFejl(m, o))) tavs.push(1); return; }
        const l = k < nb ? o.par : o.frie, i = k < nb ? k : k - nb, top = k < nb ? 4 : graense[i]; for(let v = 0; v < top; v++){ l[i] = v; gaa(k + 1); } l[i] = 0; };
      gaa(0); return {id, n, ok, facit:m.bonds.map(b => b[2]).join('') + '/' + m.els.map((e, i) => kbFrie(m, i)).join(''), tavs:tavs.length};
    }));
    alle.forEach(m => t.lig([m.ok, m.tavs], [[m.facit], 0], m.id + ': netop én af ' + m.n + ' tegninger bliver godkendt, og de andre får hjælp'));

    /* med mus og tastatur, som en elev */
    const kort = () => page.evaluate(() => { const o = kb.opg.liste[kb.opg.i], R = q => { const e = document.querySelector('#kb_opg ' + q); return e ? e.getBoundingClientRect().bottom : 0; }; return {klar:o.klaret, forsoeg:o.forsoeg, fb:(document.querySelector('#kb_opg .kb-fb') || {textContent:''}).textContent, foerste:kb.opg.foerste, loest:kb.opg.loest, ned:Math.max(R('.kb-opg-vis'), R('.kb-svar'), R('.kb-fb'), R('.kb-opg-fod'))}; });
    const start = id => page.evaluate(id => { const m = kbMolAf(id); kb.opg.i = 4; kb.opg.loest = kb.opg.foerste = 0; kb.opg.liste[4] = {type:'tegn', mol:id, forsoeg:0, klaret:false, id:'tegn:' + id, par:m.bonds.map(() => 0), frie:m.els.map(() => 0), fb:'', spm:'x'}; kbOpgTegn(); document.getElementById('kb_opg').parentElement.scrollIntoView({block:'start'}); }, id);
    const tryk = async (k, n) => { for(let i = 0; i < n; i++) await A.mus(page, '#kb_opg [data-kb="' + k + '"]'); }, knap = async s => { await page.evaluate(s => { const b = [...document.querySelectorAll('#kb_opg button')].find(b => b.textContent === s); if(!b) throw new Error('ingen knap: ' + s); b.dataset.proev = '1'; }, s); await A.mus(page, '#kb_opg [data-proev]'); };
    await start('CO2'); await tryk('par0', 1); await tryk('par1', 1); await tryk('frie0', 1); await tryk('frie1', 2); await tryk('frie2', 2); await knap('Tjek'); let k = await kort();
    t.sand(!k.klar && /O har 6 elektroner i yderste skal, men du har kun brugt 5/.test(k.fb), 'CO₂ med enkeltbindinger: hjælpen fortæller, hvad der mangler (' + k.fb + ')');
    await tryk('frie0', 3); await tryk('par0', 1); await tryk('par1', 1); await knap('Tjek'); k = await kort(); t.sand(k.klar && /^Rigtigt/.test(k.fb) && k.foerste === 0 && k.loest === 1 && k.ned <= 680, 'CO₂ løst i andet forsøg, og det hele er på skærmen (' + Math.round(k.ned) + ')');
    await start('HCl'); await page.focus('#kb_opg [data-kb="par0"]'); await page.keyboard.press('Enter'); await page.focus('#kb_opg [data-kb="frie1"]'); for(let i = 0; i < 3; i++) await page.keyboard.press('Space');
    t.lig(await page.evaluate(() => [document.activeElement.dataset.kb, kb.opg.liste[4].par.join(), kb.opg.liste[4].frie.join()]), ['frie1', '1', '0,3'], 'HCl med tastaturet: fokus bliver, hvor man er'); await knap('Tjek'); k = await kort(); t.sand(k.klar && k.foerste === 1, 'HCl løst i første forsøg');
    await start('N2'); for(let i = 0; i < 3; i++){ t.sand(await page.evaluate(() => ![...document.querySelectorAll('#kb_opg button')].some(b => /Vis løsningen/.test(b.textContent))), '»Vis løsningen« er ikke fremme efter ' + i + ' forsøg'); await knap('Tjek'); }
    await knap('Vis løsningen'); k = await kort(); t.sand(k.klar && k.loest === 0 && k.foerste === 0, '»Vis løsningen« tæller ikke som løst');
    A.ingenFejl(t, fejl); await ctx.close();
  };

  await Promise.all([regnskab(), opgaver(), film(SKAERME[0]), film(SKAERME[1])]); await Promise.all([film(SKAERME[2]), film(SKAERME[3])]);

  /* telefon */
  { const {page, ctx, fejl} = await A.aaben(b, 390, 844, {ctx:{isMobile:true, hasTouch:true}}); await A.vis(page, ['mol', 'kov']);
    for(const m of ['prik', 'alle']) for(const id of ['C3H8', 'C3H2F4']) t.lig(await page.evaluate(([m, id]) => { kbVaelgMol(id); kbVaelgModel(m); return document.documentElement.scrollWidth - innerWidth; }, [m, id]), 0, '390 px: ingen vandret rulning, ' + id + ' som »' + m + '«');
    t.sand(await page.evaluate(() => { kb.opg.i = 4; kbOpgTegn(); return [...document.querySelectorAll('#kb_opg .kb-plads')].every(e => { const r = e.getBoundingClientRect(); return r.width >= 24 && r.height >= 22; }); }), '390 px: felterne i tegneopgaven kan rammes med en finger');
    A.ingenFejl(t, fejl); await ctx.close(); }
  await b.close(); t.slut();
})();
