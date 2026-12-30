/* Test 24: Ellære, værktøjerne.
   Fysikken er regnet ud her, uafhængigt af appen. Det, der tegnes på lærrederne, bliver optaget (tekster og prikker),
   så testen kan læse målerne og se, hvor elektronerne er. */
const A = require('./app.cjs');
const E = 1.602176634e-19, OP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const STOF = {H:1, O:8, Na:11, Al:13, Cl:17, Cu:29}, ION = {H:'H⁺', O:'O²⁻', Na:'Na⁺', Al:'Al³⁺', Cl:'Cl⁻', Cu:'Cu²⁺'};
const SKAERME = [[1366, 680], [1536, 730], [1920, 950], [1280, 640]];
const tal = s => +String(s).replace(/[^\d,−-]/g, '').replace(/−/g, '-').replace(',', '.');
/* 4,81·10⁻¹⁹ → 4.81e-19 */
const pot = s => { const m = /^(−?)([\d,]+)·10(⁻?)([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/.exec(s.trim()); return m ? (m[1] ? -1 : 1) * m[2].replace(',', '.') * 10 ** ((m[3] ? -1 : 1) * [...m[4]].map(c => OP.indexOf(c)).join('')) : 0; };
const naer = (a, b, p) => Math.abs(a - b) <= Math.abs(b) * p + 1e-30;
/* optag alt, der skrives og tegnes som cirkler. window.__ryd() tømmer listen */
const OPTAG = () => { window.__t = []; window.__c = []; window.__ryd = () => { __t = []; __c = []; };
  const P = CanvasRenderingContext2D.prototype, f = P.fillText, a = P.arc;
  P.fillText = function(s, x, y){ const m = this.measureText(s), til = this.textAlign, v = til === 'center' ? x - m.width/2 : til === 'right' ? x - m.width : x, px = parseFloat(/([\d.]+)px/.exec(this.font)[1]); __t.push({cv:this.canvas.id, s, v, h:v + m.width, o:y - px*.4, n:y + px*.4}); return f.apply(this, arguments); };
  P.arc = function(x, y, r){ __c.push({cv:this.canvas.id, x, y, r}); return a.apply(this, arguments); }; };

(async () => {
  const t = A.test('24 ellære'), b = await A.browser();
  const aabn = async (w, h, ctx) => { const o = await A.aaben(b, w, h, ctx ? {ctx} : {}); await o.page.evaluate(OPTAG); return o; };
  const tekster = page => page.evaluate(() => { __ryd(); ellTegnLedning(document.getElementById('ellLedning'), ellStroemTal()); return __t.map(e => e.s); });
  /* kredsen tegnet med elektronen s meter fra minuspolen */
  const kreds = (page, s) => page.evaluate(s => { const g = ellDriftVej; ellDriftVej = s; __ryd(); ellTegnDrift(document.getElementById('ellDrift')); ellDriftVej = g; const C = __c.filter(c => c.cv === 'ellDrift'), cv = document.getElementById('ellDrift');
    return {folg:C.filter(c => c.r === 6.5)[0], lup:C.filter(c => c.r === 9)[0], lampe:C.filter(c => c.r === 16)[0], b:parseFloat(cv.style.width), t:__t.map(e => e.s)}; }, s);

  /* ---------- ladning: hvert stof og hvert antal elektroner ---------- */
  const ladning = async () => {
    const {page, ctx, fejl} = await aabn(1366, 680); await A.vis(page, ['el', 'ladning']);
    const R = await page.evaluate(() => { const ud = [], T = q => [...document.querySelectorAll('#ellLadningUd ' + q)].map(e => e.textContent);
      ELL_ATOM.forEach((a, i) => { for(let n = -3; n <= a.Z; n++){ ellStof = i; ellFjernet = n; ellTegnLadning();
        const P = [...document.querySelectorAll('#ellAtom .ell-el')].map(e => ({x:+e.dataset.x, y:+e.dataset.y, loes:e.classList.contains('loes'), ekstra:e.classList.contains('ekstra')}));
        let taet = 99; P.forEach((p, k) => P.slice(k + 1).forEach(q => { taet = Math.min(taet, Math.hypot(p.x - q.x, p.y - q.y)); }));
        ud.push({sym:a.sym, n, i:P.filter(p => !p.loes).length, loes:P.filter(p => p.loes).length, ekstra:P.filter(p => p.ekstra).length, taet, ude:P.some(p => p.x < 8 || p.x > 412 || p.y < 8 || p.y > 272), svar:T('.ell-svar-blok b'), regne:T('.ell-regne')[0], status:T('.ell-status')[0], alene:T('.ell-par.alene').length, par:T('.ell-par:not(.alene)').length, kerne:document.querySelector('.ell-kz').textContent, af:ellAf.disabled, paa:ellPaa.disabled}); } });
      return ud; });
    t.lig(R.length, Object.values(STOF).reduce((s, Z) => s + Z + 4, 0), 'alle stoffer og ladninger er prøvet');
    for(const r of R){ const Z = STOF[r.sym], e = Z - r.n, hv = r.sym + ' med ladning ' + r.n;
      t.sand(r.i === e && r.loes === Math.max(0, r.n) && r.ekstra === Math.max(0, -r.n) && r.kerne === '+' + Z, hv + ': tegningen har ' + e + ' elektroner i atomet og ' + Math.max(0, r.n) + ' ved siden af');
      t.sand(r.par === Math.min(Z, e) && r.alene === Math.abs(r.n), hv + ': parrene');
      t.sand(r.taet > 15.2 && !r.ude, hv + ': elektronerne ligger ikke oven i hinanden eller uden for tegningen (' + r.taet.toFixed(1) + ')');
      const lad = tal(r.svar[0].replace('+', '')), skrevet = r.svar[2].slice(r.sym.length);
      t.sand(lad === r.n && naer(pot(r.svar[1]), r.n * E, .002) && naer(pot(r.regne.split(' = ').pop()), r.n * E, .002) && r.regne.startsWith('Q = (' + Z + ' − ' + e + ')'), hv + ': ladningen i e og i coulomb (' + r.svar[1] + ')');
      t.lig(skrevet, r.n ? (Math.abs(r.n) > 1 ? String(Math.abs(r.n)).split('').map(c => OP[c]).join('') : '') + (r.n > 0 ? '⁺' : '⁻') : '', hv + ': skrivemåden');
      const normal = r.n === 0 || r.svar[2] === ION[r.sym] || r.svar[2] === 'Cu⁺'; t.sand(/danner normalt/.test(r.status) !== normal && (normal || r.status.endsWith(ION[r.sym] + '.')), hv + ': siger til, når ionen ikke er den normale (' + r.status + ')');
      t.sand(r.af === (e === 0) && r.paa === (r.n === -3), hv + ': knapperne er slået fra, når der ikke er flere'); }
    /* med musen: en elektron i tegningen flytter sig ud, og den kan sættes på igen */
    await page.evaluate(() => { ellVaelgStof(2); }); const antal = () => page.evaluate(() => [document.querySelectorAll('#ellAtom .i-atom').length, document.querySelectorAll('#ellAtom .loes').length]);
    const klik = async q => { const r = await page.evaluate(q => { const l = document.querySelectorAll('#ellAtom ' + q), r = l[l.length - 1].querySelector('circle').getBoundingClientRect(); return [r.left + r.width/2, r.top + r.height/2]; }, q); await page.mouse.click(...r); await page.waitForTimeout(500); };
    await klik('.i-atom'); t.lig(await antal(), [10, 1], 'klik på en elektron i atomet flytter den ud'); await klik('.loes'); t.lig(await antal(), [11, 0], 'klik på den løse elektron sætter den på igen');
    await A.mus(page, '#ellAf'); t.lig(await antal(), [10, 1], '»Tag en elektron af«'); await A.mus(page, '#ellPaa'); await A.mus(page, '#ellPaa'); t.lig(await antal(), [12, 0], '»Sæt en elektron på«');
    A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- Q = I · t: målerne, uret og prikkernes fart ---------- */
  const stroem = async () => {
    const {page, ctx, fejl} = await aabn(1366, 680); await A.vis(page, ['el', 'stroem']);
    for(const [f, I, T, Q] of [['Q', 5, 60], ['Q', .8, 240], ['Q', 20, 600], ['I', 0, 180, 900], ['I', 0, 7, 100], ['t', 6, 0, 1500], ['t', 3.2, 0, 16]]){
      const r = await page.evaluate(([f, I, T, Q]) => { ellSaetFinder(f); if(I) ellSaetI(I); if(T) ellSaetT(T); if(Q) ellSaetQ(Q); return {svar:document.querySelector('.ell-resultat b').textContent, note:document.querySelector('#ellStroemUd .ell-note b').textContent}; }, [f, I, T, Q]);
      const x = {Q:Q || I*T, I:I || Q/T, t:T || Q/I}, m = await tekster(page), hv = 'find ' + f + ' (' + [x.I.toFixed(2), x.t.toFixed(1), x.Q.toFixed(1)] + ')';
      t.sand(Math.abs(tal(r.svar.replace(/\./g, '')) - x[f]) <= (f === 'Q' ? .5 : f === 'I' ? .005 : .05) + 1e-9, hv + ': svaret ' + r.svar); t.sand(naer(pot(r.note), x.Q / E, .003), hv + ': antal elektroner ' + r.note);
      const find = e => tal((m.find(s => new RegExp('^[\\d.,]+ ' + e + '$').test(s)) || '').replace(/\./g, ''));
      t.sand(Math.abs(find('A') - x.I) < .051 && Math.abs(find('s') - x.t) < .51 && Math.abs(find('C') - x.Q) < .51, hv + ': tangen, uret og tælleren viser det samme som regnestykket (' + m.filter(s => / [AsC]$/.test(s)) + ')');
      t.sand(m.indexOf('·') < m.indexOf('=') && m.includes('·'), hv + ': målerne står som formlen'); }
    /* uret: undervejs er ladningen strømmen gange den tid, uret viser */
    await page.evaluate(() => { ellSaetFinder('Q'); ellSaetI(5); ellSaetT(60); }); await A.mus(page, '#ellUrKnap'); let sidst = 0;
    for(let i = 0; i < 3; i++){ await page.waitForTimeout(500); const r = await page.evaluate(() => { __ryd(); const ur = ellUr; ellTegnLedning(document.getElementById('ellLedning'), ellStroemTal()); return {ur, s:__t.map(e => e.s), knap:ellUrKnap.name ? document.getElementById('ellUrKnap').textContent : ''}; });
      const s = tal(r.s.find(x => / s$/.test(x))), C = tal(r.s.find(x => / C$/.test(x))); t.sand(r.ur > sidst && Math.abs(C - 5*r.ur) < .6 && Math.abs(s - r.ur) < .51 && r.s.some(x => /uret går 7,5 × for hurtigt/.test(x)) && r.knap === 'Stop uret', 'uret kører: efter ' + s + ' s er der talt ' + C + ' C'); sidst = r.ur; }
    await page.evaluate(() => { ellUr = 59.9; }); await page.waitForTimeout(250); t.sand((await tekster(page)).includes('300 C') && await page.evaluate(() => ellUr === null && document.getElementById('ellUrKnap').textContent === 'Start uret'), 'når tiden er gået, står resultatet, og uret kan startes igen');
    await page.evaluate(() => ellUrStart()); await page.evaluate(() => ellSaetI(8)); t.sand(await page.evaluate(() => ellUr === null), 'en skyder nulstiller uret');
    /* dobbelt strøm: dobbelt så langt på samme tid, og mod strømretningen */
    const flyttet = await page.evaluate(() => { const g = ellLedFase, cv = document.getElementById('ellLedning'), x = (I, f) => { ellLedFase = f; __ryd(); ellTegnLedning(cv, {I, t:60, Q:I*60}); return __c.filter(c => c.r === 6.5).map(c => c.x)[5]; }; const ud = [2, 4, 8].map(I => x(I, .3) - x(I, 0)); ellLedFase = g; return ud; });
    t.sand(flyttet[0] < 0 && naer(flyttet[1], 2*flyttet[0], .001) && naer(flyttet[2], 4*flyttet[0], .001), 'prikkerne løber mod strømretningen, og dobbelt strøm er dobbelt fart (' + flyttet.map(x => x.toFixed(1)) + ')');
    A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- kredsen: farten, vejen, spolingen og luppen ---------- */
  const drift = async () => {
    const {page, ctx, fejl} = await aabn(1366, 680); await A.vis(page, ['el', 'ledning']);
    const fart = I => I / (8.5e28 * 1.5e-6 * E), S = () => page.evaluate(() => ({vej:ellDriftVej, ur:ellDriftUr, note:document.getElementById('ellDriftNote').innerText, spol:[...document.querySelectorAll('.ell-spol')].map(b => b.disabled), tal:document.querySelector('#ellDriftTal b').textContent}));
    for(const I of [.5, 5, 10, 16]){ await page.evaluate(I => ellSaetDriftI(I), I); t.sand(Math.abs(tal((await S()).tal) - fart(I)*1000) < .0051, I + ' A: elektronernes fart er ' + (fart(I)*1000).toFixed(2) + ' mm/s'); }
    await page.evaluate(() => ellSaetDriftI(5)); let s = await S(); t.lig([s.vej, s.spol], [0, [true, true]], 'slukket: elektronen står stille, og der kan ikke spoles'); t.sand(/Hvor længe er elektronen/.test(s.note) && !/3,4 timer/.test(s.note), 'spørgsmålet står der, før elektronen er fremme, uden svaret');
    t.sand((await kreds(page, 0)).t.some(x => /kredsen er brudt/.test(x)), 'slukket: der står, at kredsen er brudt');
    await A.mus(page, '#ellDriftKnap'); await page.waitForTimeout(1200); s = await S(); t.sand(s.ur > .8 && naer(s.vej / s.ur, fart(5), .001) && !s.spol[0], 'tændt: elektronen kryber i rigtig tid (' + (s.vej*1000).toFixed(2) + ' mm på ' + s.ur.toFixed(1) + ' s)');
    await A.mus(page, '.ell-spol:last-child'); await page.waitForFunction(() => ellSpol === 0, null, {timeout:6000}); s = await S(); t.sand(s.ur >= 3599 && s.ur < 3612 && naer(s.vej, s.ur*fart(5), .001), 'spol 1 time frem: ' + s.vej.toFixed(2) + ' m'); t.sand(!/3,4 timer/.test(s.note), 'efter én time er svaret stadig ikke vist');
    await page.evaluate(() => { ellDriftSpol(3600); ellDriftSpol(3600); ellDriftSpol(600); ellDriftSpol(600); ellDriftSpol(600); }); await page.waitForFunction(() => ellSpol === 0, null, {timeout:6000}); s = await S();
    t.sand(s.vej > 3 && naer(3/fart(5)/3600, 3.4, .01) && /3,4 timer/.test(s.note), 'når den er fremme, står der 3,4 timer');
    await A.mus(page, '#ellDriftKnap'); s = await S(); await page.waitForTimeout(300); t.lig((await S()).vej, s.vej, 'slukket igen: den bliver, hvor den er');
    /* vejen: fra minus langs den nederste ledning til lampen, og øverst tilbage til plus. Luppen har den altid med */
    const P = []; for(const m of [0, .002, .0099, .5, 1.5, 2.6, 3, 3.5, 5, 5.99]) P.push([m, await kreds(page, m)]);
    const o = Object.fromEntries(P.map(([m, r]) => [m, r.folg])), la = P[0][1].lampe;
    t.sand(o[.5].x > o[0].x && o[1.5].x > o[.5].x && Math.abs(o[1.5].y - o[0].y) < 1 && o[0].y > la.y, 'fra minus går elektronen langs den nederste ledning mod lampen'); t.sand(Math.hypot(o[3].x - la.x, o[3].y - la.y) < 1.5, 'efter 3 m er den ved lampen');
    t.sand(o[5].x < o[3.5].x && o[5].y < la.y && Math.abs(o[5.99].x - o[0].x) < 4, 'derefter går den øverst tilbage til plus'); const L = la.x - o[0].x + (o[0].y - la.y); t.sand(naer(o[1.5].x - o[0].x, L/2, .02), 'kredsen er tegnet i skala');
    t.sand(P.every(([, r]) => r.lup && r.lup.x > 20 && r.lup.x < r.b - 20), 'elektronen er altid synlig i luppen (' + P.map(([, r]) => Math.round((r.lup || {}).x)) + ')');
    t.sand(P[3][1].t.includes('500') && P[3][1].t.includes('510 mm'), 'linealen viser, hvor på vejen luppen er');
    A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- på skærmen, uden tekst oven i tekst, og genvejene i »I anlægget« ---------- */
  const skaerm = async ([w, h]) => {
    const {page, ctx, fejl} = await aabn(w, h), hv = w + '×' + h + ': ';
    const bund = Q => page.evaluate(Q => Q.map(q => Math.round(document.querySelector(q).getBoundingClientRect().bottom)), Q);
    await A.vis(page, ['el', 'ladning']); await page.waitForTimeout(100); let B;
    for(const [i, n] of [[2, 0], [3, 3], [5, 11], [5, -3], [4, -2]]){ await page.evaluate(([i, n]) => { ellStof = i; ellFjernet = n; ellTegnLadning(); }, [i, n]); B = await bund(['#ellAtom svg', '.ell-styr', '#ellLadningUd .ell-svar']); t.sand(Math.max(...B) <= h, hv + 'Ladning: atomet, knapperne og svaret er på skærmen for stof ' + i + ' med ladning ' + n + ' (' + B + ')');
      t.lig(await page.evaluate(() => [...document.querySelectorAll('#ellLadningUd .ell-svar-blok b')].filter(e => { const g = document.createRange(); g.selectNodeContents(e); const r = g.getBoundingClientRect(), k = e.parentNode.getBoundingClientRect(); return r.right > k.right - 4 || r.height > 34; }).map(e => e.textContent)), [], hv + 'svarene står på én linje i deres felter'); }
    await A.vis(page, ['el', 'stroem']); await page.waitForTimeout(100); B = await bund(['#ellLedning', '#ellStroemUd .ell-regne', '#ellUrKnap']); t.sand(Math.max(...B) <= h, hv + 'Strøm: målerne, skyderne og regnestykket er på skærmen (' + B + ')');
    await A.vis(page, ['el', 'ledning']); await page.waitForTimeout(100); B = await bund(['#ellDrift', '#ellDriftNote', '#ellDriftKnap']); t.sand(Math.max(...B) <= h, hv + 'I ledningen: kredsen, luppen og knapperne er på skærmen (' + B + ')');
    await A.vis(page, ['el', 'anlaeg']); const n = await page.evaluate(() => document.querySelectorAll('.ell-hop button').length); t.lig(n, 9, hv + 'ni genveje');
    for(let i = 1; i <= n; i += w === 1366 ? 1 : 4){ await page.evaluate(() => scrollTo({top:0, behavior:'instant'})); await page.evaluate(i => document.querySelectorAll('.ell-hop button')[i - 1].click(), i);
      await page.waitForFunction(() => new Promise(o => { let y = -1, k = 0; const f = () => { k = scrollY === y ? k + 1 : 0; y = scrollY; k > 8 ? o(true) : requestAnimationFrame(f); }; f(); })); const r = await page.evaluate(() => { const e = document.querySelector('.ell-fundet .ell-h3'), r = e.getBoundingClientRect(); return {t:r.top, tekst:e.textContent, n:document.querySelectorAll('.ell-fundet').length}; });
      t.sand(r.t >= 0 && r.t < h - 60, hv + 'genvej ' + i + ' viser »' + r.tekst + '« (' + Math.round(r.t) + ')'); await page.evaluate(() => document.querySelectorAll('.ell-fundet').forEach(e => e.classList.remove('ell-fundet'))); }
    t.lig(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, hv + 'ingen vandret rulning'); A.ingenFejl(t, fejl); await ctx.close();
  };
  const overlap = async (w, h, ctx0) => {
    const {page, ctx, fejl} = await aabn(w, h, ctx0), gale = [];
    const tjek = async (cv, hvad, tegn, x) => { const r = await page.evaluate(([cv, tegn, x]) => { (0, eval)('(' + tegn + ')')(x); const l = __t.filter(e => e.cv === cv && !/^[+−·=]$/.test(e.s)), ud = [], B = parseFloat(document.getElementById(cv).style.width); l.forEach((a, i) => { if(a.v < -1 || a.h > B + 1) ud.push(a.s + ' (uden for)'); l.slice(i + 1).forEach(b => { if(a.v < b.h - 1 && b.v < a.h - 1 && a.o < b.n && b.o < a.n) ud.push(a.s + ' / ' + b.s); }); }); return ud; }, [cv, String(tegn), x]); if(r.length) gale.push(hvad + ': ' + r.join('; ')); };
    await A.vis(page, ['el', 'stroem']); await page.waitForTimeout(80);
    for(const [f, I, T, Q, ur] of [['Q', 5, 60, 300, null], ['Q', 20, 600, 300, 100], ['I', 5, 1, 2000, null], ['t', .1, 60, 2000, 30]]) await tjek('ellLedning', f + (ur ? ' med uret i gang' : ''), ([f, I, T, Q, ur]) => { ellI = I; ellT = T; ellQ = Q; ellSaetFinder(f); ellUr = ur; __ryd(); ellTegnLedning(document.getElementById('ellLedning'), ellStroemTal()); ellUr = null; }, [f, I, T, Q, ur]);
    await A.vis(page, ['el', 'ledning']); await page.waitForTimeout(80);
    for(const [on, vej, ur] of [[false, 0, 0], [true, .004, 16], [true, .88, 3600], [true, 3.6, 14700], [false, 2.95, 120000]]) await tjek('ellDrift', 'kredsen ' + (on ? 'tændt' : 'slukket') + ' ved ' + vej + ' m', ([on, vej, ur]) => { ellDriftTaendt = on; ellDriftVej = vej; ellDriftUr = ur; __ryd(); ellTegnDrift(document.getElementById('ellDrift')); ellDriftTaendt = false; }, [on, vej, ur]);
    t.lig(gale, [], w + ' px: ingen tekst i tegningerne ligger oven i en anden eller uden for'); t.lig(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, w + ' px: ingen vandret rulning'); A.ingenFejl(t, fejl); await ctx.close();
  };
  /* »reducer bevægelse«: prikkerne står, uret viser resultatet, og spolingen springer */
  const roligt = async () => {
    const {page, ctx, fejl} = await aabn(1366, 680, {viewport:{width:1366, height:680}, reducedMotion:'reduce'}); await A.vis(page, ['el', 'stroem']); await page.waitForTimeout(300); await A.mus(page, '#ellUrKnap');
    t.lig(await page.evaluate(() => [ellLedFase, ellUr]), [0, null], 'reducer bevægelse: prikkerne står stille, og uret viser resultatet'); await A.vis(page, ['el', 'ledning']); await A.mus(page, '#ellDriftKnap'); await A.mus(page, '.ell-spol:last-child'); t.sand(await page.evaluate(() => ellDriftUr >= 3600 && ellSpol === 0), 'reducer bevægelse: spolingen springer direkte'); A.ingenFejl(t, fejl); await ctx.close();
  };

  await Promise.all([ladning(), stroem(), drift()]); await Promise.all([skaerm(SKAERME[0]), skaerm(SKAERME[1]), roligt()]); await Promise.all([skaerm(SKAERME[2]), skaerm(SKAERME[3]), overlap(1366, 680), overlap(390, 844, {isMobile:true, hasTouch:true})]);
  await b.close(); t.slut();
})();
