/* Test 33: Lod selv, Skær den op, loddets smelteområde og flammen til kobber. Facit står her: hvad der sker, når
   flammen føres rigtigt og forkert, hvilken fejl hver af de syv samlinger har, og hvor kobber med fosfor smelter. */
const A = require('./app.cjs');
/* måden at varme på: [navn, samling, våd klud, hvad flammen gør, dommen, i orden?] */
const ELEVER = [
  ['rør og muffe, hele vejen rundt', 'muffe', 0, 'god', /Fugen er fuld hele vejen rundt/, 1],
  ['kun oversiden', 'muffe', 0, 'over', /kun fyldt foroven/, 0],
  ['kun muffen, og lod så snart den gløder', 'muffe', 0, 'muffe', /blev siddende i kanten/, 0],
  ['kun røret', 'muffe', 0, 'ror', /løb ud ad røret/, 0],
  ['stille på ét sted', 'muffe', 0, 'stille', /Hul i røret/, 0],
  ['alt for længe', 'muffe', 0, 'laenge', /for varmt/, 0],
  ['varmt, men intet lod', 'muffe', 0, 'intet', /ikke noget lod/, 0],
  ['ventil uden klud', 'ventil', 0, 'god', /pakningen er ødelagt/, 0],
  ['ventil med våd klud', 'ventil', 1, 'god', /Fugen er fuld hele vejen rundt/, 1]];
/* de syv samlinger: svaret, og er der lod midt i fugen [over, under]? */
const SAMLINGER = [['Røret inde i muffen var for koldt', 0, 0], ['Der manglede nitrogen i røret', 1, 1], ['Flammen varmede kun oversiden', 1, 0], ['Ikke noget, den er i orden', 1, 1],
  ['Flammen stod på røret, væk fra muffen', 0, 0], ['Røret var ikke skubbet i bund', 0, 0], ['Kobberet blev for varmt', 1, 1]];
