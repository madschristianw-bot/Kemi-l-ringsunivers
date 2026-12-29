/* Quizzen: hvert eneste spørgsmål vises og besvares gennem brugerfladen. Facit skal godkendes,
   et forkert svar skal afvises, og forklaringen skal kunne læses. */
const A = require('./app.cjs');

(async () => {
  const t = A.test('04 quiz');
  const b = await A.browser();
  const {page, fejl} = await A.aaben(b, 1366, 768);
  await A.vis(page, ['quiz', null]);

  const r = await page.evaluate(daarlig => {
    const D = new RegExp(daarlig), fejl = [], $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
    const skriv = (e, v) => { e.value = v; };
    const komma = v => String(v).replace('.', ',');
    /* besvarer det viste spørgsmål rigtigt eller forkert med de samme klik og felter som eleven */
    const svar = {
      mc:     (q, ok) => $$('#quizOptions .quiz-opt')[qz.vist.indexOf(ok ? q.c : (q.c + 1) % q.o.length)].click(),
      sandt:  (q, ok) => $$('#quizOptions .qz-sf')[(ok ? q.c : !q.c) ? 0 : 1].click(),
      tal:    (q, ok) => { skriv($('#qzTalInput'), komma(ok ? q.svar : q.svar + Math.max(1, Math.abs(q.svar), 10 * (q.tol || 0)))); qzTjek(); },
      multi:  (q, ok) => { const v = ok ? q.c : q.c.length > 1 ? q.c.slice(1) : q.o.map((_, i) => i).filter(i => !q.c.includes(i));
                           v.forEach(i => $$('#quizOptions .qz-multi')[qz.vist.indexOf(i)].click()); qzTjek(); },
      orden:  (q, ok) => { const v = q.o.map((_, i) => i); if(!ok) v.reverse();
                           v.forEach(i => $(`#qzOrdenPulje [onclick="qzOrdenTilfoej(${i})"]`).click()); qzTjek(); },
      par:    (q, ok) => { q.par.forEach((_, i) => { $(`#qzPar [onclick="qzParKlik('v',${i})"]`).click();
                           $(`#qzPar [onclick="qzParKlik('h',${ok ? i : (i + 1) % q.par.length})"]`).click(); }); qzTjek(); },
      tekst:  (q, ok) => { skriv($('#qzTekstInput'), ok ? q.svar[0] : 'xyz'); qzTjek(); },
      afstem: (q, ok) => { $$('#quizOptions .qz-koef').forEach((e, i) => skriv(e, q.koef[i] + (!ok && !i ? 1 : 0))); qzTjek(); },
      udfyld: (q, ok) => { $$('#quizOptions .qz-hul').forEach((e, i) => skriv(e, ok ? q.huller[i][0] : 'xyz')); qzTjek(); },
      sorter: (q, ok) => { q.brikker.forEach((x, i) => { $(`#qzSorter [onclick="qzSorterVaelg(${i})"]`).click();
                           $$('#qzSorter .qs-kasse')[!ok && !i ? (x[1] + 1) % q.kasser.length : x[1]].click(); }); qzTjek(); }
    };
    const antal = {}, noegler = {};
    resetQuizScreens(); qz.traening = false; qzStart();      // »Test dig selv«: hvert svar bedømmes med det samme
    QZ.forEach((q, nr) => {
      const type = q.type || 'mc', hvem = `nr. ${nr + 1} (${type}) »${q.q.replace(/<[^>]+>/g, '').slice(0, 70)}«`;
      const f = m => fejl.push(hvem + ': ' + m);
      antal[type] = (antal[type] || 0) + 1;
      const n = q.idq || q.q;
      if(noegler[n]) f('samme spørgsmål som nr. ' + noegler[n]);
      noegler[n] = nr + 1;
      if(!QZ_EMNE[q.t]) f('ukendt emne ' + q.t);
      if(!LR.KOMP[q.k]) f('ukendt kompetence ' + q.k);
      if(![1, 2, 3].includes(q.d)) f('sværhedsgraden er ' + q.d);
      if(q.o && new Set(q.o).size !== q.o.length) f('to ens svarmuligheder');
      if(!svar[type]){ f('ukendt type'); return; }
      [true, false].forEach(ok => {
        try{
          qz.liste = [q]; qz.i = 0; qzSpg();
          svar[type](q, ok);
          const fb = $('#quizFeedback'), god = fb.classList.contains('good'), daar = fb.classList.contains('bad');
          if(!god && !daar) f((ok ? 'facit' : 'et forkert svar') + ' giver intet resultat');
          else if(ok && !god) f('facit bliver ikke godkendt');
          else if(!ok && !daar) f('et forkert svar bliver godkendt');
          const s = $('#quizPlay').textContent, d = D.exec(s);
          if(d) f('»' + s.slice(Math.max(0, d.index - 30), d.index + 25).replace(/\s+/g, ' ') + '«');
          if(ok && fb.textContent.trim().length < 25) f('forklaringen mangler');
        }catch(e){ f((ok ? 'rigtigt' : 'forkert') + ' svar giver fejlen ' + e.message); }
      });
      /* alle skrivemåder, der står i facit, skal godkendes */
      (type === 'tekst' ? [q.svar] : type === 'udfyld' ? q.huller : []).forEach(l => l.forEach(s => { if(!qzTekstRammer(s, l)) f('skrivemåden »' + s + '« bliver ikke godkendt'); }));
    });
    return {fejl, antal, n:QZ.length};
  }, A.DAARLIG.source);
  t.sand(r.n >= 400, 'kun ' + r.n + ' spørgsmål i quizzen');
  t.lig(Object.keys(r.antal).length, 10, 'antal spørgsmålstyper');
  r.fejl.forEach(f => t.sand(false, f));
  t.ok += r.n * 2 - r.fejl.length;

  /* en hel runde fra start til resultat, hvor det første svar er forkert */
  await page.evaluate(() => { resetQuizScreens(); qz.emner.clear(); qz.antal = 10; qzStart(); qz.liste = QZ.filter(q => (q.type || 'mc') === 'mc').slice(0, 10); qzSpg(); });
  for(let i = 0; i < 10; i++){
    const k = await page.evaluate(i => qz.vist.indexOf(i ? qz.liste[qz.i].c : (qz.liste[qz.i].c + 1) % qz.liste[qz.i].o.length), i);
    await page.click(`#quizOptions .quiz-opt:nth-child(${k + 1})`);
    await page.click('#quizNextBtn');
  }
  t.sand(await page.isVisible('#quizResult'), 'runden slutter ikke med et resultat');
  t.lig(await page.textContent('#resultPct'), '90%', 'resultatet af 9 rigtige ud af 10');
  t.sand(/1 forkerte/.test(await page.textContent('#qzRetryWrong')), 'knappen til de forkerte mangler');

  /* træningsrunden: et forkert svar giver et spor og et forsøg mere */
  await page.evaluate(() => { resetQuizScreens(); LR.saetMaade(true); qz.tf = {}; qzStart(); qz.liste = QZ.filter(q => (q.type || 'mc') === 'mc').slice(0, 1); qzSpg(); });
  const klik = async rigtig => page.click(`#quizOptions .quiz-opt:nth-child(${await page.evaluate(r => qz.vist.indexOf(r ? qz.liste[0].c : (qz.liste[0].c + 1) % qz.liste[0].o.length), rigtig) + 1})`);
  await klik(false);
  const facit = () => page.evaluate(() => document.querySelectorAll('#quizOptions .correct').length);
  t.lig(await facit(), 0, 'træningsrunden viser facit, før eleven har fået sit andet forsøg');
  t.sand(/prøv igen/i.test(await page.textContent('#quizFeedback')), 'træningsrunden giver ikke et forsøg mere');
  await page.click('#quizFeedback button.primary');
  await klik(true);
  t.sand(/2\. forsøg/.test(await page.textContent('#quizFeedback')) && await page.isVisible('#quizNextBtn'), 'træningsrunden kommer ikke videre efter andet forsøg');

  /* det samme, hvor der er flere rigtige: kun det, eleven selv har ramt, må være grønt — og »Vis mig svaret« viser det hele */
  await page.evaluate(() => { resetQuizScreens(); LR.saetMaade(true); qz.tf = {}; qzStart(); qz.liste = QZ.filter(q => q.type === 'multi' && q.c.length > 1).slice(0, 1); qz.i = 0; qzSpg(); });
  for(let n = 1; n <= 2; n++){
    await page.evaluate(() => { const c = qz.liste[0].c, B = [...document.querySelectorAll('#quizOptions .qz-multi')]; B.find(b => c.includes(qz.vist[+b.dataset.i])).click(); B.find(b => !c.includes(qz.vist[+b.dataset.i])).click(); qzTjek(); });
    t.lig(await facit(), 1, `flere rigtige, forsøg ${n}: kun elevens eget rigtige svar må være grønt`);
    if(n === 1) await page.click('#quizFeedback button.primary');
  }
  await page.evaluate(() => LR.visSvaret());
  t.lig(await facit(), await page.evaluate(() => qz.liste[0].c.length), '»Vis mig svaret« viser alle de rigtige');

  A.ingenFejl(t, fejl);
  await b.close();
  t.slut();
})();
