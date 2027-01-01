/* Test 34: spørgsmålene om lodning og svejsning i quizzen. Facit står her og ikke i appen. Testen ser også efter, at
   quizzen siger det samme som fanen, at tippet ikke røber svaret, og at et nyt område ikke ændrer elevens mærker
   eller underviserens koder. */
const A = require('./app.cjs');
const ANTAL = {'lod-fuge':7, 'lod-valg':6, 'lod-baggas':6, 'lod-flamme':6, 'lod-sikker':3};
const FACIT = [
  [/^Hvad er forskellen på lodning/, /kun loddet, ved svejsning smelter også rørene/], [/grænsen mellem blødlodning/, 450], [/^Sæt metallerne i rækkefølge/, 'Tinlod|Hårdlod med kobber, fosfor og sølv|Kobber|Stål'],
  [/^Hvad hedder den kraft/, 'kapillarkraft'], [/^Du halverer spalten/, /dobbelt så stærkt/], [/godstykkelse på 1,2 mm/, 3.6], [/som en ring i kanten/, /for koldt længere inde/],
  [/fosforlod bruges til kobber mod kobber/, /tager oxygenet fra kobberoxidet/], [/ikke bruge fosforlod til stål/, /sprødt lag/], [/^Hvad gør flusmidlet/, 'Det opløser oxidet på metallet|Det beskytter den varme overflade mod luften'],
  [/^Hvilket giftigt metal/, 'cadmium'], [/^Hvorfor leder du nitrogen/, /oxygen væk/], [/kommet en sort skal/, /^Kobberoxid$/],
  [/^Sæt trinene i rækkefølge, når du lodder/, 'Skyl røret igennem med nitrogen|Skru ned til en svag strøm|Varm samlingen op, og lod|Lad gassen løbe, mens røret køler|Luk for nitrogenet'], [/^Jo højere tryk baggassen/, false],
  [/^Du lukker for nitrogenet/, /glødeskal/], [/sorte flager i filteret/, /uden nitrogen/], [/^2 C₂H₂ skal bruge 5 O₂/, 3], [/^Hvorfor må acetylen aldrig/, /eksploderer/], [/^Hvorfor bruger man argon/, /ædelgas/],
  [/ætsende, giftig røg/, 'R134a|R32|R22'], [/^Hvad skal være på plads/, 'Kølemidlet er opsamlet|Brandslukkeren står inden for rækkevidde|Acetylenflasken står op og er spændt fast'], [/^Du skal svejse et stålrør/, /uddannelsesbevis/]];
const LOV = [[/blødlodning og hårdlodning/, /\(EF\) nr\. 1907\/2006, bilag XVII, punkt 23, stk\. 8/], [/^Hvilket giftigt metal/, /\(EF\) nr\. 1907\/2006, bilag XVII, punkt 23, stk\. 8 og 9/], [/^Hvad skal være på plads/, /\(EU\) 2024\/573, artikel 8, stk\. 1/], [/^Du skal svejse et stålrør/, /nr\. 1978 af 27\/10\/2021, § 14, stk\. 1/]];
const KODE = 'KØL-G01700R';      /* lavet med den gamle liste: Kølemidler, Stråling og Sikkerhed, 10 spørgsmål */

