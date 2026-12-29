/* Animationerne på en computer: filmen venter, til scenen kan ses, »Afspil« fører den frem på skærmen,
   teksten røber ikke svaret på »Gæt først«, og svaret står på samme skærm som det, eleven trykker på. */
const A = require('./app.cjs');

const STR = [[1280, 640], [1366, 680], [1536, 730], [1920, 950]];
/* side, »Afspil«, tidsskyder, lærreder, et trin, eleven kan skifte til, mens forklaringen læses */
const FILM = [
  {s:['mol', 'kov'],   afspil:'#kb_btnAll', tid:'#kb_scrub', cv:['#kb_cv', '#kb_cvE'], skift:'#kb_parValg button:nth-child(2)'},
  {s:['salt', 'ion'],  afspil:'#ib_btnAll', tid:'#ib_scrub', cv:['#ib_cv', '#ib_cvG'], skift:'#ib_parValg button:nth-child(2)'},
  {s:['sb', 'moed'],   afspil:'#nb_btnAll', tid:'#nb_scrub', skift:'#nb_btnUnder'},
  {s:['korr', 'par'],  afspil:'#kr_btnAll', tid:'#kr_scrub', skift:'#kr_btnUnder'},
  {s:['korr', 'galv'], afspil:'#gv_replay', tid:'#gv_scrub', skift:'#gv_replay'}
];
/* det, der ville røbe svaret, hvis det stod fremme før gættet */
const ROEBER = {
  kov:/elektronpar|\bdele[rs]?\b|trækker/i, ionb:/afgiver|optager|giver slip|overfør|tager imod/i, korr:/elektrolyt|\bfugt|\bilt\b/i,
  galv:/ruster ikke|i stålets sted|ofre|anode/i, pfaskrop:/få dage|ude igen/i
};

