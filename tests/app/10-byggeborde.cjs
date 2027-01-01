/* Byggebordene og de periodiske systemer på en computer: opgave, valg og bord skal ses på én gang,
   grundstofferne skal stå i deres rigtige søjler, og alt skal kunne betjenes med tastaturet. */
const A = require('./app.cjs');

/* højden fra det øverste til det nederste af delene, og hvor de står */
const SPAEND = ids => {
  const r = ids.map(s => document.querySelector(s).getBoundingClientRect());
  return {hoej:Math.round(Math.max(...r.map(q => q.bottom)) - Math.min(...r.map(q => q.top))), v:r.map(q => Math.round(q.left)), h:r.map(q => Math.round(q.right)), top:r.map(q => Math.round(q.top))};
};
/* står hvert grundstof under sin egen hovedgruppe? */
const SOEJLER = sel => {
  const p = document.querySelector(sel), midt = e => { const r = e.getBoundingClientRect(); return r.left + r.width / 2; };
  const hg = {}; p.querySelectorAll('.hg').forEach(e => { if(e.textContent.trim()) hg[+e.textContent.replace('HG', '')] = midt(e); });
  const fejl = [];
  p.querySelectorAll('.mbcell').forEach(c => {
    const z = +c.querySelector('.mc-z').textContent, g = z === 2 ? 8 : mainGroup(z);
    if(Math.abs(midt(c) - hg[g]) > 1.5) fejl.push(z + ' ikke under HG ' + g);
  });
  return {n:p.querySelectorAll('.mbcell').length, hg:Object.keys(hg).length, fejl};
};