(async () => {
  const t = A.test('34 lodquiz'), b = await A.browser();
  const {page, ctx, fejl} = await A.aaben(b, 1366, 680); page.setDefaultTimeout(8000);

  /* ---------- facit ---------- */
  const Q = await page.evaluate(() => QZ.filter(q => q.t === 'lod')), find = re => { const l = Q.filter(q => re.test(q.q)); t.lig(l.length, 1, 'netop ét spørgsmål passer til ' + re); return l[0] || {}; };
  t.lig(Q.length, 28, 'spørgsmål om lodning og svejsning'); const n = {}; Q.forEach(q => { n[q.k] = (n[q.k] || 0) + 1; }); t.lig(n, ANTAL, 'fordelt på kompetencer');
  for(const [re, f] of FACIT){
    const q = find(re), svar = q.type === 'tal' ? q.svar : q.type === 'sandt' ? q.c : q.type === 'tekst' ? q.svar[0] : q.type === 'orden' ? q.o.join('|') : q.type === 'multi' ? q.c.map(i => q.o[i]).join('|') : q.o[q.c];
    if(f instanceof RegExp) t.sand(f.test(svar), 'facit til ' + re + ' (' + svar + ')'); else t.lig(svar, f, 'facit til ' + re);
  }
  for(const [re, l] of LOV) t.sand(l.test(find(re).e), 'forklaringen viser, hvor det står i loven: ' + re);
  const par = find(/^Sæt fejlen sammen/).par; for(const [a, c] of [[/Små huller/, /blæste/], [/Sort rod/, /luft i røret/], [/på stål revner/, /fosfor/], [/løb ud ad røret/, /varmere end fittingen/]]) t.sand(par.some(p => a.test(p[0]) && c.test(p[1])), 'par: ' + a);
  t.sand(!par.some(p => /perle|klat/.test(p[0])), 'ingen fejl, der kan have to årsager: lod, der perler, kan skyldes både oxid og kulde');
  const fl = find(/^Sortér kendetegnene/); t.lig(fl.brikker.map(x => x[1]), [0, 0, 1, 1, 2, 2], 'flammerne');
  /* skemaet går op */
  { const q = find(/^Afstem skemaet: P/), a = q.koef; t.lig([a[0], a[1], a[1]], [2*a[2], a[3], 5*a[2]], 'P, Cu og O går op'); }

  /* ---------- quizzen og fanen siger det samme ---------- */
  const s = await page.evaluate(() => LOD_SVAR.map(r => r.findIndex(x => x[0] === 1))), val = find(/^Hvilket lod vælger du/), RK = {'Kobber mod kobber':0, 'Kobber mod messing':1, 'Kobber mod stål':2, 'Stål mod stål':3, 'Kobber mod rustfrit stål':2};
  for(const [navn, k] of val.brikker) t.lig(k, s[RK[navn]], navn + ': det billigste lod, der holder, er det samme som i »Vælg loddet«');

  /* ---------- tippet og ordlyden røber ikke svaret ---------- */
  for(const q of Q.filter(q => ['tal', 'tekst', 'afstem', 'udfyld'].includes(q.type))){
    const x = await page.evaluate(i => { const q = QZ.filter(q => q.t === 'lod')[i]; resetQuizScreens(); qz.traening = true; qz.tf = {}; qzStart(); qz.liste = [q]; qz.i = 0; qzSpg(); return (document.getElementById('quizQ').textContent + ' ' + document.getElementById('quizOptions').textContent).toLowerCase(); }, Q.indexOf(q));
    const ord = q.type === 'tal' ? [String(q.svar).replace('.', ',') + ' ' + q.enhed, '3 gange', 'tre gange'] : q.type === 'afstem' ? ['2 p + 5'] : q.type === 'udfyld' ? q.huller.map(h => h[0]) : q.svar.filter(v => v.length > 2);
    t.lig(ord.filter(o => x.includes(o.toLowerCase())), [], 'svaret står ikke i spørgsmålet eller tippet: ' + q.q.slice(0, 50));
  }
  const mc = Q.filter(q => !q.type), laengst = mc.filter(q => q.o.every((o, i) => i === q.c || o.length < q.o[q.c].length)); t.sand(laengst.length <= mc.length / 4, 'det rigtige svar er sjældent det længste (' + laengst.length + ' af ' + mc.length + ')');
  for(const q of Q) t.sand(q.hint || /^lod-/.test(q.k), 'der er et spor til ' + q.q.slice(0, 40));

  /* ---------- i quizzen ---------- */
  await page.evaluate(() => { resetQuizScreens(); qz.emner.clear(); LR.saetMaade(false); }); await A.vis(page, ['quiz', null]);
  t.lig(await page.evaluate(() => Object.keys(QZ_EMNE).sort().join() === Object.keys(LR.OMR).sort().join() && Object.keys(QZ_EMNE).length), 14, 'quizzen og elevens overblik har de samme 14 områder');
  await A.mus(page, '#qzEmner [onclick="qzSaetEmne(\'lod\')"]'); t.sand(/emnet Lodning og svejsning.*28 spørgsmål/.test((await page.textContent('#qzPulje')).replace(/\s+/g, ' ')), 'emnet kan vælges, og der er 28 spørgsmål');
  const st = await page.evaluate(() => [document.getElementById('qzStartBtn').getBoundingClientRect().bottom, document.documentElement.scrollWidth - innerWidth]); t.sand(st[1] <= 0, 'intet stikker ud'); await A.rolig(page);

  /* træningsrunden: to forkerte svar giver mini-lektionen om netop det, og knappen fører til fanen */
  for(const k of Object.keys(ANTAL)){
    const r = await page.evaluate(k => { const q = QZ.filter(q => q.k === k).sort((a, b) => b.d - a.d)[0]; resetQuizScreens(); LR.saetMaade(true); qz.tf = {}; qzStart(); qz.liste = [q]; qz.i = 0; qzSpg(); qzAfslut(q, false, 'x', 'y'); const spor = document.getElementById('quizFeedback').textContent; qzSpg(); qzAfslut(q, false, 'x', 'y'); return {spor, lekt:document.getElementById('quizFeedback').innerText, lettere:!!document.querySelector('#quizFeedback [onclick="LR.tagLettere()"]')}; }, k);
    t.sand(/prøv igen/i.test(r.spor) && r.spor.length > 60, k + ': første fejl giver et spor'); t.sand(/Lodning og svejsning/.test(r.lekt) && r.lekt.length > 200 && r.lettere, k + ': anden fejl giver en mini-lektion og en lettere opgave');
  }
  await page.click('#quizFeedback button:has-text("Åbn Lodning og svejsning")'); t.sand(await page.isVisible('#view-lod'), 'mini-lektionen åbner fanen');
  /* resultatet sender eleven det rigtige sted hen */
  await page.evaluate(() => { showTab('quiz'); resetQuizScreens(); LR.saetMaade(false); qz.emner.clear(); qzStart(); qz.liste = QZ.filter(q => q.t === 'lod' && !q.type).slice(0, 1); qz.i = 0; qz.log = []; qzSpg(); });
  await page.click(`#quizOptions .quiz-opt:nth-child(${await page.evaluate(() => qz.vist.findIndex(i => i !== qz.liste[0].c)) + 1})`); await page.click('#quizNextBtn'); t.sand(/Lod selv/.test(await page.textContent('#qzFeed')), 'rådet efter runden peger på »Lod selv«');
  await page.click('#qzFeed button:has-text("Gå til Lodning og svejsning")'); t.sand(await page.isVisible('#view-lod'), 'og knappen fører derhen');

  /* ---------- elevens overblik ---------- */
  await page.evaluate(() => showTab('elev')); await page.fill('#lrHold', 'KØL'); await page.fill('#lrNavn', 'Prøve'); await page.click('[onclick="LR.opret()"]');
  for(const k of Object.keys(ANTAL)){ await page.evaluate(k => LR.gaaTil(k), k); t.sand(await page.evaluate(k => { const s = LR.STED[k], e = document.getElementById('ufp-' + s.fane + '-' + s.uf), b = document.querySelector('#view-lod .uf-knap.on'); return e.offsetParent !== null && b.textContent.includes(s.navn); }, k), k + ': »Øv« fører til afsnittet med samme navn'); }
  /* et rigtigt svar tæller med, og det bliver husket */
  await page.evaluate(() => { showTab('quiz'); resetQuizScreens(); LR.saetMaade(false); qzStart(); qz.liste = QZ.filter(q => q.k === 'lod-baggas' && !q.type).slice(0, 1); qz.i = 0; qzSpg(); });
  await page.click(`#quizOptions .quiz-opt:nth-child(${await page.evaluate(() => qz.vist.indexOf(qz.liste[0].c)) + 1})`); t.sand(await page.evaluate(() => LR.mastery('lod-baggas').n === 1 && LR.mastery('lod-baggas').rigtige === 1), 'svaret tæller i elevens progression');
  await page.reload(); t.lig(await page.evaluate(() => LR.mastery('lod-baggas').n), 1, 'og huskes efter genindlæsning');

  /* ---------- det, der ikke må ændre sig ---------- */
  await page.evaluate(() => { showTab('elev'); }); await page.fill('#pakKodeFelt', KODE); await page.click('[onclick="LR.tilfoejPakke()"]'); t.lig(await page.textContent('.pak-titel'), 'Kølemidler · Stråling og drivhuseffekt · Sikkerhed', 'en gammel opgavekode betyder det samme som før');
  await page.click('[onclick="LR.koerPakke(0)"]'); t.lig(await page.evaluate(() => [qz.liste.length, qz.liste.filter(q => !['koel', 'gw', 'sikker'].includes(q.t)).length]), [10, 0], 'og giver kun spørgsmål fra de tre områder');
  const maerke = await page.evaluate(() => { const K = {}; Object.entries(LR.KOMP).forEach(([k, v]) => { if(v.omr !== 'lod' && !K[v.omr]) K[v.omr] = k; }); LR._S.h.length = 0; Object.values(K).forEach((k, i) => LR._S.h.push({ts:Date.now(), a:'x' + i, k, ok:1, f:1})); LR.tegn(); showTab('elev'); return [Object.keys(K).length, document.getElementById('elevIndhold').innerText]; });
  t.lig(maerke[0], 13, 'de gamle områder'); t.sand(/13 af de 14 områder/.test(await page.evaluate(() => document.getElementById('elevIndhold').innerHTML)), 'mærket »Hele vejen rundt« siger 13 af 14');
  t.sand(await page.evaluate(() => LR.data().maerker.includes('Hele vejen rundt')), 'den, der har været rundt i de 13 gamle områder, har stadig mærket');

  A.ingenFejl(t, fejl); await ctx.close(); await b.close(); t.slut();
})();
