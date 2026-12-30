/* Test 29: Tæthedsprøvning og evakuering. Facit står her: hvilken gas der gør hvad, om anlæggene er tætte, vandets
   damptryk (CoolProp/IAPWS), kurverne i hold-testen og rækkefølgen i arbejdet. */
const A = require('./app.cjs');
const SKAERME = [[1366, 680], [1536, 730], [1920, 950], [1280, 640]], AFSNIT = ['gas', 'prove', 'laek', 'vand', 'pumpe', 'hold', 'job'];
const GAS = {O2:/brand/, luft:/vand/, km:/væske/, N2:/lader alt andet være/};
/* [start i bar overtryk, °C, °C næste morgen, tæt?, hvad rigtig nitrogen viser i et tæt rør (CoolProp)] */
const PROVE = [[30, 20, 10, 1, 28.86], [30, 20, 20, 0, 30], [25, 22, 7, 1, 23.6], [28, 25, 15, 0, 26.96], [20, 10, 22, 0, 20.94], [35, 15, 25, 1, 36.33]];
const DAMP = {1:6.571, 5:8.726, 20:23.393, 40:73.849};                                  // mbar
const HOLD = ['taet', 'fugt', 'laek', 'fugt', 'laek', 'fugt'];
const JOB = ['n2', 'saebe', 'vent', 'slip', 'sug', 'hold', 'koel', 'start'];
/* det, der ville røbe svaret, hvis det stod fremme, før der er gættet */
const ROEBER = {prove:/lige mange|langsommere|koldere/i, laek:/hinde|hoved|hale/i, vand:/koldere|længere ned|damptryk/i, pumpe:/koger|damptryk/i, hold:/flader|ret linje|enten/i};
const GAET = {prove:'vakprove', laek:'vaklaek', vand:'vakvand', pumpe:'vakpump', hold:'vakhold'}, RIGTIG = {prove:1, laek:2, vand:2, pumpe:2, hold:2};

const LAES = id => { const g = CanvasRenderingContext2D.prototype, ft = g.fillText, T = []; g.fillText = function(s){ T.push(String(s)); return ft.apply(this, arguments); }; lodTegn(id); g.fillText = ft; return T; };
/* molekylerne på ét lærred: hvor mange af hver slags */
const MOL = id => { const N = ['lodN2', 'lodO2m', 'mtVand', 'vakKm', 'vakBoble'], gl = N.map(n => window[n]), ud = {}; N.forEach((n, i) => { ud[n] = 0; window[n] = function(g){ if(g.globalAlpha > .02) ud[n]++; return gl[i].apply(this, arguments); }; }); lodTegn(id); N.forEach((n, i) => { window[n] = gl[i]; }); return ud; };
const skyd = (page, id, v) => page.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input', {bubbles:true})); }, [id, v]);
const txt = (page, id) => page.evaluate(id => document.getElementById(id).innerText.replace(/\s+/g, ' ').trim(), id);
const god = (page, id) => page.evaluate(id => { const c = document.getElementById(id).classList; return c.contains('god') ? 1 : c.contains('skidt') ? 0 : null; }, id);
const mrk = (page, id) => page.evaluate(id => document.getElementById('opgmrk-' + id).textContent, id);
const slut = (page, id) => page.waitForFunction(id => LOD.sc[id].t >= LOD.sc[id].slut, id, {timeout:60000});
const spol = async (page, id) => { await page.evaluate(id => { const s = LOD.sc[id]; s.t = Math.max(s.t, s.slut - .08); }, id); await slut(page, id); };

