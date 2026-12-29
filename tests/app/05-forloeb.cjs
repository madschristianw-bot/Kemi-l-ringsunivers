/* Elevens forløb: alle missioner gennemføres med facit, og arbejdet overlever både genindlæsning
   og turen gennem en progressionsfil til en anden computer. */
const A = require('./app.cjs');
const path = require('path');

(async () => {
  const t = A.test('05 missioner og progression');
  const b = await A.browser();
  const {page, fejl} = await A.aaben(b, 1366, 768);

  /* missionerne ligger lukket inde i koden, så listen læses fra filen og regnes ud på siden */
  const {html} = A.scripts(), i = html.indexOf('const MISSIONER = ['), kode = html.slice(i + 18, html.indexOf('\n];', i) + 3);
  const missioner = await page.evaluate(k => new Function('return ' + k)().map(m => ({id:m.id, titel:m.titel, trin:m.trin.map(x => ({type:x.type, svar:x.svar, n:(x.valg || []).length}))})), kode);
  t.sand(missioner.length >= 7, 'fandt kun ' + missioner.length + ' missioner');

  /* eleven skriver sit navn som første gang */
  await page.fill('#lrHold', 'T'); await page.fill('#lrNavn', 'Test'); await page.click('[onclick="LR.opret()"]');
  await page.evaluate(() => showTab('mis'));
  for(const m of missioner){
    await page.evaluate(id => LR.aabnMission(id), m.id);
    for(const [n, x] of m.trin.entries()){
      const hvor = `${m.titel}, trin ${n + 1}`;
      if(x.type === 'valg'){
        t.sand(x.svar >= 0 && x.svar < x.n, `${hvor}: facit peger på et svar, der ikke findes`);
        await page.click(`#misIndhold .mis-valgknap[data-i="${x.svar}"]`);
      } else {
        await page.fill('#misSvarFelt', x.type === 'tal' ? String(x.svar).replace('.', ',') : x.svar[0]);
        await page.press('#misSvarFelt', 'Enter');
      }
      const s = await page.textContent('#misFb');
      if(!t.sand(s.startsWith('Rigtigt'), `${hvor}: facit bliver ikke godkendt (${s.trim().slice(0, 60)})`)) break;
      t.sand(!A.DAARLIG.test(s), `${hvor}: regnefejl i forklaringen`);
      await page.click('#misFb button.primary');
    }
    const s = await page.textContent('#misIndhold');
    t.sand(/gennemført/i.test(s) && s.includes(`${m.trin.length} af ${m.trin.length}`), `${m.titel} slutter ikke som gennemført`);
    await page.evaluate(() => LR.lukMission());
  }

  const staar = p => p.evaluate(() => ({navn:LR._S.elev.navn, h:LR._S.h.length, m:Object.keys(LR._S.missioner).filter(k => LR._S.missioner[k].faerdig).sort()}));
  const foer = await staar(page);
  t.lig(foer.m.length, missioner.length, 'gennemførte missioner i elevens progression');
  await page.reload();
  t.lig(await staar(page), foer, 'progressionen efter genindlæsning');

  /* et forkert svar giver et spor og et forsøg mere — uden at facit bliver vist. Og sagen bliver stående hele vejen */
  {
    const p2 = await A.aaben(b, 1366, 768), p = p2.page;
    await p.fill('#lrHold', 'T'); await p.fill('#lrNavn', 'Test'); await p.click('[onclick="LR.opret()"]'); await p.evaluate(() => showTab('mis'));
    const m = missioner.find(m => m.trin[0].type === 'valg' && m.trin.length > 1), x = m.trin[0], forkert = (x.svar + 1) % x.n;
    await p.evaluate(id => LR.aabnMission(id), m.id);
    await p.click(`#misIndhold .mis-valgknap[data-i="${forkert}"]`);
    t.sand(/prøv igen/i.test(await p.textContent('#misFb')), 'missionen giver ikke et forsøg mere');
    t.lig(await p.locator('.mis-valgknap.rigtig').count(), 0, 'missionen viser facit, før eleven har fået sit andet forsøg');
    await p.click('#misFb button');
    t.lig(await p.evaluate(() => [...document.querySelectorAll('.mis-valgknap:disabled')].map(b => +b.dataset.i)), [forkert], 'kun det svar, eleven har prøvet, er slået fra');
    await p.click(`#misIndhold .mis-valgknap[data-i="${(x.svar + 2) % x.n}"]`);
    t.lig(await p.evaluate(() => [...document.querySelectorAll('.mis-valgknap.rigtig')].map(b => +b.dataset.i)), [x.svar], 'efter to forkerte svar vises det rigtige');
    await p.click('#misFb button.primary');
    const s = await p.evaluate(() => ({sag:document.querySelector('.mis-optakt').getClientRects().length > 0, fundet:document.querySelectorAll('.mis-fundet li').length,
      ved:document.querySelector('.mis-sag').getBoundingClientRect().right <= document.querySelector('.mis-spg').getBoundingClientRect().left}));
    t.lig(s, {sag:true, fundet:1, ved:true}, 'på trin 2 står sagen ved siden af spørgsmålet med det, der er fundet ud af');
    A.ingenFejl(t, p2.fejl, 'mission med forkerte svar');
  }

  /* gem i en fil, og hent den i en tom browser */
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[onclick="LR.gemFil()"]')]);
  const fil = path.join(A.TMP, 'kemi-progression-' + process.pid + '.json');
  await dl.saveAs(fil);
  const ny = await A.aaben(b, 1366, 768);
  t.lig((await staar(ny.page)).h, 0, 'den nye browser er tom');
  await Promise.all([ny.page.waitForEvent('load'), ny.page.setInputFiles('#lrFilVaelg', fil)]);
  t.lig(await staar(ny.page), foer, 'progressionen hentet fra filen');
  require('fs').unlinkSync(fil);

  A.ingenFejl(t, fejl);
  A.ingenFejl(t, ny.fejl, 'den nye browser');
  await b.close();
  t.slut();
})();
