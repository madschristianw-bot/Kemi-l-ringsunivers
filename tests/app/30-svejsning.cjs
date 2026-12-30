/* Test 30: Svejsemetoder, strømmen i TIG og lysbuen. Facit står her: numrene (EN ISO 4063), hvad der holder luften væk,
   hvem der tåler blæst, de seks opgaver, hvor meget strøm 2 mm stål skal have, og hvor varmen havner i lysbuen. */
const A = require('./app.cjs');
const SKAERME = [[1366, 680], [1536, 730], [1920, 950], [1280, 640]];
/* [nummer, dækgas, smelter elektroden?, tæt i blæst?, metallet på tegningen, det tegningen forklarer] */
const MET = {TIG:[141, /^Argon fra flasken$/, 0, 0, 'rustfrit stål', ['nål af wolfram', 'svejsetråd', 'argon']], MMA:[111, /Ingen flaske.*CO₂ og slagge/, 1, 1, 'sort stål', ['elektrode', 'CO₂', 'slagge']],
  MIG:[131, /^Argon fra flasken$/, 1, 0, 'aluminium', ['tråd', 'argon']], MAG:[135, /^Argon med ca\. 18 % CO₂/, 1, 0, 'sort stål', ['tråd', 'argon', 'CO₂']]};
const JOB = [[/rustfrit rør.*CO₂-anlæg/, 'TIG'], [/8 mm sort stål.*blæser/, 'MMA'], [/4 mm sort stål på værkstedet/, 'MAG'], [/3 mm aluminium/, 'MIG'], [/roden, i et ammoniakrør/, 'TIG'], [/kobberrør/, 'lod']];
const VALG = ['TIG', 'MMA', 'MIG', 'MAG', 'lod'];
/* 2 mm sort stål: ca. 40 A pr. mm = 80 A. Rustfrit 10–20 % mindre = 64–72 A */
const AMP = {sort:[80, 80], rustfri:[64, 72]};
/* lysbuen: [virker det?, % i nålen, bliver hinden brudt?, smelter nålen?] */
const LYS = {'staal-minus':[1, 30, 0, 0], 'staal-plus':[0, 70, 0, 1], 'staal-veksel':[0, 50, 0, 0], 'alu-minus':[0, 30, 0, 0], 'alu-plus':[0, 70, 1, 1], 'alu-veksel':[1, 50, 1, 0]};

const LAES = id => { const g = CanvasRenderingContext2D.prototype, ft = g.fillText, T = []; g.fillText = function(s){ T.push(String(s)); return ft.apply(this, arguments); }; lodTegn(id); g.fillText = ft; return T; };
/* molekylerne på svejsetegningen på tidspunktet t */
const GAS = t => { const s = LOD.sc.lodMetCv, foer = {t:s.t, koer:s.koer}, N = ['lodCO2', 'lodCO', 'korrKugle'], gl = N.map(n => window[n]), ud = {CO2:0, CO:0, Ar:0}; let inde = 0; s.t = t; s.koer = false;
  window.lodCO2 = function(){ ud.CO2++; inde++; const r = gl[0].apply(this, arguments); inde--; return r; }; window.lodCO = function(){ ud.CO++; inde++; const r = gl[1].apply(this, arguments); inde--; return r; }; window.korrKugle = function(g, x, y, r, f){ if(!inde && f === ATOM_COL.Ar) ud.Ar++; return gl[2].apply(this, arguments); };
  lodTegn('lodMetCv'); N.forEach((n, i) => { window[n] = gl[i]; }); Object.assign(s, foer); return ud; };