(async () => {
  const t = A.test('17 animationer'), b = await A.browser(), fejl = [];
  const aabn = async (w, h, o) => { const x = await A.aaben(b, w, h, o); fejl.push(x.fejl); return x; };
  /* venter, til siden har stået stille i en tredjedel sekund — rulningen kan være lidt om at komme i gang */
  const ro = async page => { let y = -1, ens = 0; for(let i = 0; i < 60 && ens < 4; i++){ const n = await page.evaluate(() => scrollY); ens = n === y ? ens + 1 : 0; y = n; await page.waitForTimeout(85); } return y; };

  /* ---------- filmen venter på eleven, og »Afspil« henter scenen ---------- */
  const film = async ([w, h]) => {
    const {page, ctx} = await aabn(w, h);
    for(const f of FILM){
      const hvor = w + '×' + h + ', ' + f.s.join('/') + ': ';
      const maal = () => page.evaluate(([f]) => {
        const nb = document.querySelector(f.afspil).closest('.nb'), k = nb.querySelector('.nb-controls').getBoundingClientRect();
        const L = [...nb.querySelectorAll('.nb-grid .nb-canvas-shell')].map(e => { const r = e.getBoundingClientRect(); return {t:r.top, b:r.bottom, synlig:Math.max(0, Math.min(innerHeight, r.bottom) - Math.max(0, r.top))/r.height}; });
        return {L, kt:k.top, kb:k.bottom, tid:+document.querySelector(f.tid).value};
      }, [f]);
      await A.vis(page, f.s); await page.waitForTimeout(350);
      const a = await maal(); await page.waitForTimeout(350); const a2 = await maal();
      const synlig = Math.max(...a.L.map(x => x.synlig));           /* grænsen er halvdelen; lige omkring den prøves der ikke */
      if(synlig < 0.45){
        t.sand(a.tid <= 40 && a2.tid === a.tid, hvor + 'filmen venter, så længe scenen er under skærmkanten (' + a.tid + ' → ' + a2.tid + ')');
        const lys = await page.evaluate(() => [...document.querySelectorAll('.nb-grid .nb-canvas-shell canvas')].filter(c => c.getClientRects().length).map(c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let m = 0; for(let i = 0; i < d.length; i += 28) m = Math.max(m, d[i] + d[i+1] + d[i+2]); return m; }));
        t.sand(lys.length && lys.every(x => x > 330), hvor + 'billedet er tegnet og ikke sort, mens det venter (' + lys + ')');
      } else if(synlig > 0.55) t.sand(a2.tid > a.tid, hvor + 'kan scenen ses, går filmen i gang af sig selv (' + a.tid + ' → ' + a2.tid + ')');
      await page.click(f.afspil); const y = await ro(page), c = await maal();
      t.sand(c.L.every(x => x.t >= c.kb - 1 && x.b <= h + 1), hvor + 'efter »Afspil« er hele scenen på skærmen under knapperne (' + c.L.map(x => Math.round(x.t) + '–' + Math.round(x.b)) + ')');
      t.sand(c.kt >= -1 && c.kb <= h, hvor + 'knapperne er stadig på skærmen');
      const d0 = (await maal()).tid; await page.waitForTimeout(350); t.sand((await maal()).tid > d0, hvor + 'filmen kører efter »Afspil«');
      await A.mus(page, f.afspil); t.lig(await ro(page), y, hvor + 'næste tryk flytter ikke siden');
      /* nede ved forklaringen bliver siden stående, når der trykkes i de knapper, der følger med */
      await page.evaluate(q => { const s = document.querySelector(q).closest('.nb').querySelector('.nb-grid .nb-canvas-shell').getBoundingClientRect(); scrollBy(0, s.top + s.height*0.6); }, f.afspil);
      /* teksterne kan blive en linje kortere eller længere, så det er forklaringens plads på skærmen, der måles */
      const sted = () => page.evaluate(q => Math.round(document.querySelector(q).closest('.nb').querySelector('.nb-grid').nextElementSibling.getBoundingClientRect().top), f.afspil);
      const n = await ro(page), p0 = await sted(); if(n > y + 60){ await A.mus(page, f.skift); await ro(page); const p1 = await sted(); t.sand(Math.abs(p1 - p0) <= 24, hvor + 'siden bliver stående, når man læser forklaringen (' + p0 + ' → ' + p1 + ')'); }
      await page.evaluate(() => scrollTo(0, 0));
    }
    await A.vis(page, ['rx', 'princip']); await page.click('#rp_afspil'); await ro(page);
    t.sand(await page.evaluate(() => { const k = document.getElementById('rp_afspil').getBoundingClientRect(), s = document.getElementById('rp_trin').getBoundingClientRect(); return k.top >= 0 && s.bottom <= innerHeight; }), w + '×' + h + ', rx/princip: knap, scene og de fire trin er på skærmen efter »Afspil«');
    await ctx.close();
  };

  /* ---------- skyderen henter også scenen, og med »reducer bevægelse« ruller siden uden glid ---------- */
  const smaat = async () => {
    const {page, ctx} = await aabn(1366, 680, {ctx:{viewport:{width:1366, height:680}, reducedMotion:'reduce'}});
    await A.vis(page, ['mol', 'kov']); await page.focus('#kb_scrub'); await page.keyboard.press('ArrowRight');
    t.sand(await page.evaluate(() => { const r = document.getElementById('kb_cv').getBoundingClientRect(); return r.top > 0 && r.bottom <= innerHeight; }), 'skyderen i Kovalent binding henter scenen frem med det samme');
    await page.setViewportSize({width:390, height:780}); await A.vis(page, ['salt', 'ion']); await page.evaluate(() => document.getElementById('ib_btnAll').scrollIntoView({block:'end'}));
    const y = await ro(page); await page.click('#ib_btnAll'); t.lig(await ro(page), y, 'på en telefon flytter siden sig ikke');
    await ctx.close();
  };

  /* ---------- »Gæt først«: svaret står ikke i teksten, før der er gættet ---------- */
  const gaet = async () => {
    const {page, ctx} = await aabn(1366, 680);
    for(const [id, s] of [['kov', ['mol', 'kov']], ['ionb', ['salt', 'ion']], ['korr', ['korr', 'par']], ['galv', ['korr', 'galv']], ['pfaskrop', ['pfas', 'vand']]]){
      await A.vis(page, s);
      const se = () => page.evaluate(id => {
        const g = document.getElementById('gaet-' + id), kort = g.closest('.card'), f = kort.querySelector('.gaet-forkl'), v = kort.querySelector('.gaet-vent'), set = e => !!e && e.getClientRects().length > 0;
        /* alt, der kan læses i kortet før animationen, og fanens indledning — uden selve gættet */
        const T = [...kort.closest('.uf-panel').querySelectorAll(':scope > p.sub')].concat([...kort.children].filter(e => e !== g && !e.matches('.nb,.ell-vaerk') && !(kort.querySelector(':scope > :is(.nb,.ell-vaerk)').compareDocumentPosition(e) & 4)));
        return {f:set(f), v:set(v), tekst:T.filter(set).map(e => e.innerText).join(' '), svar:g.querySelectorAll('.gaet-svar button').length};
      }, id);
      const foer = await se();
      t.sand(!foer.f && foer.v && foer.svar === 4, id + ': forklaringen venter på gættet');
      t.sand(!ROEBER[id].test(foer.tekst), id + ': teksten før gættet røber ikke svaret (' + (foer.tekst.match(ROEBER[id]) || '') + ')');
      await page.click('#gaet-' + id + ' .gaet-svar button:nth-child(4)');
      const efter = await se(); t.sand(efter.f && !efter.v && ROEBER[id].test(efter.tekst), id + ': forklaringen kommer frem, når der er gættet');
      t.sand(await page.evaluate(id => { const f = document.querySelector('#gaet-' + id + ' .facit-txt'); return !f || !/Rigtigt\./.test(f.innerText); }, id), id + ': efter et forkert gæt står der ikke »Rigtigt« i svaret');
      await page.click('#gaet-' + id + ' .gaet-igen'); const igen = await se(); t.sand(!igen.f && igen.v, id + ': »Prøv igen« gemmer den igen');
      await page.focus('.uf-panel:has(#gaet-' + id + ') .gaet-vent button'); await page.keyboard.press('Enter');
      const vist = await se(); t.sand(vist.f && !vist.v, id + ': »Vis den nu« viser den uden et gæt');
      t.sand(await page.evaluate(() => document.activeElement.classList.contains('gaet-forkl')), id + ': tastaturet følger med til forklaringen');
    }
    await ctx.close();
  };

  /* ---------- spændingsrækken: dommen står lige under, uanset hvad der vælges ---------- */
  const raekke = async ([w, h]) => {
    const {page, ctx} = await aabn(w, h); await A.vis(page, ['korr', 'par']);
    const M = await page.evaluate(() => SPAEND.map(m => ({s:m.s, navn:m.navn, E:m.E})));
    let ok = 0, gale = [];
    for(let i = 0; i < M.length; i++){
      const p = [M[i], M[(i*5 + 3) % M.length]]; if(p[0].s === p[1].s) continue;
      const r = await page.evaluate(([a, b]) => { korrVaelg(a); korrVaelg(b); window.scrollTo(0, 0); const e = document.getElementById('korrResultat'), k = e.querySelector('.korr-res').getBoundingClientRect(); return {b:k.bottom, U:e.querySelectorAll('.v')[2].textContent, taerer:e.querySelectorAll('.v')[0].textContent, par:[korrA, korrB]}; }, [p[0].s, p[1].s]);
      const par = r.par.map(s => M.find(m => m.s === s)).sort((x, y) => x.E - y.E), U = (par[1].E - par[0].E).toFixed(2).replace('.', ',') + ' V';
      if(r.b <= h && r.taerer.includes('(' + par[0].s + ')') && r.U === U) ok++; else gale.push(r.par.join('+') + ' ' + r.taerer + ' ' + r.U + ' ' + Math.round(r.b));
    }
    t.sand(ok >= 10 && !gale.length, w + '×' + h + ', spændingsrækken: dommen er rigtig og på skærmen for ' + ok + ' par ' + gale);
    await ctx.close();
  };

  /* ---------- afstem skemaet: dom, tal og regnskab på én skærm, og intet hopper under musen ---------- */
  const skema = async ([w, h]) => {
    const {page, ctx} = await aabn(w, h); await A.vis(page, ['rx', 'opg']); await page.waitForTimeout(120);
    const R = await page.evaluate(() => RX.map((r, i) => {
      rxVaelg(r.id); rxNulstil();
      const r1 = q => document.querySelector(q).getBoundingClientRect(), se = () => ({dom:r1('#rxVerdict').bottom, tal:r1('#rxEq .rx-top').top, talb:r1('#rxEq .rx-top').bottom, regn:document.getElementById('rxCount').closest('.card').getBoundingClientRect().bottom, side:r1('#rxCount').left >= r1('#rxEq').right, s:rxBygget.s});
      const a = se(), n = i + 1; rxSaet(1, 1); const c = se(); rxFacit(); return {n, a, c, f:se()};
    }));
    const hvor = w + '×' + h + ', Afstem skemaet: ';
    t.lig(R.length, 14, hvor + '14 skemaer');
    t.sand(R.every(r => [r.a, r.c, r.f].every(x => x.dom <= h && x.talb <= h && x.side)), hvor + 'dommen og tallene er på skærmen, og regnskabet står ved siden af');
    t.lig(R.filter(r => r.a.tal !== r.c.tal || r.a.tal !== r.f.tal).map(r => r.n), [], hvor + 'tallene flytter sig ikke, når dommen skifter');
    if(h >= 680) t.lig(R.filter(r => r.n !== 5 && r.f.regn > h).map(r => r.n), [], hvor + 'hele atom-regnskabet er på skærmen, også ved facit');
    if(w >= 1366) t.sand(R.every(r => r.a.s >= (r.n === 5 ? 20 : 30)), hvor + 'modellerne er store nok til at læse (' + R.map(r => r.a.s) + ')');
    /* et vindue uden bredde må ikke give negative modeller */
    await page.setViewportSize({width:60, height:h}); await page.waitForTimeout(80); await page.setViewportSize({width:w, height:h}); await page.waitForTimeout(80);
    t.sand(await page.evaluate(() => rxBygget.s >= 14), hvor + 'skemaet tegnes rigtigt igen, når vinduet har været helt smalt');
    await ctx.close();
  };

  await Promise.all([film(STR[0]), film(STR[1]), film(STR[2]), film(STR[3])]);
  await Promise.all([smaat(), gaet(), ...STR.slice(1).map(raekke), ...STR.map(skema)]);
  A.ingenFejl(t, fejl.flat());
  await b.close(); t.slut();
})();