(async () => {
  const t = A.test('29 vakuum'), b = await A.browser();

  /* ---------- fanen og valget af gas ---------- */
  const gas = async () => {
    const {page, ctx, fejl, net} = await A.aaben(b, 1366, 680); await A.vis(page, ['lod', null]); await page.waitForTimeout(80); await A.mus(page, '#tab-vak');
    t.sand(await page.evaluate(() => document.getElementById('view-vak').getClientRects().length > 0 && document.querySelector('#tab-vak').classList.contains('active') && document.getElementById('view-lod').getClientRects().length === 0), 'fanen åbner under Køleteknik');
    t.lig(await page.evaluate(() => document.querySelectorAll('#ufr-vak .uf-knap').length), 7, 'fanen har syv afsnit'); let n = 0;
    for(const k in GAS){ await A.mus(page, '#vakGas [data-v="' + k + '"]'); t.lig((await page.evaluate(LAES, 'vakGasCv')).includes('0,0 bar'), true, k + ': ventilen er lukket, til der er svaret'); t.lig(await page.evaluate(() => document.querySelectorAll('#vakGasUd .vak-svar button').length), 4, k + ': fire svar');
      const valg = n % 2 ? k : 'N2'; await A.mus(page, '#vakGasUd [data-v="' + valg + '"]'); const u = await txt(page, 'vakGasUd'); t.lig(await god(page, 'vakGasUd'), valg === k ? 1 : 0, k + ': dommen'); t.sand(GAS[k].test(u.split('.')[0]), k + ': det rigtige bliver sagt (' + u.slice(0, 60) + ')'); n++; t.sand((await mrk(page, 'vakgas')).includes(n === 4 ? 'ALLE 4' : n + ' af 4'), k + ': tælleren');
      if(n === 1) await slut(page, 'vakGasCv'); else await spol(page, 'vakGasCv'); const T = await page.evaluate(LAES, 'vakGasCv'), M = await page.evaluate(MOL, 'vakGasCv');
      t.sand(T.includes({O2:'0,0 bar', luft:'10,0 bar', km:'4,7 bar', N2:'30,0 bar'}[k]), k + ': manometeret til sidst'); if(k === 'N2') t.sand(M.lodN2 > 30 && !M.lodO2m && !M.mtVand, 'nitrogen: kun N₂ i røret'); if(k === 'luft') t.sand(M.lodN2 > 2.5*M.lodO2m && M.lodO2m > 1 && M.mtVand > 0, 'luft: mest N₂, noget O₂ og lidt H₂O (' + JSON.stringify(M) + ')'); }
    await A.mus(page, '#vakGasUd [data-igen]'); t.sand(await page.evaluate(() => LOD.sc.vakGasCv.t < 1), '»Se det igen« begynder forfra');
    await A.vis(page, ['kemi', null]).catch(() => {}); t.lig(net, [], 'ingen netkald'); A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- trykprøven ---------- */
  const prove = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 680); await A.vis(page, ['vak', 'prove']); await page.waitForTimeout(80); const man = async () => (await page.evaluate(LAES, 'vakPrCv')).filter(s => / bar$/.test(s)).map(s => +s.replace(' bar', '').replace(',', '.'));
    for(const T of [-5, 0, 10, 20, 35]){ await skyd(page, 'vakT', T); const ven = 31.013*(T + 273.15)/293.15 - 1.013, [m] = await man(); t.sand(Math.abs(m - ven) <= .1, T + ' °C: manometeret viser ' + m + ', idealgasloven giver ' + ven.toFixed(2)); }
    const antal = async T => { await skyd(page, 'vakT', T); return (await page.evaluate(MOL, 'vakPrCv')).lodN2; }; t.lig(await antal(-5), await antal(35), 'der er lige mange molekyler, uanset temperaturen');
    for(let i = 0; i < 6; i++){ const [p, T1, T2, taet, rigtig] = PROVE[i], R = (p + 1.013)*(T2 + 273.15)/(T1 + 273.15) - 1.013, k = 'opgave ' + (i + 1) + ': ', s = v => v.toFixed(1).replace('.', ',');
      if(i % 2) await A.mus(page, '#vakPrOpg [data-nr="' + i + '"]'); else await page.evaluate(i => document.querySelector('#vakPrOpg [data-nr="' + i + '"]').click(), i); let u = await txt(page, 'vakPrOpg'); t.sand(u.includes('Start: ' + s(p) + ' bar ved ' + T1 + ' °C') && u.includes(T2 + ' °C'), k + 'tallene står der'); t.lig(await man(), [p], k + 'manometeret viser starttrykket'); t.sand(!/tæt:|Manometeret viser/.test(u), k + 'aflæsningen venter, til der er regnet');
      const proev = async v => { await page.fill('#vakPrInd', String(v)); await page.keyboard.press('Enter'); return txt(page, 'vakPrOpg'); };
      t.sand(/Skriv et tal/.test(await proev('abc')), k + 'tekst bliver afvist venligt'); if(T1 !== T2){ t.sand(/Læg 273 til/.test(await proev(s(p*T2/T1))), k + 'regnet med °C'); t.sand(/byttet om/.test(await proev(s((p + 1)*(T1 + 273)/(T2 + 273) - 1))), k + 'temperaturerne byttet om'); t.sand(/træk 1 fra/.test(await proev(s(R + 1))), k + 'glemt at trække 1 fra'); t.sand(await page.evaluate(() => !!document.querySelector('#vakPrOpg [data-vis]')), k + 'udregningen kan vises efter flere forsøg'); }
      u = await proev(s(R)); t.sand(/Rigtigt/.test(u), k + s(R) + ' er rigtigt'); await page.waitForFunction(T => Math.abs(VAK.Tvis - T) < .01, T2, {timeout:15000}); const [nu] = await man(); t.lig(Math.abs(nu - rigtig) <= .1, !!taet, k + 'aflæsningen ' + nu + ' passer ' + (taet ? '' : 'ikke ') + 'med et tæt rør (' + rigtig + ')');
      const valg = i % 3 === 1 ? 1 - taet : taet; t.lig((await page.evaluate(MOL, 'vakPrCv')).lodN2, 44, k + 'ingen læk på tegningen, før der er svaret'); await A.rolig(page); await page.click('#vakPrOpg [data-dom="' + valg + '"]'); u = await txt(page, 'vakPrOpg'); t.sand(u.includes((valg === taet ? 'Rigtigt' : 'Nej') + ': anlægget er ' + (taet ? 'tæt' : 'utæt')), k + 'dommen'); t.lig((await page.evaluate(LAES, 'vakPrCv')).includes('læk'), !taet, k + 'lækken er tegnet, når der er en');
      t.sand((await mrk(page, 'vakprove')).includes(i === 5 ? 'ALLE 6' : (i + 1) + ' af 6'), k + 'tælleren'); }
    t.sand(/skulle være steget/.test(await page.evaluate(() => { document.querySelector('#vakPrOpg [data-nr="4"]').click(); return document.getElementById('vakPrOpg').innerText; })), 'opgave 5: samme tryk, men varmere, er også en læk');
    await page.evaluate(() => document.querySelector('#vakPrOpg .vak-nr .on').click()); t.lig(await page.evaluate(() => [VAK.opg, document.getElementById('vakT').disabled]), [null, false], 'et klik mere på opgaven giver skyderen fri');
    A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- find lækken ---------- */
  const laek = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 680); await A.vis(page, ['vak', 'laek']); await page.waitForTimeout(80);
    for(const hul of [[0, 5], [7, 2]]){ await page.evaluate(hul => { vakLkNy(); VAK.hul = hul; }, hul); const taette = [0, 1, 2, 3, 4, 5, 6, 7].filter(i => !hul.includes(i)), hvor = hul.join('+') + ': ';
      for(const i of taette) await A.mus(page, '#vakLkKnap [data-i="' + i + '"]'); await page.waitForTimeout(700); t.lig(await page.evaluate(() => VAK.fundet.size), 0, hvor + 'de seks tætte giver ingen lækker'); t.lig((await page.evaluate(MOL, 'vakLkCv')).vakBoble, 0, hvor + 'og ingen bobler');
      await A.mus(page, '#vakLkKnap [data-i="' + hul[1] + '"]'); await A.mus(page, '#vakLkKnap [data-i="' + hul[0] + '"]'); await page.waitForFunction(() => VAK.fundet.size === 1, null, {timeout:20000}); t.lig(await page.evaluate(() => [...VAK.fundet]), [hul[0]], hvor + 'den store læk viser sig først, selv om den lille blev smurt først'); t.sand((await page.evaluate(MOL, 'vakLkCv')).vakBoble > 1, hvor + 'der er bobler');
      await page.waitForFunction(() => VAK.fundet.size === 2, null, {timeout:20000}); t.sand(/Slip trykket ud, før/.test(await txt(page, 'vakLkTxt')), hvor + 'når begge er fundet: tryk af, før der loddes'); t.sand((await txt(page, 'vakLkTal')).startsWith('2 af 2'), hvor + 'tælleren'); }
    const S = new Set(); for(let i = 0; i < 40; i++) S.add(await page.evaluate(() => { document.querySelector('#vakLkTal button').click(); return VAK.hul[0] === VAK.hul[1] ? 'ens' : VAK.hul.join(); })); t.sand(!S.has('ens') && S.size > 10, '»Nyt anlæg« flytter de to lækker (' + S.size + ' forskellige)'); t.sand((await txt(page, 'vakLkTal')).startsWith('0 af 2'), 'og begynder forfra');
    await page.evaluate(() => gaetVaelg('vaklaek', 2)); await page.waitForFunction(() => document.getElementById('vakHiCv').width > 300 && LOD.sc.vakHiCv.B > 0, null, {timeout:5000}); const T = await page.evaluate(LAES, 'vakHiCv'); t.sand(['sæbe', 'vand', 'nitrogen inde i boblen', 'luft udenfor'].every(q => T.includes(q)), 'sæbehinden er tegnet med navne');
    A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- vand i vakuum ---------- */
  const vand = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 680); await A.vis(page, ['vak', 'vand']); await page.waitForTimeout(80);
    for(const T in DAMP){ const p = await page.evaluate(T => vakPs(T), +T); t.sand(Math.abs(p/DAMP[T] - 1) < .002, 'damptryk ved ' + T + ' °C: ' + p.toFixed(2) + ' mod ' + DAMP[T]); }
    let n = 0; for(const T of [20, 5, 40]){ await A.mus(page, '#vakVaT [data-v="' + T + '"]'); t.lig(await page.evaluate(() => VAK.vaP), 1013, T + ' °C: trykket begynder forfra'); let sidste = null, foerste = null;
      for(let v = 0; v <= 110; v++){ const r = await page.evaluate(v => { const e = document.getElementById('vakVaP'); e.value = v; e.dispatchEvent(new Event('input')); return [VAK.vaP, /^Vandet koger ved/.test(document.getElementById('vakVaUd').innerText)]; }, v); if(r[1]){ foerste = r[0]; break; } sidste = r[0]; }
      t.sand(foerste <= DAMP[T]*1.002 && sidste > DAMP[T]*.998, T + ' °C: vandet begynder at koge mellem ' + sidste.toFixed(1) + ' og ' + foerste.toFixed(1) + ' mbar'); n++; t.sand((await mrk(page, 'vakvand')).includes(n === 3 ? 'ALLE 3' : n + ' af 3'), T + ' °C: tælleren');
      const L = await page.evaluate(LAES, 'vakVaCv'); t.sand(L.includes('Vandet koger') && L.includes(String(DAMP[T] < 10 ? DAMP[T].toFixed(1).replace('.', ',') : Math.round(DAMP[T]))), T + ' °C: punktet kommer på grafen'); t.lig(L.includes('damp'), n === 3, T + ' °C: kurven kommer, når alle tre er fundet'); t.sand((await page.evaluate(MOL, 'vakVaCv')).mtVand > 9, T + ' °C: dampen er tegnet'); }
    await skyd(page, 'vakVaP', 0); t.sand((await page.evaluate(LAES, 'vakVaCv')).includes('Vandet koger ikke'), 'med 1.013 mbar koger det ikke');
    /* tallene i forklaringen: pV = nRT */
    const L = (g, T, mbar) => g/18.015*83.1446*(T + 273.15)/mbar, x = await page.evaluate(() => document.querySelector('#view-vak').textContent.replace(/\s+/g, ' ')), naer = (a, b) => Math.abs(a/b - 1) < .025;
    t.sand(/23 mbar er det 58 liter, og ved 1 mbar er det 1\.350 liter/.test(x) && naer(58, L(1, 20, 23.39)) && naer(1350, L(1, 20, 1)), 'rumfanget af 1 g damp passer med pV = nRT'); t.sand(/1\.470 liter damp ved 5 °C, men kun 200 liter ved 40 °C/.test(x) && naer(1470, L(10, 5, DAMP[5])) && naer(200, L(10, 40, DAMP[40])), 'rumfanget af 10 g damp passer med pV = nRT');
    A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- evakueringen ---------- */
  const pumpe = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 680); await A.vis(page, ['vak', 'pumpe']); await page.waitForTimeout(80);
    const M = await page.evaluate(() => { const ud = {}; for(const V of ['toer', 'vand']) for(const T of [5, 20, 40]) for(const S of ['tynd', 'tyk']){ Object.assign(VAK, {puV:V, puT:T, puS:S}); const q = vakSimNy(); let ud2 = 0, plateau = []; for(let m = 1; m <= 120; m++){ const f = q.min; vakSimFrem(q, m); if(q.vand > 0 && q.vand < q.v0*.6 && q.gas < 1) plateau.push(q.gas + q.damp); if(q.min === f) break; } ud[V + T + S] = {min:q.min, p:q.gas + q.damp, vand:q.vand/(q.v0 || 1), plateau:plateau.length ? [Math.min(...plateau), Math.max(...plateau)] : null, v0:q.v0}; } Object.assign(VAK, {puV:'vand', puT:20, puS:'tynd'}); return ud; });
    t.sand(M.toer5tynd.min < 25 && M.toer20tyk.min < 6 && Math.abs(M.toer5tynd.min - M.toer40tynd.min) < .1, 'et tørt anlæg er hurtigt tomt, uanset temperaturen'); t.sand(M.vand5tynd.vand > .1 && M.vand5tynd.min >= 119, 'koldt og tynd slange: der er vand tilbage efter to timer (' + M.vand5tynd.vand.toFixed(2) + ')');
    t.sand(M.vand40tynd.min < M.vand20tynd.min/2 && M.vand20tyk.min < M.vand20tynd.min/2 && M.vand40tyk.min < M.vand5tyk.min/4, 'varme og en tyk slange gør det hurtigere'); for(const T of [5, 20, 40]) for(const S of ['tynd', 'tyk']){ const q = M['vand' + T + S].plateau; t.sand(q[1] <= DAMP[T]*1.05 && q[0] >= DAMP[T]*.7, T + ' °C, ' + S + ': trykket står stille lige under vandets damptryk (' + q.map(v => v.toFixed(1)) + ')'); t.sand(Math.abs(M['vand' + T + S].v0/(10/18.015*83.1446*(T + 273.15)) - 1) < .002, T + ' °C, ' + S + ': 10 g vand'); }
    /* som en elev */
    t.lig(await page.evaluate(() => document.getElementById('vakPuN2').disabled), true, 'nitrogen kan ikke fyldes på, før pumpen har kørt'); await A.mus(page, '#vakPuGo'); await page.waitForFunction(() => VAK.sim && VAK.sim.min > 24, null, {timeout:30000}); let u = await txt(page, 'vakPuTxt'); t.sand(/Hvad holder det oppe/.test(u) && !/koger/.test(u), 'før gættet spørger teksten, hvad der holder trykket oppe'); t.lig((await page.evaluate(LAES, 'vakPuCv')).some(s => /koger/.test(s)), false, 'og grafen røber det ikke');
    await page.evaluate(() => gaetVaelg('vakpump', 2)); await page.waitForTimeout(60); await page.evaluate(() => vakPuUd()); t.sand(/mens vandet koger/.test(await txt(page, 'vakPuTxt')), 'efter gættet forklarer teksten det'); t.sand((await page.evaluate(LAES, 'vakPuCv')).includes('vand koger ved 23 mbar'), 'og grafen viser det tryk, vand koger ved');
    await page.evaluate(() => { const s = LOD.sc.vakPuCv; s.t = 11; }); await page.waitForFunction(() => vakPuFaerdig(VAK.sim), null, {timeout:30000}); await page.waitForTimeout(60); u = await txt(page, 'vakPuTxt'); const luft = async () => page.evaluate(() => VAK.sim.gas*VAK.sim.luft/1013), l0 = await luft(); t.sand(/tomt efter 6\d minutter/.test(u) && /1 ud af [1-4]\.\d00/.test(u), 'anlægget er tomt: ' + u);
    await A.mus(page, '#vakPuN2'); await page.waitForFunction(() => vakPuP(VAK.sim) > 950, null, {timeout:15000}); t.sand(await page.evaluate(() => VAK.sim.luft < .002), 'nitrogenet fortynder luften'); await page.waitForFunction(() => VAK.sim.n2 && !VAK.sim.stig && vakPuFaerdig(VAK.sim), null, {timeout:30000}); await page.waitForTimeout(60); const l1 = await luft(); t.sand(l1 < l0*l0*3 && l1 > l0*l0/3, 'to gange ned: 1/n · 1/n luft tilbage (' + (1/l0).toFixed(0) + ' → ' + (1/l1).toFixed(0) + ')'); t.sand(/million/.test(await txt(page, 'vakPuTxt')), 'teksten siger 1 ud af flere millioner');
    await A.mus(page, '#vakPuT [data-v="40"]'); await A.mus(page, '#vakPuGo'); await page.waitForTimeout(300); const li = await page.evaluate(() => [...document.querySelectorAll('#vakPuListe li')].map(e => e.textContent)); t.lig(li.length, 2, 'den gamle kurve bliver stående: ' + li.join(' | ')); t.sand(/20 °C, tynd slange, med nitrogen: tomt efter/.test(li[0]) && /40 °C, tynd slange: i gang/.test(li[1]), 'kurverne har navne');
    for(const T of [5, 20, 40, 5]){ await page.evaluate(T => { document.querySelector('#vakPuT [data-v="' + T + '"]').click(); vakPuStart(); vakSimFrem(VAK.sim, 30); }, T); } t.sand(await page.evaluate(() => VAK.spor.length <= 3 && new Set(VAK.spor.concat(VAK.sim).map(vakPuNavn)).size === VAK.spor.length + 1), 'højst tre gamle kurver, og ingen to ens');
    A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- hold-testen ---------- */
  const hold = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 680); await A.vis(page, ['vak', 'hold']); await page.waitForTimeout(80);
    const K = await page.evaluate(() => VAK_HO.map(o => ({T:o.T, art:o.art, p:[0, 5, 30, 55, 60].map(m => vakHoP(o, m))}))); t.lig(K.map(o => o.art), HOLD, 'de seks anlæg');
    K.forEach((o, i) => { const s0 = (o.p[1] - o.p[0])/5, s1 = (o.p[4] - o.p[3])/5, k = 'anlæg ' + (i + 1) + ': '; if(HOLD[i] === 'laek') t.sand(Math.abs(s1/s0 - 1) < 1e-9, k + 'en ret linje'); else t.sand(s1 < s0*.05, k + 'kurven flader ud'); if(HOLD[i] === 'fugt') t.sand(o.p[4] <= DAMP[o.T]*1.001 && o.p[4] > 1.5, k + 'ender ikke over vandets damptryk (' + o.p[4].toFixed(1) + ')'); if(HOLD[i] === 'taet') t.sand(o.p[4] < 1, k + 'holder sig under 1 mbar'); });
    for(let i = 0; i < 6; i++){ await A.mus(page, '#vakHoN [data-v="' + i + '"]'); if(i) await page.waitForTimeout(80); else await slut(page, 'vakHoCv'); const F = await page.evaluate(MOL, 'vakHoCv'), T0 = await page.evaluate(LAES, 'vakHoCv'), k = 'anlæg ' + (i + 1) + ': '; t.lig([F.lodN2 + F.lodO2m + F.mtVand, T0.includes('?'), T0.some(s => /koger ved/.test(s))], [0, true, false], k + 'røret er skjult, til der er svaret'); t.sand((await txt(page, 'vakHoUd')).includes(K[i].T + ' °C'), k + 'temperaturen står der');
      const valg = i % 2 ? HOLD[i] : ['taet', 'fugt', 'laek'][(['taet', 'fugt', 'laek'].indexOf(HOLD[i]) + 1) % 3]; await A.rolig(page); await page.click('#vakHoUd [data-v="' + valg + '"]'); t.lig(await god(page, 'vakHoUd'), i % 2, k + 'dommen'); const u = await txt(page, 'vakHoUd'), M = await page.evaluate(MOL, 'vakHoCv'); t.sand({taet:/må der kølemiddel på/, fugt:/tør nitrogen på, lun anlægget/, laek:/Find lækken med nitrogen under tryk/}[HOLD[i]].test(u), k + 'hvad gør du nu?');
      t.sand(HOLD[i] === 'fugt' ? M.mtVand > 2 && !M.lodO2m : HOLD[i] === 'laek' ? !M.mtVand && M.lodO2m > 0 && M.lodN2 > M.lodO2m : !M.mtVand && !M.lodO2m, k + 'røret viser det rigtige: ' + JSON.stringify(M)); }
    t.sand((await mrk(page, 'vakhold')).includes('ALLE 6'), 'alle seks er talt med'); A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- hele jobbet, og hvad der sker, når noget bliver sprunget over ---------- */
  const job = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 680); await A.vis(page, ['vak', 'job']); await page.waitForTimeout(80); const plan = () => page.evaluate(() => VAK.plan.slice()), svar = new Set(); let fork = 0;
    t.sand((await page.evaluate(() => [...document.querySelectorAll('#vakJoValg button')].map(e => e.dataset.k))).join() !== JOB.join(), 'trinnene står ikke i den rigtige rækkefølge');
    for(let i = 0; i < 8; i++){ for(const k of JOB.slice(i + 1)){ await page.evaluate(k => document.querySelector('#vakJoValg [data-k="' + k + '"]').click(), k); const u = await txt(page, 'vakJoUd'); fork += u.startsWith('Ikke endnu.') && u.length > 40 && (await plan()).length === i ? 1 : 0; svar.add(u); } await A.rolig(page); await A.mus(page, '#vakJoValg [data-k="' + JOB[i] + '"]'); t.lig(await plan(), JOB.slice(0, i + 1), 'trin ' + (i + 1) + ': ' + JOB[i]); }
    t.lig(fork, 28, 'hver gang et trin kommer for tidligt, står der hvorfor'); t.sand([...svar].some(u => /aldrig kompressoren i vakuum/.test(u)) && [...svar].some(u => /ikke komme ind i vakuumpumpen/.test(u)), 'start i vakuum og tryk på pumpen bliver nævnt'); t.lig(await god(page, 'vakJoUd'), 1, 'til sidst er anlægget klar'); await A.mus(page, '#vakJoUd [data-forfra]'); t.lig(await plan(), [], '»Forfra« tømmer planen');
    const p0 = 10.17, luft = 1.013*20/5*313.15/293.15; for(const k of ['vand', 'laek', 'luft']){ await page.evaluate(k => document.querySelector('#vakSp [data-v="' + k + '"]').click(), k); await page.evaluate(() => { LOD.sc.vakSpCv.t = 8; }); const u = await txt(page, 'vakSpUd'), M = await page.evaluate(MOL, 'vakSpCv'), T = await page.evaluate(LAES, 'vakSpCv');
      if(k === 'luft'){ t.sand(Math.abs(4.3 - luft) < .06 && Math.abs(14.5 - p0 - luft) < .06 && u.includes('10,2 + 4,3 = 14,5 bar'), 'luft: trykkene lægges sammen (' + (p0 + luft).toFixed(2) + ')'); t.sand(T.includes('14,5 bar abs') && M.lodN2 > 2.5*M.lodO2m && M.vakKm > 20, 'luft: tegningen siger det samme'); } if(k === 'vand') t.sand(/is/.test(u) && u.includes('ester + H₂O ⇌ syre + alkohol') && T.includes('is') && T.includes('syre') && T.includes('alkohol'), 'vand: is og syre'); if(k === 'laek') t.sand(/uden unødigt ophold/.test(u) && /24 timers drift/.test(u) && /artikel 4, stk\. 5/.test(u), 'læk: kravet om reparation og ny kontrol'); }
    await page.evaluate(() => document.querySelector('#vakSp [data-v="vand"]').click()); await page.evaluate(() => document.querySelector('#vakSpUd .nyt-link').click()); t.sand(await page.evaluate(() => document.getElementById('ufp-olie-hydro').getClientRects().length > 0), 'linket fører til Vand i olien');
    A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- forklaringerne venter, og kilderne er der ---------- */
  const tekst = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 680);
    for(const k in ROEBER){ await A.vis(page, ['vak', k]); await page.waitForTimeout(80); const foer = await page.evaluate(k => { const p = document.getElementById('ufp-vak-' + k), g = p.querySelector('[id^="gaet-"]'), s = g.style.display; g.style.display = 'none'; const x = p.innerText; g.style.display = s; return {x, f:p.querySelector('.gaet-forkl').getClientRects().length, svar:g.querySelectorAll('.gaet-svar button').length, cv:p.querySelector('canvas').id}; }, k);
      t.lig([foer.f, foer.svar], [0, 4], k + ': forklaringen venter på gættet'); const x = k === 'vand' || k === 'pumpe' ? foer.x.replace(/koge?r?( ikke| ved)?/g, '') : foer.x; t.lig(ROEBER[k].exec(x), null, k + ': teksten røber ikke svaret'); if(k !== 'vand') t.lig(ROEBER[k].exec((await page.evaluate(LAES, foer.cv)).join(' ')), null, k + ': tegningen røber det heller ikke');
      t.lig(await page.evaluate(id => GAET[id].svar.map(s => s.ok).indexOf(true), GAET[k]), RIGTIG[k], k + ': det rigtige svar'); await page.click('#ufp-vak-' + k + ' .gaet-svar button:nth-child(' + (RIGTIG[k] + 1) + ')'); await page.waitForTimeout(50); t.sand(await page.evaluate(k => { const p = document.getElementById('ufp-vak-' + k), q = s => p.querySelector(s).getBoundingClientRect(); return p.querySelector('.gaet-forkl').getClientRects().length > 0 && q('.lod-f').right <= q('.lod-h').left && q('.lod-f').top - q('.lod-v').bottom < 30 && q('.lod-f').top >= q('.lod-v').bottom; }, k), k + ': forklaringen kommer lige under tegningen'); }
    const L = await page.evaluate(() => { const rod = document.getElementById('view-vak'); return {h:[...rod.querySelectorAll('a[href^="http"]')].map(a => [a.href, a.target, a.rel]), x:rod.textContent.replace(/\s+/g, ' ') + Object.values(VAK_GAS).map(g => g.t).join(' ')}; }); t.sand(L.h.length >= 10 && L.h.every(q => /^https:\/\/(www\.bitzer\.de|eur-lex\.europa\.eu)\//.test(q[0]) && q[1] === '_blank' && /noopener/.test(q[2])), 'kilderne åbner i et nyt vindue');
    for(const p of [/2024\/573, artikel 4, stk\. 1/, /2024\/573, artikel 4, stk\. 5/, /KB-120-9, side 77/, /ESB-310-1, side 16/, /BAO-106-2, side 38/, /EN 378-2/]) t.sand(p.test(L.x), 'henvisningen kan slås op: ' + p.source); t.sand(await page.evaluate(() => !QZ_EMNE.vak && !QZ.some(q => q.t === 'vak' || q.t === 'lod')), 'der er ikke lagt spørgsmål i quizzen'); A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- det hele kan ses på én skærm ---------- */
  const plads = async ([w, h]) => {
    const {page, ctx, fejl} = await A.aaben(b, w, h);
    for(const k of AFSNIT){ await A.vis(page, ['vak', k]); await page.waitForTimeout(100); const m = await page.evaluate(k => { const p = document.getElementById('ufp-vak-' + k), r = e => e.getBoundingClientRect(), s = k === 'job' ? p.querySelector('.vak-plan') : p.querySelector('canvas'), v = p.querySelectorAll(k === 'gas' ? '#vakGasUd button' : k === 'job' ? '#vakJoValg button' : '.gaet-svar button'); return {bund:Math.round(r(s).bottom), svar:Math.round(r(v[v.length - 1]).bottom), n:v.length, side:document.documentElement.scrollWidth, b:Math.round(r(s).width), raek:new Set([...document.querySelectorAll('#faneraekke .tab')].filter(e => e.offsetParent).map(e => Math.round(r(e).top))).size}; }, k), hvor = w + '×' + h + ', ' + k + ': ';
      t.sand(m.bund <= h, hvor + 'tegningen er på skærmen (' + m.bund + ')'); t.sand(m.svar <= h && m.n >= 4, hvor + 'alle svar er på skærmen (' + m.svar + ')'); t.sand(m.side <= w && m.b > 300, hvor + 'siden er ikke bredere end skærmen'); t.lig(m.raek, 1, hvor + 'fanerne står på én linje'); }
    /* intet på tegningerne ligger uden for lærredet, og de er billige at tegne */
    const u = await page.evaluate(() => { const g = CanvasRenderingContext2D.prototype, ft = g.fillText, ud = []; g.fillText = function(s, x, y){ const m = this.getTransform(), k = m.a, b = this.measureText(s).width, v = this.textAlign === 'center' ? x - b/2 : this.textAlign === 'right' ? x - b : x, a = m.e/k + v; if(!m.b && (a < -1.5 || a + b > this.canvas.width/k + 1.5 || m.f/k + y > this.canvas.height/k)) ud.push(this.canvas.id + ':' + s); return ft.apply(this, arguments); }; let maks = 0;
      const vis = (k, id, f) => { visUnderfane('vak', k); const s = LOD.sc[id]; (f || (() => {}))(); s.koer = false; s.t = s.slut; lodTegn(id); const t0 = performance.now(); for(let i = 0; i < 12; i++) lodTegn(id); maks = Math.max(maks, (performance.now() - t0)/12); };
      for(const k of Object.keys(VAK_GAS)) vis('gas', 'vakGasCv', () => { VAK.gas = k; VAK.gasSvar[k] = k; }); for(let i = 0; i < 6; i++) vis('prove', 'vakPrCv', () => { gaetVaelg('vakprove', 1); VAK.opg = i; VAK.pr[i] = {ven:true, dom:1}; VAK.Tvis = VAK_PR[i].T2; }); vis('laek', 'vakLkCv', () => { for(let i = 0; i < 8; i++) VAK.smurt[i] = -9; }); for(const T of [5, 20, 40]) vis('vand', 'vakVaCv', () => { vakVaTsaet(T); vakVaSaet(100); }); for(const T of [5, 40]) vis('pumpe', 'vakPuCv', () => { gaetVaelg('vakpump', 2); VAK.puT = T; vakPuStart(); vakSimFrem(VAK.sim, 60); }); for(let i = 0; i < 6; i++) vis('hold', 'vakHoCv', () => { VAK.ho = i; VAK.hoSvar[i] = 'laek'; }); for(const k in VAK_SP) vis('job', 'vakSpCv', () => { VAK.sp = k; });
      g.fillText = ft; return {ud, maks}; }); t.lig(u.ud, [], w + '×' + h + ': al tekst er inden for tegningerne'); t.sand(u.maks < 25, w + '×' + h + ': tegningerne er hurtige nok (' + u.maks.toFixed(1) + ' ms)');
    A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- telefon, tastatur og færre bevægelser ---------- */
  const telefon = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 390, 844, {ctx:{isMobile:true, hasTouch:true}});
    for(const k of AFSNIT){ await A.vis(page, ['vak', k]); await page.waitForTimeout(80); const m = await page.evaluate(k => { const p = document.getElementById('ufp-vak-' + k), kort = p.querySelector('.card').getBoundingClientRect(); return {side:document.documentElement.scrollWidth, ud:[...p.querySelectorAll('button,input,canvas,table,.lod-form')].filter(e => e.offsetParent && (e.getBoundingClientRect().right > kort.right || e.getBoundingClientRect().left < kort.left)).map(e => e.id || e.textContent.slice(0, 20)), smaa:[...p.querySelectorAll('.vak-svar button,.vak-valg button,.vak-lk button,.btn')].filter(e => e.offsetParent && e.getBoundingClientRect().height < 30).map(e => e.textContent + ' ' + e.getBoundingClientRect().height)}; }, k); t.lig([m.side <= 390, m.ud, m.smaa], [true, [], []], 'telefon, ' + k + ': alt er inden for kortet, og knapperne kan rammes'); }
    A.ingenFejl(t, fejl); await ctx.close();
  };
  const rolig = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 680, {ctx:{reducedMotion:'reduce'}}); await A.vis(page, ['vak', 'gas']); await page.focus('#vakGasUd [data-v="N2"]'); await page.keyboard.press('Enter'); t.sand((await page.evaluate(LAES, 'vakGasCv')).includes('0,0 bar') && await page.evaluate(() => LOD.sc.vakGasCv.t === 8 && document.activeElement.closest('#vakGasUd') !== null), 'færre bevægelser: gassen går til slutbilledet, og fokus bliver');
    await A.vis(page, ['vak', 'prove']); await page.evaluate(() => vakPrVaelg(0)); await page.fill('#vakPrInd', '28,9'); await page.keyboard.press('Enter'); t.sand((await page.evaluate(LAES, 'vakPrCv')).includes('28,9 bar'), 'temperaturen skifter med det samme'); await page.keyboard.press('Enter'); t.sand(/Rigtigt: anlægget er tæt/.test(await txt(page, 'vakPrOpg')), 'opgaven kan løses med tastaturet');
    await A.vis(page, ['vak', 'laek']); await page.evaluate(() => { VAK.hul = [1, 6]; }); for(const i of [1, 6]){ await page.focus('#vakLkKnap [data-i="' + i + '"]'); await page.keyboard.press(' '); } t.sand(/Begge er fundet/.test(await txt(page, 'vakLkTxt')), 'lækkerne kan findes med tastaturet, uden ventetid');
    await A.vis(page, ['vak', 'pumpe']); await page.focus('#vakPuGo'); await page.keyboard.press('Enter'); t.sand(/tomt efter 6\d minutter/.test(await txt(page, 'vakPuTxt')), 'pumpen går til slutningen, og tiden er rigtig: ' + await txt(page, 'vakPuTxt')); await page.evaluate(() => document.getElementById('vakPuN2').click()); t.sand(/million/.test(await txt(page, 'vakPuTxt')), 'og nitrogen virker også');
    await A.vis(page, ['vak', 'hold']); await page.focus('#vakHoUd [data-v="taet"]'); await page.keyboard.press('Enter'); t.lig(await god(page, 'vakHoUd'), 1, 'hold-testen med tastaturet'); await page.keyboard.press('Enter'); t.lig(await page.evaluate(() => [VAK.ho, !!document.activeElement.closest('#vakHoUd')]), [1, true], '»Næste anlæg« beholder fokus');
    await A.vis(page, ['vak', 'job']); for(const k of JOB){ await page.focus('#vakJoValg [data-k="' + k + '"]'); await page.keyboard.press('Enter'); } t.sand(/Anlægget er klar/.test(await txt(page, 'vakJoUd')) && await page.evaluate(() => !!document.activeElement.closest('#vakJoUd')), 'rækkefølgen med tastaturet'); t.lig(await page.evaluate(() => [...document.querySelectorAll('#view-vak canvas')].filter(c => !(c.getAttribute('aria-label') || '').length).map(c => c.id)), [], 'alle tegninger har en beskrivelse');
    A.ingenFejl(t, fejl); await ctx.close();
  };

  await Promise.all([gas(), prove(), laek(), hold()]); await Promise.all([vand(), pumpe(), job(), tekst()]); await Promise.all([plads(SKAERME[0]), plads(SKAERME[1]), telefon(), rolig()]); await Promise.all([plads(SKAERME[2]), plads(SKAERME[3])]);
  await b.close(); t.slut();
})().catch(e => { console.log('testen gik i stå: ' + (e && e.stack || e)); process.exit(1); });