/* løber elektronerne (e) og ionerne (+) op eller ned? To billeder lige efter hinanden: mål den samme partikel */
const VEJ = ur => { const s = LOD.sc.lodLyCv, foer = {t:s.t, koer:s.koer, ur:s.ur}, C = CanvasRenderingContext2D.prototype, arc = C.arc, ft = C.fillText; let e, p; s.koer = false; s.t = 5;
  const tag = u => { e = []; p = []; s.ur = u; lodTegn('lodLyCv'); return [e, p]; }; C.arc = function(x, y, r){ if(r < 5 && r > 3) e.push([x, y]); return arc.apply(this, arguments); }; C.fillText = function(q, x, y){ if(q === '+') p.push([x, y]); return ft.apply(this, arguments); };
  const a = tag(ur), b = tag(ur + .01); C.arc = arc; C.fillText = ft; Object.assign(s, foer); const d = (u, v) => { let ned = 0, op = 0; u.forEach((q, i) => { const w = v[i]; if(!w) return; const dy = w[1] - q[1]; if(Math.abs(dy) > .01 && Math.abs(dy) < 30) dy > 0 ? ned++ : op++; }); return ned > 3*op ? 'ned' : op > 3*ned ? 'op' : ned + '/' + op; }; return [d(a[0], b[0]), d(a[1], b[1])]; };
const skyd = (page, id, v) => page.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input', {bubbles:true})); }, [id, v]);
const txt = (page, id) => page.evaluate(id => document.getElementById(id).innerText.replace(/\s+/g, ' ').trim(), id);
const god = (page, id) => page.evaluate(id => { const c = document.getElementById(id).classList; return c.contains('god') ? 1 : c.contains('skidt') ? 0 : null; }, id);
const slut = (page, id) => page.waitForFunction(id => LOD.sc[id].t >= LOD.sc[id].slut, id, {timeout:60000});
const spol = async (page, id) => { await page.evaluate(id => { const s = LOD.sc[id]; s.t = Math.max(s.t, s.slut - .08); }, id); await slut(page, id); };