/* [% fosfor, °C, smeltet] : 0 fast, 1 flydende, .5 grød, .8 så få krystaller, at loddet kan flyde. 714 °C ved 8,4 %; BCuP-2 (7,2 %) er flydende ved ca. 795 °C */
const SMELT = [[0, 1080, 0], [0, 1090, 1], [7.2, 705, 0], [7.2, 720, .8], [7.2, 750, .8], [6.2, 760, .8], [5, 720, .5], [7.2, 815, 1], [8.4, 710, 0], [8.4, 720, 1], [3, 900, .5], [3, 700, 0], [1, 700, 0], [1, 1080, 1]];
const txt = (page, id) => page.evaluate(id => document.getElementById(id).innerText.replace(/\s+/g, ' ').trim(), id);
const skyd = (page, id, v) => page.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input', {bubbles:true})); }, [id, v]);
const hen = (page, sel) => page.evaluate(q => { document.querySelector(q).scrollIntoView({block:'end', behavior:'instant'}); window.scrollBy({top:20, behavior:'instant'}); }, sel);
const LAES = id => { const g = CanvasRenderingContext2D.prototype, ft = g.fillText, T = []; g.fillText = function(s){ T.push(String(s)); return ft.apply(this, arguments); }; lodTegn(id); g.fillText = ft; return T; };
/* en elev, der ser på kobberets farve og fører flammen. Tiden går i skridt på 0,02 sekund, så testen ikke venter */
const ELEV = ([job, klud, art]) => {
  document.querySelector('#lodSelvJob [data-v="' + job + '"]').click(); if(LS.klud !== !!klud) document.getElementById('lodSelvKlud').click(); cancelAnimationFrame(LS.raf); LS.raf = 0;
  const sv = (a, b, p, t) => a + (b - a)*(.5 - .5*Math.cos(2*Math.PI*t/p)), ser = (S, x, j) => lsYdre(S, j, x); let lod = null, naeste = 0, m = {x:38, u:false}; const set = new Set();
  for(let t = 0; t < 60 && LS.fase === 'lod'; t += .02){
    const S = LS.S, fuld = S.fyld[0] > 24.9 && S.fyld[1] > 24.9; let x, u = (t % 2) > 1, giv = false, slut = false;
    if(art === 'god'){ if(t >= naeste){ naeste = t + .55; const L = [[38, 0], [38, 1], [56, 0], [56, 1], [66, 0], [66, 1]].filter(q => t >= 3 || q[0] < 45).filter(q => lod === null || q[0] > 45).sort((a, b) => ser(S, ...a) - ser(S, ...b))[0]; m = {x:L[0], u:!!L[1]}; }
      if(lod === null && [0, 1].every(j => Math.min(ser(S, 42, j), ser(S, 48, j)) > 740)) lod = t; x = m.x; u = m.u; giv = lod !== null && S.klump < 6; slut = fuld; }
    else if(art === 'over'){ if(lod === null && Math.min(ser(S, 42, 0), ser(S, 48, 0)) > 750) lod = t; x = sv(38, 64, 2, t); u = false; giv = lod !== null; slut = giv && t > lod + 4; }
    else if(art === 'muffe'){ if(lod === null && ser(S, 55, 0) > 740) lod = t; x = sv(52, 64, 2, t); giv = lod !== null; slut = giv && t > lod + 4; }
    else if(art === 'ror'){ if(lod === null && ser(S, 40, 0) > 760) lod = t; x = sv(34, 41, 2, t); giv = lod !== null; slut = giv && t > lod + 5; }
    else if(art === 'stille'){ x = 36; u = false; }
    else if(art === 'laenge'){ x = sv(38, 64, 2, t); giv = t > 18 && !fuld; slut = t > 30; }
    else { x = sv(38, 64, 2, t); slut = t > 20; }
    if(slut) break; lsFlyt(x, u); lsGiv(giv); lsFrem(.02); set.add(LS.art);
  }
  document.getElementById('lodSelvSkaer').click(); LS.snit = 1; lodTegn('lodSelvCv'); const S = LS.S;
  return {h:document.getElementById('lodSelvUd').innerText.replace(/\s+/g, ' '), god:document.getElementById('lodSelvUd').classList.contains('god'), aria:document.getElementById('lodSelvCv').getAttribute('aria-label'), pakning:S.ventilMaks, vand:S.vand, maks:S.maks, art:[...set], fyld:[...S.fyld]};
};
/* er der lod midt i spalten foroven og forneden? farven 12 mm inde i muffen */
const SPALTE = id => { const s = LOD.sc[id], cv = document.getElementById(id), G = lsGeo(s.B, s.H); if(id === 'lodOpCv'){ G.R = Math.min(s.H*.27, G.smal ? 48 : 84); G.cy = Math.round(s.H/2); } const k = cv.width/s.B, g = cv.getContext('2d');
  return [-1, 1].map(t => { const p = g.getImageData(Math.round(G.X(57)*k), Math.round((G.cy + t*(G.R + G.gab/2))*k), 1, 1).data; return p[0] > 200 && p[1] > 150 ? 1 : p[0] < 60 ? 0 : [...p].join(); }); };