(async () => {
  const t = A.test('10 byggeborde');
  const b = await A.browser(), fejl = [];
  const aabn = async (w, h, url) => { const x = await A.aaben(b, w, h, url ? {url} : {}); fejl.push(x.fejl); return x; };

  /* ---------- 1. opgave, valg og bord i ét skærmbillede ---------- */
  await Promise.all([[1280, 640], [1366, 700], [1536, 760], [1920, 950]].map(async ([w, h]) => {
    const {page, ctx} = await aabn(w, h), hvor = w + '×' + h + ': ';

    await A.vis(page, ['mol', 'byg']);
    await page.click('#mbTasks button');                              // Vand
    await page.click('#mbPalette .mbcell:has-text("Oxygen")');
    await page.click('.mb-toolbar .primary');                         // Fyld op med H
    let m = await page.evaluate(SPAEND, ['#mbPalette', '#mbTaskBox', '#mbStage', '#mbMsg']);
    t.sand(m.hoej <= h, hvor + 'molekyler: palet, opgave og bord fylder ' + m.hoej + ' px');
    t.sand(m.h[0] < m.v[2], hvor + 'molekyler: bordet står ved siden af paletten');
    t.sand(m.top[1] > m.top[3] && m.v[1] >= m.v[2], hvor + 'molekyler: svaret på opgaven står lige under bordet');
    t.sand(/løst ✓/.test(await page.textContent('#mbTaskBox')), hvor + 'molekyler: vand er løst');
    t.lig(await page.evaluate(() => document.getElementById('mbCount').textContent), 'H2O · 18,0 u · 3 af 50 atomer', hvor + 'formlen står ved bordet');
    t.lig(await page.evaluate(SOEJLER, '#mbPalette'), {n:20, hg:8, fejl:[]}, hvor + 'molekyler: søjlerne');
    t.lig(await page.evaluate(() => [...document.querySelectorAll('#mbPalette .mc-bot')].filter(e => e.scrollWidth > e.clientWidth + 1).length), 0, hvor + 'molekyler: valens og elektronegativitet kan være i felterne');
    /* nogle computere tegner små bogstaver bredere: der skal være luft nok til det */
    const fyld = await page.evaluate(() => Math.max(...[...document.querySelectorAll('#mbPalette .mc-bot')].map(e => [...e.children].reduce((s, c) => s + c.getBoundingClientRect().width, 0)/e.clientWidth)));
    t.sand(fyld <= .92, hvor + 'molekyler: der er luft i felterne (' + Math.round(fyld*100) + ' %)');

    await A.vis(page, ['salt', 'byg']);
    await page.evaluate(() => { ['Ca', 'Cl'].forEach(s => ionLoest.add(s)); saltPalette(); saltIonListe(); saltVaelgOpg(2); });
    await page.click('#saltKat button:has-text("calcium")');
    for(let i = 0; i < 2; i++) await page.click('#saltAni button:has-text("chlorid")');
    t.sand(/løst ✓/.test(await page.textContent('#saltTaskBox')), hvor + 'salte: calciumchlorid er løst');
    m = await page.evaluate(SPAEND, ['#saltTaskBox', '#saltBord']);
    t.sand(m.hoej <= h, hvor + 'salte: opgave, ioner og bord fylder ' + m.hoej + ' px');
    m = await page.evaluate(SPAEND, ['#ionPalette', '#saltBord', '#saltAni', '#saltMsg']);
    t.sand(m.h[0] < m.v[1], hvor + 'salte: bordet står ved siden af paletten');
    t.sand(m.h[2] < m.v[1] && m.top[3] < m.top[1] && m.v[3] >= m.h[2], hvor + 'salte: ionerne står ved siden af bordet, og beskeden lige over det');
    t.lig(await page.evaluate(SOEJLER, '#ionPalette'), {n:20, hg:8, fejl:[]}, hvor + 'salte: søjlerne');

    await A.vis(page, ['build', 'byg']);
    await page.click('#atTasks button');
    m = await page.evaluate(SPAEND, ['#stage', '#atTaskBox', '#ufp-build-byg .bins', '#symEl']);
    t.sand(m.hoej <= h, hvor + 'atomer: model, knapper og opgave fylder ' + m.hoej + ' px');
    t.sand(m.h[0] < m.v[3] && m.h[3] < m.v[1], hvor + 'atomer: model, infoboks og opgave ved siden af hinanden');
    /* rul ned til det periodiske system, og klik: modellen skal stadig kunne ses */
    await page.locator('#pt .cell[data-z="11"]').scrollIntoViewIfNeeded();
    await page.evaluate(() => scrollTo(0, document.getElementById('pt').getBoundingClientRect().top + scrollY - 60));
    await page.click('#pt .cell[data-z="11"]');
    m = await page.evaluate(() => { const r = document.getElementById('stage').getBoundingClientRect(); return [r.top > -40, r.bottom < innerHeight, document.getElementById('symEl').textContent]; });
    t.lig(m, [true, true, 'Na'], hvor + 'atomer: modellen ses, mens man klikker i det periodiske system');
    t.lig(await page.evaluate(() => [...document.querySelectorAll('#ufp-build-byg .card,#ufp-build-byg .bin')].filter(e => e.scrollWidth > e.clientWidth + 1).length), 0, hvor + 'atomer: intet stikker ud af kasserne');
    /* actiniderne lige under lanthaniderne */
    t.lig(await page.evaluate(() => { const x = z => document.querySelector('#pt .cell[data-z="' + z + '"]').offsetLeft; const ud = []; for(let z = 58; z <= 71; z++) if(x(z) !== x(z + 32)) ud.push(z); return ud; }), [], hvor + 'atomer: f-blokken');

    /* ---------- 2. det store periodiske system svarer, hvor man klikker ---------- */
    await A.vis(page, ['ptable', null]);
    const galt = await page.evaluate(() => {
      const ud = [], k = document.getElementById('ptKort'), felt = k.getBoundingClientRect();
      const celler = [...document.querySelectorAll('#ptbig .pcell[data-z]')].map(c => [c.dataset.z, c.getBoundingClientRect()]);
      celler.forEach(([z, r]) => { if(r.left < felt.right && r.right > felt.left && r.top < felt.bottom && r.bottom > felt.top) ud.push('dækker ' + z); });
      const TEGN = {'⁺':1, '⁻':-1};
      for(let z = 1; z <= 118; z++){
        document.querySelector('#ptbig .pcell[data-z="' + z + '"]').click();
        const s = k.textContent, q = expectedIon(z);
        if(!s.includes(byZ(z)[2]) || !s.includes('Atomnummer ' + z + ' ')) ud.push('forkert svar ' + z);
        if(k.scrollHeight > k.clientHeight + 1) ud.push('for højt ' + z);
        const m = s.match(/(afgiver|optager) (\d) e⁻ og bliver til [A-Z][a-z]?([²³⁴]?)([⁺⁻])/);
        if(m && ((m[1] === 'afgiver' ? 1 : -1) !== TEGN[m[4]] || +m[2] !== Math.abs(q) || TEGN[m[4]] !== Math.sign(q))) ud.push('forkert ion ' + z);
      }
      if(felt.top < 0 || felt.bottom > innerHeight) ud.push('uden for skærmen');
      return ud;
    });
    t.lig(galt, [], hvor + 'periodisk system: det korte svar');
    await ctx.close();
  }));

  /* ---------- 3. på tablet og telefon står opgaverne stadig i paletten, og intet går tabt undervejs ---------- */
  {
    const {page, ctx} = await aabn(1366, 768);
    await A.vis(page, ['mol', 'byg']);
    await page.click('#mbTasks button:nth-child(4)');
    await page.click('#mbPalette .mbcell:has-text("Carbon")');
    const foer = await page.textContent('#mbTaskBox');
    for(const [w, iPalet] of [[1100, true], [390, true], [1366, false]]){
      await page.setViewportSize({width:w, height:768}); await page.waitForTimeout(80);
      const x = await page.evaluate(() => ({iPalet:!!document.querySelector('#mbPalette #mbTasks'), antal:document.querySelectorAll('#mbTasks').length, knapper:document.querySelectorAll('#mbTasks button').length,
        valgt:document.querySelector('#mbTasks .on').textContent, tekst:document.getElementById('mbTaskBox').textContent, atomer:mb.atoms.length, kort:getComputedStyle(document.getElementById('mbOpgPlads')).display}));
      t.lig(x, {iPalet, antal:1, knapper:13, valgt:'Methan', tekst:foer, atomer:1, kort:iPalet ? 'none' : 'block'}, w + ' px: opgaverne følger med');
      t.lig(await page.evaluate(SOEJLER, '#mbPalette'), {n:20, hg:8, fejl:[]}, w + ' px: molekyler, søjlerne');
      await A.vis(page, ['salt', 'byg']);
      t.lig(await page.evaluate(SOEJLER, '#ionPalette'), {n:20, hg:8, fejl:[]}, w + ' px: salte, søjlerne');
      t.lig(await page.evaluate(() => [!!document.querySelector('#ionPalette #saltTasks'), document.querySelectorAll('#saltTasks button').length]), [iPalet, 15], w + ' px: salte, opgaverne');
      await A.vis(page, ['mol', 'byg']);
    }
    /* en ion, der bliver afgjort, tegner paletten om — opgaven skal blive stående */
    await A.vis(page, ['salt', 'byg']);
    await page.click('#saltTasks button:nth-child(3)');
    await page.click('#ionPalette .mbcell:has-text("Calcium")');
    await page.click('#ionSpg .ic-valg:has-text("Ca²⁺")');
    t.lig(await page.evaluate(() => [document.querySelector('#saltTasks .on').textContent, /mangler at afgøre Cl i paletten/.test(document.getElementById('saltTaskBox').textContent.replace(/\s+/g, ' '))]), ['Calciumchlorid (brine)', true], 'salte: opgaven husker, hvad der mangler');
    await ctx.close();
  }

  /* ---------- 4. tastatur ---------- */
  {
    const {page, ctx} = await aabn(1366, 768);
    const paa = () => page.evaluate(() => document.activeElement.dataset ? document.activeElement.dataset.tast || document.activeElement.tagName : '');
    const tast = async l => { for(const k of l) await page.keyboard.press(k); };
    await A.vis(page, ['ptable', null]);
    await page.focus('#ptbig .pcell[data-z="1"]');
    for(const [taster, z] of [[['ArrowDown', 'ArrowDown'], 11], [['ArrowRight', 'ArrowRight'], 13], [['ArrowUp', 'ArrowRight'], 6], [['ArrowUp'], 6], [['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowUp'], 2], [['ArrowLeft'], 1]]){
      await tast(taster); t.lig(await paa(), 'ptbig' + z, 'periodisk system: ' + taster.join(' '));
    }
    await tast(['ArrowDown', 'Enter']);
    t.sand(/Lithium/.test(await page.textContent('#ptKort')), 'periodisk system: Enter vælger lithium');
    t.lig(await page.evaluate(() => document.querySelectorAll('#ptbig [tabindex="0"]').length), 1, 'periodisk system: ét stop for tabulatoren');

    await A.vis(page, ['build', 'byg']);
    await page.focus('#pt .cell[data-z="1"]'); await tast(['ArrowDown', 'ArrowRight', 'Space']);
    t.lig(await page.textContent('#symEl'), 'Be', 'byg et atom: mellemrum vælger beryllium');
    t.lig(await paa(), 'pt4', 'byg et atom: fokus bliver på feltet');

    await A.vis(page, ['korr', 'raek']);
    await page.focus('[data-tast="korr-Zn"]'); await page.keyboard.press('Enter');
    t.lig([await page.evaluate(() => korrB), await paa()], ['Zn', 'korr-Zn'], 'spændingsrækken: Enter vælger zink, og fokus bliver');
    await ctx.close();
  }

  /* ---------- 5. rigtige tegn, rigtige kurver og en mørk side ---------- */
  {
    const {page, ctx} = await aabn(1366, 768);
    const E_MINUS = () => { const ud = [], w = document.createTreeWalker(document.body, 4); let n; while((n = w.nextNode())) if(/e⁻|\bpH\b/.test(n.data) && n.parentElement.getClientRects().length && getComputedStyle(n.parentElement).textTransform === 'uppercase') ud.push(n.data.trim()); return ud; };
    for(const f of await A.faner(page)){ await A.vis(page, f); t.lig(await page.evaluate(E_MINUS), [], A.navn(f) + ': e⁻ og pH bliver ikke til E⁻ og PH'); }
    await A.vis(page, ['ptable', null]);
    for(const z of [3, 17, 50]){ await page.evaluate(z => ptShow(z), z); t.lig(await page.evaluate(E_MINUS), [], 'grundstof ' + z + ': e⁻ i mærkatet'); }

    /* solen og jorden topper, hvor Wiens lov for λ·B(λ) siger: 3670 µm·K / T */
    await A.vis(page, ['gw', 'spek']); await page.waitForTimeout(150);
    const top = await page.evaluate(() => [...document.querySelectorAll('#spektrum path')].slice(0, 2).map(p => {
      const L = p.getTotalLength(), aks = [...document.querySelectorAll('#spektrum text')], x = v => +aks.find(e => e.textContent === v).getAttribute('x');
      let bedst = null; for(let s = 0; s < L; s += 1){ const q = p.getPointAtLength(s); if(!bedst || q.y < bedst.y) bedst = q; }
      return Math.pow(10, (bedst.x - x('1')) / (x('10') - x('1')));
    }));
    t.sand(Math.abs(top[0] / 0.636 - 1) < .03, 'solens kurve topper ved 0,64 µm (fik ' + top[0].toFixed(2) + ')');
    t.sand(Math.abs(top[1] / 12.74 - 1) < .03, 'jordens kurve topper ved 12,7 µm (fik ' + top[1].toFixed(1) + ')');

    t.lig(await page.evaluate(() => [getComputedStyle(document.documentElement).colorScheme, getComputedStyle(document.body).backgroundImage]), ['dark', 'none'], 'mørk side uden gentaget baggrund');
    t.lig(await page.evaluate(() => [...document.querySelectorAll('input[type=range]')].filter(e => ['auto', 'rgb(42, 85, 128)'].includes(getComputedStyle(e).accentColor)).length), 0, 'alle skydere har en synlig farve');
    await ctx.close();
  }

  A.ingenFejl(t, fejl.flat());
  await b.close();
  t.slut();
})();