(async () => {
  const t = A.test('30 svejsning'), b = await A.browser();

  /* ---------- de fire metoder, inde og i blæst ---------- */
  const metode = async () => {
    const {page, ctx, fejl, net} = await A.aaben(b, 1366, 680); await A.vis(page, ['lod', 'metode']); await page.waitForTimeout(80); let n = 0;
    for(const k in MET){ const [nr, gas, smelter, blaest, metal, navne] = MET[k];
      for(const vejr of ['stille', 'blaest']){ const hvor = k + ', ' + vejr + ': ', ok = vejr === 'stille' || !!blaest; await A.mus(page, '#lodMetS [data-v="' + vejr + '"]'); await A.mus(page, '#lodMetV [data-v="' + k + '"]'); t.lig(await god(page, 'lodMetUd'), null, hvor + 'dommen venter, til der er svejst');
        if(n++) await spol(page, 'lodMetCv'); else await slut(page, 'lodMetCv'); const u = await txt(page, 'lodMetUd'), T = await page.evaluate(LAES, 'lodMetCv'), al = await page.evaluate(() => document.getElementById('lodMetCv').getAttribute('aria-label'));
        t.lig(await god(page, 'lodMetUd'), +ok, hvor + 'dommen'); t.sand(u.includes(ok ? '✓ Tæt.' : '✗ Porer.'), hvor + 'teksten siger ' + (ok ? 'tæt' : 'porer')); t.lig([T.includes('tæt'), T.includes('porer'), T.includes('← vind')], [ok, !ok, vejr === 'blaest'], hvor + 'tegningen siger det samme'); t.sand(al.includes(ok ? 'er tæt' : 'fuld af porer') && al.includes(k), hvor + 'og det gør oplæsningen også');
        if(vejr === 'stille'){ const F = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('#lodMetUd dt')].map(e => [e.textContent, e.nextElementSibling.textContent.replace(/\u00a0/g, ' ')])));
          t.sand(u.includes('nr. ' + nr), k + ': nummeret er ' + nr); t.sand(gas.test(F['Dækgas']), k + ': dækgassen (' + F['Dækgas'] + ')'); t.lig(!/ikke smelter/.test(F.Elektrode), !!smelter, k + ': ' + (smelter ? 'elektroden smelter' : 'nålen smelter ikke')); t.sand(T.includes(metal) && navne.every(q => T.includes(q)), k + ': tegningen har navne på det hele'); } } }
    /* hvad er der i gassen? CO kommer først, når der er gættet */
    const G = async k => { await page.evaluate(k => { LOD.met = k; LOD.vejr = 'stille'; }, k); return page.evaluate(GAS, 4); };
    let g = await G('TIG'); t.lig([g.CO2, g.CO, g.Ar > 30], [0, 0, true], 'TIG: kun argon'); g = await G('MIG'); t.lig([g.CO2, g.CO, g.Ar > 30], [0, 0, true], 'MIG: kun argon'); g = await G('MMA'); t.lig([g.CO2 > 15, g.CO, g.Ar], [true, 0, 0], 'MMA: CO₂ fra belægningen og ingen argon');
    g = await G('MAG'); const del = (g.CO2 - 1)/(g.CO2 - 1 + g.Ar - 1); t.sand(g.CO === 0 && del > .14 && del < .24, 'MAG: ca. 18 % CO₂ på tegningen (' + (100*del).toFixed(0) + ' %), og før gættet går den ikke i stykker'); await page.evaluate(() => lodMetNy(false)); t.sand(/Gæt nedenfor/.test(await txt(page, 'lodMetUd')) && !/2 CO \+/.test(await txt(page, 'lodMetUd')), 'MAG: skemaet venter på gættet');
    await A.rolig(page); await page.click('#gaet-lodmetode .gaet-svar button:nth-child(3)'); t.sand(/2 CO₂ → 2 CO \+ O₂/.test(await txt(page, 'lodMetUd')), 'MAG: skemaet kommer, når der er gættet'); g = await G('MAG'); t.sand(g.CO > 1 && g.CO2 > 1, 'MAG: nu går CO₂ i stykker i lysbuen (' + JSON.stringify(g) + ')'); { const T = await page.evaluate(LAES, 'lodMetCv'); t.sand(['CO', 'oxygen', 'SiO₂'].every(q => T.includes(q)), 'MAG: de nye stoffer har navne'); }
    t.sand(/rigtigt/i.test(await txt(page, 'gaet-lodmetode')), 'aluminium og CO₂: tredje svar er det rigtige'); t.lig(net, [], 'ingen netkald'); A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- hvad vælger du? ---------- */
  const job = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 680); await A.vis(page, ['lod', 'metode']); await page.waitForTimeout(80); const grunde = new Set();
    for(let i = 0; i < JOB.length; i++){ const [q, ret] = JOB[i], k = 'opgave ' + (i + 1) + ': '; await A.mus(page, '#lodMetOpg [data-nr="' + i + '"]'); let u = await txt(page, 'lodMetOpg'); t.sand(q.test(u) && !/Rigtigt|Ikke det bedste/.test(u), k + 'teksten står der uden svar'); t.lig(await page.evaluate(() => document.querySelectorAll('#lodMetOpg .vak-svar button').length), 5, k + 'fem muligheder');
      for(const v of VALG.filter(v => v !== ret)){ await page.evaluate(v => document.querySelector('#lodMetOpg [data-v="' + v + '"]').click(), v); u = await txt(page, 'lodMetOpg'); const g = u.split('Ikke det bedste valg.')[1] || ''; t.sand(g.length > 20 && !u.includes('Rigtigt.'), k + v + ' er ikke det bedste, og der står hvorfor'); grunde.add(i + g); }
      t.sand((await page.evaluate(() => document.getElementById('opgmrk-lodmet').textContent)).includes(i ? i + ' af 6' : '6'), k + 'et forkert svar tæller ikke'); await A.mus(page, '#lodMetOpg [data-v="' + ret + '"]'); u = await txt(page, 'lodMetOpg'); t.sand((u.split('Rigtigt.')[1] || '').length > 20, k + ret + ' er rigtigt, og der står hvorfor'); t.sand((await page.evaluate(() => document.getElementById('opgmrk-lodmet').textContent)).includes(i === 5 ? 'ALLE 6' : i + 1 + ' af 6'), k + 'tælleren'); }
    t.lig(grunde.size, 24, 'hvert forkert svar har sin egen grund');
    await page.focus('#lodMetOpg [data-nr="1"]'); await page.keyboard.press('Enter'); t.lig(await page.evaluate(() => [LOD.job, document.activeElement.dataset.nr]), [1, '1'], 'tastatur: fokus bliver på opgaven'); await page.focus('#lodMetOpg [data-v="MIG"]'); await page.keyboard.press('Enter'); t.lig(await page.evaluate(() => document.activeElement.dataset.v), 'MIG', 'tastatur: fokus bliver på svaret'); t.sand((await page.evaluate(() => document.getElementById('opgmrk-lodmet').textContent)).includes('ALLE 6'), 'en løst opgave bliver ved med at være løst');
    A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- TIG: hvor meget strøm? ---------- */
  const strom = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 680); await A.vis(page, ['lod', 'svejs']); await page.waitForTimeout(80); const G = await page.evaluate(() => { const e = document.getElementById('lodSvA'); return [+e.min, +e.max, +e.value]; });
    t.sand(G[2] < 60, 'skyderen begynder for lavt, så eleven selv skal finde strømmen (' + G[2] + ')');
    for(const ror of ['sort', 'rustfri']){ const S = []; await A.mus(page, '#lodSvRor [data-v="' + ror + '"]'); await A.mus(page, '#lodSvBag [data-v="argon"]');
      for(let a = G[0]; a <= G[1]; a += 5){ await skyd(page, 'lodSvA', a); const r = await page.evaluate(() => { const s = LOD.sc.lodSvCv; const foer = document.getElementById('lodSvUd').className; s.t = s.slut; lodSvUd(); return [foer, document.getElementById('lodSvUd').innerText, document.getElementById('lodSvAud').textContent, document.getElementById('lodSvUd').classList.contains('god')]; }), T = await page.evaluate(LAES, 'lodSvCv');
        const d = /✗ Roden er ikke smeltet/.test(r[1]) ? 'kold' : /✗ Smelten falder igennem/.test(r[1]) ? 'hul' : 'ok'; S.push([a, d]); if(r[0] !== 'lod-dom' || r[2] !== a + ' ampere' || r[3] !== (d === 'ok') || T.includes('ikke smeltet') !== (d === 'kold') || T.includes('hul') !== (d === 'hul') || T.includes('tæt') !== (d === 'ok')) t.sand(false, ror + ', ' + a + ' A: tekst og tegning passer ikke sammen: ' + JSON.stringify([r, d])); }
      const ok = S.filter(q => q[1] === 'ok').map(q => q[0]), r = S.map(q => q[1]).join(' '); t.sand(/^(kold )+(ok )+(hul ?)+$/.test(r), ror + ': først for koldt, så rigtigt, så for varmt'); t.sand(ok[0] <= AMP[ror][0] && ok[ok.length - 1] >= AMP[ror][1] && ok[0] >= AMP[ror][0]*.75 && ok[ok.length - 1] <= AMP[ror][1]*1.25, ror + ': ' + ok[0] + '–' + ok[ok.length - 1] + ' A ligger om tommelfingerreglen'); }
    /* som en elev */
    await A.mus(page, '#lodSvRor [data-v="sort"]'); await A.mus(page, '#lodSvBag [data-v="luft"]'); await skyd(page, 'lodSvA', 40); await A.mus(page, '#lodSvGo'); await page.waitForTimeout(300); t.sand(!/✓|✗/.test(await txt(page, 'lodSvUd')), 'dommen venter, mens der bliver svejst'); await slut(page, 'lodSvCv'); let u = await txt(page, 'lodSvUd'); t.sand(/✓ Ingen porer/.test(u) && /✗ Roden er ikke smeltet.*mere strøm/.test(u) && !/Tæt svejsning/.test(u), '40 A: ingen porer, men roden er ikke smeltet');
    await page.focus('#lodSvA'); for(let i = 0; i < 8; i++) await page.keyboard.press('ArrowRight'); t.lig(await page.evaluate(() => [LOD.amp, LOD.sc.lodSvCv.t]), [80, 0], 'piletasterne skruer op til 80 A, og røret er nyt igen'); t.lig(await god(page, 'lodSvUd'), null, 'den gamle dom er væk'); await A.mus(page, '#lodSvGo'); await spol(page, 'lodSvCv'); u = await txt(page, 'lodSvUd'); t.sand(/✓ Tæt svejsning/.test(u) && /✓/.test(u.split('Tæt svejsning')[1]), '80 A: tæt, og roden er i orden'); t.lig(await god(page, 'lodSvUd'), 1, '80 A: dommen');
    await skyd(page, 'lodSvA', 40); await A.mus(page, '#lodSvGas [data-v="ingen"]'); await A.mus(page, '#lodSvGo'); await spol(page, 'lodSvCv'); u = await txt(page, 'lodSvUd'); t.sand(/✗ Porer/.test(u) && /✗ Roden er ikke smeltet/.test(u), 'uden gas og med for lidt strøm er der to fejl');
    A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- lysbuen: 2 metaller × 3 slags strøm ---------- */
  const lys = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 680); await A.vis(page, ['lod', 'lys']); await page.waitForTimeout(80); let n = 0;
    for(const m of ['staal', 'alu']) for(const p of ['minus', 'plus', 'veksel']){ const [ok, naal, brudt, smelter] = LYS[m + '-' + p], hvor = m + ', ' + p + ': '; await A.mus(page, '#lodLyM [data-v="' + m + '"]'); await A.mus(page, '#lodLyP [data-v="' + p + '"]'); const T0 = await page.evaluate(LAES, 'lodLyCv');
      t.lig([await god(page, 'lodLyUd'), T0.filter(q => q === '?').length, T0.some(q => /brudt|hel$|smelter|elektroner/.test(q))], [null, 2, false], hvor + 'intet svar, før lysbuen er tændt'); await A.mus(page, '#lodLyGo'); if(n++) await spol(page, 'lodLyCv'); else await slut(page, 'lodLyCv');
      const u = await txt(page, 'lodLyUd'), T = await page.evaluate(LAES, 'lodLyCv'); t.lig(await god(page, 'lodLyUd'), ok, hvor + 'dommen'); t.lig(T.filter(q => /^ca\. /.test(q)), ['ca. ' + naal + ' %', 'ca. ' + (100 - naal) + ' %'], hvor + 'varmen i nålen og i metallet'); t.sand(T.includes(m === 'alu' ? 'i aluminiummet' : 'i stålet'), hvor + 'metallets navn');
      t.lig([T.includes('hinden er brudt'), T.includes('hinden er hel'), T.includes('nålen smelter')], [!!brudt, m === 'alu' && !brudt, !!smelter], hvor + 'hinden og nålen på tegningen'); t.lig([/nålen smelter/i.test(u.split('.')[0]), /hinden er væk/i.test(u)], [!!smelter, !!brudt], hvor + 'teksten siger det samme');
      const V = [await page.evaluate(VEJ, .2), await page.evaluate(VEJ, 1.7)], vent = q => q ? ['ned', 'op'] : ['op', 'ned']; t.lig(V, [vent(p !== 'plus'), vent(p === 'minus')], hvor + 'elektronerne løber mod plus, ionerne mod minus'); }
    await A.rolig(page); await page.click('#gaet-lodlys .gaet-svar button:nth-child(2)'); t.sand(/rigtigt/i.test(await txt(page, 'gaet-lodlys')), 'nålen som plus: andet svar er det rigtige'); const x = await page.evaluate(() => document.getElementById('ufp-lod-lys').textContent.replace(/\s+/g, ' ')); t.sand(/Ar → Ar⁺ \+ e⁻/.test(x) && /2\.070 °C/.test(x) && /660 °C/.test(x), 'ioniseringen og de to smeltepunkter står der');
    A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- et gæt med musen slår igennem med det samme, også ved flammen ---------- */
  const gaet = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 680); await A.vis(page, ['lod', 'flamme']); await page.waitForTimeout(80); const oplaes = () => page.evaluate(() => document.getElementById('lodFlamCv').getAttribute('aria-label')), foer = await oplaes(); await A.rolig(page); await page.click('#gaet-lodflamme .gaet-svar button:nth-child(1)'); 
    t.lig([/fra luften/.test(foer), /fra luften/.test(await oplaes())], [false, true], 'flammen: oplæsningen af tegningen bliver opdateret af gættet'); await A.vis(page, ['lod', 'metode']); await page.evaluate(() => { LOD.met = 'MAG'; lodMetNy(false); }); await A.rolig(page); await page.click('#ufp-lod-metode .gaet-vent button'); t.sand(/2 CO₂ → 2 CO \+ O₂/.test(await txt(page, 'lodMetUd')), '»Vis den nu« viser også skemaet');
    A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- pladsen: opgaven, svarene og de ni afsnit ---------- */
  const plads = async ([w, h]) => {
    const {page, ctx, fejl} = await A.aaben(b, w, h);
    for(const k of ['metode', 'svejs', 'lys']){ await A.vis(page, ['lod', k]); await page.waitForTimeout(100);
      const m = await page.evaluate(k => { const p = document.getElementById('ufp-lod-' + k), r = e => e.getBoundingClientRect(), o = p.querySelector('.vak-opg'); return {uf:new Set([...document.querySelectorAll('#ufr-lod .uf-knap')].map(e => Math.round(r(e).top))).size, opg:o ? Math.round(r(o).bottom) : 0, h:Math.round(r(p.querySelector('canvas')).height), over:[...p.querySelectorAll('.lod-styr button,.lod-dom,.vak-opg button')].filter(e => e.scrollWidth > e.clientWidth + 1).length}; }, k), hvor = w + '×' + h + ', ' + k + ': ';
      t.lig(m.uf, 1, hvor + 'de ni afsnit står på én linje'); t.sand(m.opg <= h, hvor + 'opgaven er på skærmen (' + m.opg + ')'); t.sand(m.h >= 180, hvor + 'tegningen er stor nok (' + m.h + ')'); t.lig(m.over, 0, hvor + 'ingen tekst er klippet over'); }
    /* den længste forklaring (MAG, når der er gættet) skal holde sig over pladen */
    await A.vis(page, ['lod', 'metode']); await page.evaluate(() => { gaetVaelg('lodmetode', 2); LOD.met = 'MAG'; lodMetNy(false); }); const Y = await page.evaluate(() => { const g = CanvasRenderingContext2D.prototype, ft = g.fillText, ud = {}; g.fillText = function(s, x, y){ ud[s] = y; return ft.apply(this, arguments); }; lodTegn('lodMetCv'); g.fillText = ft; return ud; }); t.sand(Y['sort stål'] - Y['SiO₂'] > 25, w + '×' + h + ': forklaringen på tegningen står over pladen (' + Math.round(Y['sort stål'] - Y['SiO₂']) + ')');
    A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- det, der skal stå der ---------- */
  const tekst = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 680); await A.vis(page, ['lod', 'svejs']); const x = await page.evaluate(() => ['metode', 'svejs', 'lys'].map(k => document.getElementById('ufp-lod-' + k).textContent.replace(/\s+/g, ' ')));
    t.sand(/CaCO₃ → CaO \+ CO₂/.test(x[0]) && /Si \+ O₂ → SiO₂/.test(x[0]) && /3 O₂ → 2 O₃/.test(x[0]) && /chrom\(VI\), som giver kræft/.test(x[0]), 'kemien i slagge, glasøer, ozon og røg'); t.sand(/40 ampere pr\. millimeter/.test(x[1]) && /10–20 % mindre/.test(x[1]) && /COCl₂, som er dødeligt giftig/.test(x[1]) && /regneeksempel/.test(x[1]), 'tommelfingerreglen, fosgen og at grænserne er et regneeksempel');
    for(let i = 0; i < 3; i++) t.sand(/Kilder.*(TWI|ESAB)/.test(x[i]), 'afsnit ' + (6 + i) + ' har kilder'); t.lig(await page.evaluate(() => [Object.keys(QZ_EMNE).length, QZ.filter(q => /^(lod|svejs)/.test(q.t)).length]), [13, 0], 'quizzen er ikke rørt'); A.ingenFejl(t, fejl); await ctx.close();
  };

  await Promise.all([metode(), (async () => { await job(); await tekst(); await gaet(); })(), strom(), lys(), (async () => { for(const s of SKAERME) await plads(s); })()]);
  await b.close(); t.slut();
})();