(async () => {
  const t = A.test('33 lod selv'), b = await A.browser();

  /* ---------- ni måder at varme på ---------- */
  const elever = async () => {
    const {page, ctx, fejl, net} = await A.aaben(b, 1366, 680); await A.vis(page, ['lod', 'selv']); await page.waitForTimeout(80); const M = {};
    t.sand(!/fuld|kanten|foroven/.test(await txt(page, 'lodSelvUd')) && /700 °C/.test(await txt(page, 'lodSelvUd')), 'før der er loddet, står der kun, hvad loddet skal bruge');
    for(const [navn, job, klud, art, dom, ok] of ELEVER){ const r = await page.evaluate(ELEV, [job, klud, art]); M[navn] = r;
      t.sand(dom.test(r.h) && r.h.startsWith(ok ? '✓' : '✗') && r.god === !!ok, navn + ': dommen (' + r.h.slice(0, 60) + ')'); t.sand(dom.test(r.aria), navn + ': oplæsningen siger det samme');
      if(art !== 'stille'){ const s = await page.evaluate(SPALTE, 'lodSelvCv'), f = r.fyld.map(q => q > 13 ? 1 : 0); t.lig(s, f, navn + ': tegningen viser den samme fuge'); const T = await page.evaluate(LAES, 'lodSelvCv'); t.lig(T.filter(q => /% fyldt/.test(q)), ['over', 'under'].map((n, j) => n + ': ' + Math.round(r.fyld[j]/25*100) + ' % fyldt'), navn + ': procenterne'); }
      if(ok) t.sand(r.maks < 950 && r.maks > 740, navn + ': kobberet er varmt nok, men ikke for varmt (' + Math.round(r.maks) + ')'); }
    t.sand(M['alt for længe'].maks > 950, 'for længe i flammen giver for varmt kobber'); t.sand(M['kun muffen, og lod så snart den gløder'].art.some(q => q === 'haard' || q === 'groed'), 'loddet smelter ikke på det kolde rør');
    const u = M['ventil uden klud'], m = M['ventil med våd klud']; t.sand(u.pakning > 120 && m.pakning < 100 && u.vand === 0 && m.vand > 1 && m.vand < 20, 'den våde klud holder pakningen kold (' + Math.round(u.pakning) + ' mod ' + Math.round(m.pakning) + ' °C)'); t.sand(/Fordampet fra kluden: \d+,\d g vand/.test(m.h), 'vandet, der fordamper, står i resultatet');
    A.ingenFejl(t, fejl); t.lig(net, [], 'siden henter ikke noget fra nettet'); await ctx.close();
  };

  /* ---------- varmen opfører sig som varme ---------- */
  const varme = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 680); const r = await page.evaluate(() => {
      const kor = (S, x, fi, sek) => { S.x = x; S.fi = fi; for(let i = 0; i < sek*100; i++) lsTrin(S, .01); return S; }, sum = S => [S.P, S.M].reduce((a, A) => a + A.reduce((q, l) => q + l.reduce((z, T) => z + (T - 20)*LS_P.C*LS_X.d, 0), 0), 0);
      const ro = kor(lsNy('muffe'), null, 0, 5), a = kor(lsNy('muffe'), 57, 0, 1), top = kor(lsNy('muffe'), 57, 0, 5), bund = kor(lsNy('muffe'), 57, Math.PI, 5), rorT = kor(lsNy('muffe'), 38, 0, 5), k = kor(lsNy('ventil', true), 90, 0, 25), kv = kor(kor(lsNy('muffe'), 57, 0, 10), null, 0, 60), v10 = kor(lsNy('muffe'), 57, 0, 10).maks;
      return {ro:Math.max(...ro.P[0], ...ro.M[1]), energi:sum(a)/LS_P.effekt, top:[lsYdre(top, 0, 57), lsYdre(top, 1, 57)], bund:[lsYdre(bund, 0, 57), lsYdre(bund, 1, 57)], spring:lsYdre(top, 0, 57) - top.P[0][lsP(57)], ind:[lsFuge(rorT, 0, 5), lsFuge(rorT, 0, 20)], klud:Math.max(...k.M[0].slice(-9), ...k.M[1].slice(-9), k.ventilMaks), kv:[lsYdre(kv, 0, 57), v10]}; });
    t.sand(Math.abs(r.ro - 20) < .01, 'uden flamme bliver kobberet ved stuetemperatur'); t.sand(r.energi > .9 && r.energi <= 1, 'varmen fra flammen bliver i kobberet det første sekund (' + r.energi.toFixed(3) + ')'); t.sand(r.top[0] > r.top[1] + 80 && Math.abs(r.top[0] - r.bund[1]) < 1, 'siden mod flammen er varmest');
    t.sand(r.spring > 60, 'røret inde i muffen er koldere end muffen (' + Math.round(r.spring) + ' °C)'); t.sand(r.ind[0] > r.ind[1] + 20, 'varme på røret når først til kanten af fugen'); t.sand(r.klud <= 100.001, 'så længe kluden er våd, bliver der ikke varmere end 100 °C under den'); t.sand(r.kv[0] < r.kv[1]*.4, 'samlingen køler af, når flammen er væk');
    A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- musen, tastaturet og knapperne ---------- */
  const styring = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 680); await A.vis(page, ['lod', 'selv']); await page.waitForTimeout(120); const R = await page.evaluate(() => { const r = document.getElementById('lodSelvCv').getBoundingClientRect(), s = LOD.sc.lodSelvCv, G = lsGeo(s.B, s.H); return {x:r.left, y:r.top, h:r.height, a:G.X(38), b:G.X(58), cy:G.cy}; }), S = () => page.evaluate(() => ({x:LS.S.x, u:LS.under, giv:LS.S.giver, T:LS.S.maks, fase:LS.fase, art:document.getElementById('lodSelvTxt').innerText, raf:!!LS.raf}));
    t.lig((await S()).x, null, 'der er ingen flamme, før musen er på billedet'); await page.mouse.move(R.x + R.a, R.y + R.cy - 30); await page.waitForTimeout(700); let s = await S(); t.sand(Math.abs(s.x - 38) < 1 && !s.u && s.T > 60, 'musen er flammen, og den varmer oversiden (' + Math.round(s.T) + ' °C)');
    await page.mouse.move(R.x + R.b, R.y + R.cy + 30, {steps:4}); await page.waitForTimeout(500); s = await S(); t.sand(Math.abs(s.x - 58) < 1.5 && s.u, 'under midten varmer den undersiden'); await page.mouse.down(); await page.waitForTimeout(500); s = await S(); t.sand(s.giv && /smelter ikke/.test(s.art), 'museknappen giver lod, og loddet smelter ikke på koldt kobber'); await page.mouse.up(); t.lig((await S()).giv, false, 'når knappen slippes, stopper loddet');
    await page.mouse.move(R.x + R.b, R.y + R.h + 160); await page.waitForTimeout(80); t.lig((await S()).x, null, 'flammen går væk, når musen forlader billedet');
    await A.mus(page, '#lodSelvNy'); s = await S(); t.lig([s.T, s.fase], [20, 'lod'], '»Ny samling« er kold igen'); await page.focus('#lodSelvCv'); for(const k of ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowDown']) await page.keyboard.press(k); s = await S(); await page.waitForTimeout(300); t.sand(s.u && Math.abs((await S()).x - 48) < 1.5, 'piletasterne flytter flammen'); await page.keyboard.down(' '); t.lig((await S()).giv, true, 'mellemrum giver lod'); await page.keyboard.up(' '); t.lig((await S()).giv, false, 'mellemrum sluppet'); t.lig(await page.evaluate(() => scrollY), 0, 'mellemrum og pile ruller ikke siden'); await page.keyboard.press('Escape'); t.lig((await S()).x, null, 'Escape fjerner flammen');
    const gr = async () => (await page.evaluate(LAES, 'lodSelvCv')).filter(q => /^[\d.]+\s°C$/.test(q)).length; t.lig(await gr(), 0, 'temperaturerne er skjult fra starten'); await A.mus(page, '#lodSelvGr'); t.lig([await gr(), await page.getAttribute('#lodSelvGr', 'aria-pressed')], [4, 'true'], '»vis grader« viser fire temperaturer'); await A.mus(page, '#lodSelvGr');
    t.sand(await page.evaluate(() => document.getElementById('lodSelvKlud').getClientRects().length === 0), 'kluden er kun til ventilen'); await A.mus(page, '#lodSelvJob [data-v="ventil"]'); t.sand(/120 °C/.test(await txt(page, 'lodSelvUd')), 'grænsen for pakningen står der'); await A.mus(page, '#lodSelvKlud'); t.sand((await page.evaluate(LAES, 'lodSelvCv')).includes('våd klud'), 'kluden er på billedet');
    await A.mus(page, '#lodSelvSkaer'); await page.waitForFunction(() => LS.snit === 1, null, {timeout:9000}); t.sand((await page.evaluate(LAES, 'lodSelvCv')).some(q => /pakning/.test(q)), 'samlingen bliver skåret op'); t.sand(await page.evaluate(() => document.getElementById('lodSelvGiv').disabled && document.getElementById('lodSelvSkaer').disabled), 'en opskåret samling kan ikke loddes igen');
    await A.mus(page, '#lodSelvNy'); await page.mouse.move(R.x + R.a, R.y + R.cy - 30); await page.waitForTimeout(100); await A.vis(page, ['lod', 'maal']); await page.waitForTimeout(150); s = await S(); t.lig([s.x, s.raf], [null, false], 'flammen er slukket, når man går til et andet afsnit');
    A.ingenFejl(t, fejl); await ctx.close();
    /* færre bevægelser: spillet virker stadig */
    const r = await A.aaben(b, 1366, 680, {ctx:{reducedMotion:'reduce'}}); await A.vis(r.page, ['lod', 'selv']); await r.page.waitForTimeout(100); await r.page.mouse.move(R.x + R.a, R.y + R.cy - 30); await r.page.waitForTimeout(500); t.sand(await r.page.evaluate(() => LS.S.maks > 40), 'færre bevægelser: flammen varmer stadig'); await A.mus(r.page, '#lodSelvSkaer'); t.lig(await r.page.evaluate(() => LS.snit), 1, 'færre bevægelser: snittet kommer med det samme'); A.ingenFejl(t, r.fejl); await r.ctx.close();
    /* telefon: fingeren er flammen, og den bliver stående, mens man trykker på Giv lod */
    const m = await A.aaben(b, 390, 844, {ctx:{isMobile:true, hasTouch:true}}); await A.vis(m.page, ['lod', 'selv']); await m.page.waitForTimeout(100); await m.page.evaluate(() => document.getElementById('lodSelvCv').scrollIntoView({block:'center', behavior:'instant'})); const q = await m.page.evaluate(() => { const r = document.getElementById('lodSelvCv').getBoundingClientRect(); return [r.left + r.width*.3, r.top + r.height*.3]; });
    await m.page.touchscreen.tap(...q); await m.page.tap('#lodSelvGiv'); await m.page.waitForTimeout(200); t.sand(await m.page.evaluate(() => LS.S.x !== null && LS.S.giver && LS.S.maks > 25), 'telefon: flammen bliver stående, og knappen giver lod'); t.sand(await m.page.evaluate(() => /finger/.test(document.querySelector('#ufp-lod-selv .sub').innerText) && document.documentElement.scrollWidth <= innerWidth), 'telefon: vejledningen handler om fingeren'); A.ingenFejl(t, m.fejl); await m.ctx.close();
  };

  /* ---------- skær den op: syv samlinger ---------- */
  const opgaver = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 680); await A.vis(page, ['lod', 'selv']); await hen(page, '#lodOpOpg'); await page.waitForTimeout(80); t.lig(await page.evaluate(() => document.querySelectorAll('#lodOpOpg [data-nr]').length), 7, 'der er syv samlinger');
    for(let i = 0; i < 7; i++){ const [svar, o, u] = SAMLINGER[i], hvor = 'samling ' + (i + 1) + ': '; await A.mus(page, '#lodOpOpg [data-nr="' + i + '"]'); await hen(page, '#lodOpOpg');
      const sp = await page.evaluate(SPALTE, 'lodOpCv'); if(i === 5) t.sand(sp.every(q => q !== 1 && q !== 0), hvor + 'der er hverken rør eller lod 12 mm inde i muffen (' + sp + ')'); else t.lig(sp, [o, u], hvor + 'loddet er tegnet dér, hvor det skal være'); t.lig((await page.evaluate(LAES, 'lodOpCv')).sort(), ['lod', 'muffe', 'rør', 'tom spalte'], hvor + 'tegningen skriver ikke svaret');
      const S = await page.evaluate(() => [...document.querySelectorAll('#lodOpOpg .vak-svar button')].map(e => e.innerText.trim())); t.sand(S.length === 4 && S.includes(svar) && new Set(S).size === 4, hvor + 'fire forskellige svar'); t.sand(!/Rigtigt|Nej/.test(await txt(page, 'lodOpOpg')), hvor + 'ingen dom, før der er svaret');
      for(let j = 0; j < 4; j++) if(S[j] !== svar){ await A.mus(page, '#lodOpOpg [data-v="' + j + '"]'); await hen(page, '#lodOpOpg'); t.sand(/Nej\./.test(await txt(page, 'lodOpOpg')), hvor + '»' + S[j] + '« er forkert'); }
      await A.mus(page, '#lodOpOpg [data-v="' + S.indexOf(svar) + '"]'); t.sand(/Rigtigt\./.test(await txt(page, 'lodOpOpg')), hvor + '»' + svar + '« er rigtigt'); }
    t.sand(/løst dem alle/.test(await txt(page, 'lodOpOpg')) && /7/.test(await txt(page, 'opgmrk-lodop')), 'alle syv er løst'); { const s = await page.evaluate(() => LS_OP[5].svar.join() + ' ' + lodFugeDom.toString() + ' ' + document.getElementById('ufp-lod-fuge').textContent); t.sand(/3 gange godstykkelsen, her 3 mm/.test(s) && /22 mm kølerør kan kravet være 10 mm/.test(s), 'både mindstemålet og kravet til kølerør står der'); t.sand(!/viser, at fugen er fuld/.test(s) && /viser ikke, om loddet er nået helt ind/.test(s), 'en kant af lod beviser ikke, at fugen er fuld'); }
    t.sand(/2 Cu \+ O₂ → 2 CuO/.test(await page.evaluate(() => LS_OP[1].svar.join())), 'skemaet for glødeskallen');
    /* de store krystaller og det sorte rør kan ses */
    const px = await page.evaluate(() => [1, 3, 6].map(i => { LS.op = i; lsOpUd(); const s = LOD.sc.lodOpCv, cv = document.getElementById('lodOpCv'), k = cv.width/s.B, g = cv.getContext('2d'), G = lsGeo(s.B, s.H), R = Math.min(s.H*.27, 84), p = g.getImageData(Math.round(G.X(30)*k), Math.round(s.H/2*k), 1, 1).data, l = g.getImageData(0, Math.round((s.H/2 + R - 6)*k), Math.round(G.X(40)*k), 1).data; let kant = 0; for(let q = 4; q < l.length; q += 4) if(Math.abs(l[q] - l[q - 4]) > 14) kant++; return {inde:p[0], kant}; }));
    t.sand(px[0].inde < 60 && px[1].inde > 120, 'uden nitrogen er røret sort indvendigt'); t.sand(px[2].kant < px[1].kant*.7, 'for varmt kobber har færre og større krystaller (' + px[2].kant + ' mod ' + px[1].kant + ' grænser)');
    A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- loddets smelteområde ---------- */
  const groed = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 680); await A.vis(page, ['lod', 'valg']); await page.waitForTimeout(80);
    for(const [p, T, f] of SMELT){ await skyd(page, 'lgrP', p); await skyd(page, 'lgrT', T); const u = await txt(page, 'lgrUd'), L = (await page.evaluate(LAES, 'lgrCv')).join('|'), v = await page.evaluate(() => lgrFlyd(LGR.P, LGR.T)); const ok = f === 1 ? /det hele flydende/.test(u) && /alt er flydende/.test(L) : f === 0 ? /det hele fast/.test(u) && /alt er fast/.test(L) : (f === .5 ? /% smeltet.*stiv som grød/ : /% smeltet.*loddet kan flyde/).test(u) && new RegExp('\\|' + Math.round(v*100) + ' % er smeltet').test(L); t.sand(ok, p + ' % fosfor ved ' + T + ' °C: ' + (f === 1 ? 'flydende' : f === .8 ? 'kan flyde' : f ? 'grød' : 'fast') + ' (' + u.slice(-60) + ')'); }
    const K = await page.evaluate(() => { let op = 0, tid = 0, uden = 0; for(let p = .2; p < 8.4; p += .2) for(let T = 600; T < 1120; T += 10){ const a = lgrFlyd(p, T), c = lgrFlyd(p, T + 10); if(c < a - 1e-6) op++; if(a < 0 || a > 1) uden++; if(p < 8.2 && T > 714 && lgrFlyd(p + .2, T) < a - 1e-6) tid++; } return {op, tid, uden, eu:lgrTop(8.4), r:lgrTop(0), b2:lgrTop(7.2)}; });
    t.lig([K.op, K.tid, K.uden], [0, 0, 0], 'mere varme eller mere fosfor giver aldrig mindre smelte'); t.sand(Math.abs(K.eu - 714) < 1 && K.r === 1085 && Math.abs(K.b2 - 794) < 5, 'kurven går gennem 1.085, 794 og 714 °C (' + [K.r, K.b2, K.eu].map(Math.round).join() + ')');
    await hen(page, '#lgrCv'); await A.mus(page, '#lgrV [data-v="0"]'); t.sand(/Rent kobber smelter ved 1\.085 °C.*direkte/.test(await txt(page, 'lgrUd')), 'rent kobber har intet smelteområde'); await A.mus(page, '#lgrV [data-v="8.4"]'); t.sand(/714 °C.*direkte/.test(await txt(page, 'lgrUd')), 'det har 8,4 % fosfor heller ikke');
    const q = await page.evaluate(() => { const c = document.getElementById('lgrCv'); c.scrollIntoView({block:'center', behavior:'instant'}); const r = c.getBoundingClientRect(), s = LOD.sc.lgrCv, G = lgrGeo(s.B, s.H); return [r.left + G.X(8.4), r.top + G.Y(LGR.T), r.left + G.X(4), r.top + G.Y(900)]; }); await page.mouse.move(q[0], q[1]); await page.mouse.down(); await page.mouse.move(q[2], q[3], {steps:5}); await page.mouse.up(); t.lig(await page.evaluate(() => [LGR.P, LGR.T, +document.getElementById('lgrP').value, +document.getElementById('lgrT').value]), [4, 900, 4, 900], 'prikken kan trækkes, og skyderne følger med');
    t.lig(/krystaller, men|bedre i smelten|salt på is/.exec(await page.evaluate(() => document.getElementById('ufp-lod-valg').innerText)), null, 'svaret på gættet står ikke fremme'); await page.evaluate(() => gaetVaelg('lodgroed', 1)); const f = await page.evaluate(() => document.querySelector('[data-gaet="lodgroed"]').innerText.replace(/\s+/g, ' ')); t.sand(/salt på is/.test(f) && /glid/.test(f) && /710–795/.test(f) && /645–815/.test(f) && /645–800/.test(f) && /730.*710.*700/.test(f) && /−50.*−70/.test(f), 'forklaringen kobler til salt på is, glid og de tre lod');
    /* flammen til kobber og til stål */
    await A.vis(page, ['lod', 'flamme']); for(const [m, fra, til] of [['cu', 85, 115], ['fe', 95, 115]]){ await A.mus(page, '#lodEmne [data-v="' + m + '"]'); const ok = await page.evaluate(() => { const ud = []; for(let r = 60; r <= 170; r += 5){ const e = document.getElementById('lodO2'); e.value = r; e.dispatchEvent(new Event('input', {bubbles:true})); if(document.getElementById('lodFlamUd').classList.contains('god')) ud.push(r); } return [ud[0], ud[ud.length - 1], ud.length]; }); t.lig(ok, [fra, til, (til - fra)/5 + 1], m + ': den rigtige flamme'); t.sand((await page.evaluate(LAES, 'lodFlamCv')).includes(m === 'cu' ? 'kobber' : 'stål'), m + ': metallet på billedet'); }
    t.lig(await page.evaluate(() => { LOD.emne = 'cu'; return [lodFlamType(.9).t, lodFlamType(1.5).t].map(q => q.match(/[\dA-Z][^.:]* → [^.]+/)[0]); }), ['CuO + CO → Cu + CO₂', '2 Cu + O₂ → 2 CuO'], 'skemaerne for flammen på kobber');
    A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- det hele kan ses på én skærm, og gættet røber ikke noget ---------- */
  const plads = async ([w, h]) => {
    const {page, ctx, fejl} = await A.aaben(b, w, h); await A.vis(page, ['lod', 'selv']); await page.waitForTimeout(100); const hvor = w + '×' + h + ': ';
    const m = await page.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(), k = [...document.querySelectorAll('#ufr-lod .uf-knap')]; return {txt:r('#lodSelvTxt').bottom, svar:r('#gaet-lodselv .gaet-svar button:last-child').bottom, side:document.documentElement.scrollWidth, r:new Set(k.map(e => Math.round(e.getBoundingClientRect().top))).size, kl:[...document.querySelectorAll('#ufp-lod-selv button')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.innerText)}; });
    t.sand(m.txt <= h && m.svar <= h, hvor + 'billedet, teksten og de fire svar er på skærmen (' + Math.round(m.txt) + ', ' + Math.round(m.svar) + ')'); t.lig([m.side <= w, m.r, m.kl], [true, 1, []], hvor + 'fanerne står på én linje, og ingen knap er klippet af');
    await A.mus(page, '#lodSelvJob [data-v="ventil"]'); await A.mus(page, '#lodSelvKlud'); await page.waitForTimeout(60); const v = await page.evaluate(() => [document.getElementById('lodSelvTxt').getBoundingClientRect().bottom, new Set([...document.querySelectorAll('#ufp-lod-selv .lod-styr button')].map(e => Math.round(e.getBoundingClientRect().bottom/12))).size]); t.sand(v[0] <= h && v[1] <= 2, hvor + 'med ventil og klud er knapperne på én linje (' + v.map(Math.round) + ')');
    const o = await page.evaluate(() => { const c = document.querySelector('#lodOpCv').closest('.lod-kort').getBoundingClientRect(); return c.height; }); t.sand(o <= h, hvor + '»Skær den op« kan være på én skærm (' + Math.round(o) + ')');
    await page.evaluate(() => document.querySelector('#ufp-lod-selv .gaet-svar button:nth-child(3)').click()); t.sand(await page.evaluate(() => /røret først/.test(document.querySelector('[data-gaet="lodselv"]').innerText)), hvor + 'vejledningen kommer, når der er gættet'); A.ingenFejl(t, fejl); await ctx.close();
  };

  await Promise.all([elever(), (async () => { await varme(); await styring(); })(), (async () => { await opgaver(); for(const s of [[1366, 680], [1280, 640], [1920, 950]]) await plads(s); })(), groed()]);
  await b.close(); t.slut();
})();
