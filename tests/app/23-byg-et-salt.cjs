/* Test 23: Byg et salt.
   Opgaverne røber ikke formlen, krydsreglen løser dem ikke for eleven, gitteret har formlens forhold og viser begge ioner,
   og på en computer er opgaven, ionerne, bordet, dommen og krystallen på skærmen sammen. */
const A = require('./app.cjs');
/* facit skrevet uafhængigt af appen: [opgave, metalion, antal, negativ ion, antal, formel, formelmasse i u] */
const FACIT = [['Køkkensalt', 'natrium', 1, 'chlorid', 1, 'NaCl', 58.4], ['Brændt kalk', 'calcium', 1, 'oxid', 1, 'CaO', 56.1], ['Calciumchlorid (brine)', 'calcium', 1, 'chlorid', 2, 'CaCl2', 111.0],
  ['Magnesiumoxid', 'magnesium', 1, 'oxid', 1, 'MgO', 40.3], ['Aluminiumoxid', 'aluminium', 2, 'oxid', 3, 'Al2O3', 102.0], ['Magnesiumnitrid', 'magnesium', 3, 'nitrid', 2, 'Mg3N2', 100.9],
  ['Jern(III)oxid', 'jern(III)', 2, 'oxid', 3, 'Fe2O3', 159.7], ['Natron (Forsøg II)', 'natrium', 1, 'hydrogencarbonat', 1, 'NaHCO3', 84.0], ['Læsket kalk', 'calcium', 1, 'hydroxid', 2, 'Ca(OH)2', 74.1],
  ['Afløbsrens', 'natrium', 1, 'hydroxid', 1, 'NaOH', 40.0], ['Kalk', 'calcium', 1, 'carbonat', 1, 'CaCO3', 100.1], ['Kaliumnitrat', 'kalium', 1, 'nitrat', 1, 'KNO3', 101.1],
  ['Aluminiumsulfat', 'aluminium', 2, 'sulfat', 3, 'Al2(SO4)3', 342.2], ['Ammoniumsulfat', 'ammonium', 2, 'sulfat', 1, '(NH4)2SO4', 132.1], ['Zinkcarbonat', 'zink', 1, 'carbonat', 1, 'ZnCO3', 125.4]];
const SKAERME = [[1366, 680], [1536, 730], [1920, 950], [1280, 640]];

(async () => {
  const t = A.test('23 byg et salt'), b = await A.browser();
  const aabn = async (w, h, ctx) => { const o = await A.aaben(b, w, h, ctx ? {ctx} : {}); await A.vis(o.page, ['salt', 'byg']); return o; };
  const alleIoner = page => page.evaluate(() => { Object.keys(ION_SVAR).forEach(s => ionLoest.add(s)); saltPalette(); saltIonListe(); saltRender(); });
  /* ionen vælges på sit fulde navn, som eleven læser det */
  const laeg = (page, liste, navn, n) => page.evaluate(([liste, navn, n]) => { for(let i = 0; i < n; i++) [...document.querySelectorAll('#' + liste + ' button')].find(b => b.querySelector('.ion-n').textContent === navn).click(); }, [liste, navn, n]);
  const stand = page => page.evaluate(() => { const T = id => document.getElementById(id).textContent.replace(/\s+/g, ' ').trim();
    return {boks:T('saltTaskBox'), msg:T('saltMsg'), dom:T('saltVerdict'), strimmel:T('saltStrimmel'), kort:T('ufp-salt-byg'), ioner:bord.ioner.length, loest:saltLoest.size, fakta:!document.getElementById('saltFakta').hidden, krystal:!!document.querySelector('#gmHost canvas'), tal:document.getElementById('gmTal') ? T('gmTal') : ''}; });

  /* ---------- de femten opgaver ---------- */
  const opgaver = async () => {
    const {page, ctx, fejl} = await aabn(1366, 680); await alleIoner(page);
    t.lig(await page.evaluate(() => [...document.querySelectorAll('#saltTasks button')].map(b => b.textContent)), FACIT.map(f => f[0]), 'de femten opgaver');
    for(const [i, [navn, k, nk, a, na, formel, masse]] of FACIT.entries()){
      await page.evaluate(i => saltVaelgOpg(i), i);
      let s = await stand(page); t.sand(!s.kort.includes(formel) && s.boks.includes(navn), navn + ': formlen står ingen steder, før saltet er bygget'); t.sand(!s.fakta && !s.krystal && s.loest === i, navn + ': bordet er tomt, og tallene er væk');
      /* navnet i opgaven siger, hvilke ioner det er — enten selv eller som kemisk navn */
      t.sand(s.boks.toLowerCase().includes((k + a).toLowerCase()), navn + ': det kemiske navn er med (' + s.boks + ')');
      await laeg(page, 'saltKat', k, nk); await laeg(page, 'saltAni', a, na - 1); s = await stand(page);
      t.sand(s.loest === i && !s.fakta && !s.kort.includes(formel) && !/Læg en/.test(s.dom), navn + ': ikke løst med én ion for lidt, og hjælpen siger ikke, hvilken der mangler');
      await laeg(page, 'saltAni', a, 1); s = await stand(page);
      t.sand(s.loest === i + 1 && s.boks === navn + ' — løst ✓ ' + formel + ' er rigtigt.' && s.fakta && s.krystal && s.strimmel.endsWith('→' + formel), navn + ': løst (' + s.boks + ')');
      const m = s.tal.match(/: (\d+) .* og (\d+) /); t.sand(m && m[1] * na === m[2] * nk && +m[1] > 5, navn + ': gitteret har forholdet ' + nk + ':' + na + ' (' + s.tal + ')');
      const u = await page.evaluate(() => +document.querySelector('#saltUd .stat .v').textContent.replace(',', '.').replace(/[^\d.]/g, '')); t.sand(Math.abs(u - masse) < 0.16, navn + ': formelmassen (' + u + ')');
    }
    /* for mange og forkerte ioner */
    await page.evaluate(() => { saltLoest.clear(); saltOpg = null; saltVaelgOpg(3); }); await laeg(page, 'saltKat', 'magnesium', 2); await laeg(page, 'saltAni', 'oxid', 2); let s = await stand(page);
    t.sand(s.loest === 0 && !s.fakta && /mindste forhold\?/.test(s.boks) && /2:2 kan forkortes/.test(s.dom) && !/1:1/.test(s.dom), '2 Mg²⁺ og 2 O²⁻: ikke formel-enheden, og svaret bliver ikke sagt');
    await page.evaluate(() => bordRyd()); await laeg(page, 'saltKat', 'calcium', 1); await laeg(page, 'saltAni', 'oxid', 1); s = await stand(page); t.sand(s.loest === 0 && /Lige nu har du CaO/.test(s.boks), 'et andet salt end opgavens');

    /* krydsreglen */
    await page.evaluate(() => { bordRyd(); saltOpg = null; saltVaelgOpg(5); }); await laeg(page, 'saltKat', 'magnesium', 1); await laeg(page, 'saltAni', 'nitrid', 1);
    await page.evaluate(() => saltKryds()); s = await stand(page); t.sand(s.ioner === 2 && s.loest === 0 && /Mg²⁺ har 2, og N³⁻ har 3\. Byt tallene om/.test(s.msg), 'krydsreglen i en opgave: første tryk forklarer (' + s.msg + ')');
    await page.evaluate(() => saltKryds()); s = await stand(page); t.sand(s.ioner === 5 && s.loest === 0 && /Ryd bordet, og byg det selv/.test(s.boks), 'andet tryk lægger ionerne, men opgaven tæller ikke');
    await page.evaluate(() => { const o = bord.ioner.find(o => o.ion.q < 0); bordFjernId(o.id); }); await laeg(page, 'saltAni', 'nitrid', 1); t.lig((await stand(page)).loest, 0, 'heller ikke, når en enkelt ion bliver taget væk og lagt på igen');
    await page.evaluate(() => bordRyd()); await laeg(page, 'saltKat', 'magnesium', 3); await laeg(page, 'saltAni', 'nitrid', 2); t.lig((await stand(page)).loest, 1, 'bygget selv bagefter: så tæller den');
    await page.evaluate(() => { saltVaelgOpg(5); bordRyd(); }); await laeg(page, 'saltKat', 'aluminium', 1); await laeg(page, 'saltAni', 'oxid', 1); await page.evaluate(() => saltKryds()); s = await stand(page); t.sand(s.ioner === 5 && s.strimmel.endsWith('Al2O3') && s.loest === 1, 'uden en opgave lægger krydsreglen ionerne med det samme');

    /* begge slags ioner kan ses i gitteret, når det drejer rundt */
    const farver = await page.evaluate(async () => { const ud = {}; saltOpg = null;
      for(const [k, a, nk, na] of [['Ca', 'Cl', 1, 2], ['Al', 'SO4', 2, 3], ['Mg', 'N', 3, 2], ['Na', 'Cl', 1, 1]]){ bord = {ioner:[], next:1}; for(let i = 0; i < nk; i++) bord.ioner.push({id:bord.next++, ion:findIon(1, k)}); for(let i = 0; i < na; i++) bord.ioner.push({id:bord.next++, ion:findIon(-1, a)}); saltRender();
        const cv = document.querySelector('#gmHost canvas'); let mindst = 1; document.getElementById('gmHost').scrollIntoView({block:'center', behavior:'instant'});
        for(let n = 0; n < 4; n++){ await new Promise(f => setTimeout(f, 220)); const v = viewers.find(v => v.cv === cv); v.ry += 1.57; await new Promise(f => setTimeout(f, 90)); const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let r = 0, bl = 0; for(let i = 0; i < d.length; i += 16){ if(d[i] > 130 && d[i] > d[i + 2] * 1.6) r++; else if(d[i + 2] > 150 && d[i + 2] > d[i] * 1.5) bl++; } mindst = Math.min(mindst, r / (r + bl), bl / (r + bl)); }
        ud[k + a] = +mindst.toFixed(3); } return ud; });
    for(const [id, v] of Object.entries(farver)) t.sand(v > 0.008, id + ': både røde og blå ioner ses i gitteret fra alle fire sider (' + v + ')');
    A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- alt på skærmen, med musen som en elev ---------- */
  const skaerm = async ([w, h]) => {
    const {page, ctx, fejl} = await aabn(w, h), hvor = w + '×' + h + ': ';
    const R = () => page.evaluate(() => Object.fromEntries(['saltTasks', 'saltTaskBox', 'saltKat', 'saltAni', 'saltBord', 'saltVerdict', 'saltKnapper', 'gmHost', 'ionPalette', 'ionSpg', 'saltFakta'].map(i => { const e = document.getElementById(i), r = e && e.getBoundingClientRect(); return [i, r ? {t:Math.round(r.top), b:Math.round(r.bottom), l:Math.round(r.left), r:Math.round(r.right)} : null]; })));
    const ro = () => page.waitForFunction(() => new Promise(o => { let y = scrollY, n = 0; const f = () => { n = scrollY === y ? n + 1 : 0; y = scrollY; n > 12 ? o(true) : requestAnimationFrame(f); }; f(); }), null, {timeout:9000});
    /* trin 1: spørgsmålet, et forkert svar og det rigtige */
    await page.click('#ionPalette .mbcell:has-text("Calcium")'); await ro(); let r = await R(); t.sand(r.ionSpg.b <= h && r.ionPalette.b > 60, hvor + 'spørgsmålet i trin 1 er på skærmen (' + r.ionSpg.b + ')');
    await page.click('#ionSpg .ic-valg:has-text("Ca⁺")'); await ro(); r = await R(); t.sand(r.ionSpg.b <= h, hvor + 'hjælpen efter et forkert svar er på skærmen (' + r.ionSpg.b + ')');
    await page.evaluate(() => [...document.querySelectorAll('#ionFeedback button')].find(b => b.textContent === 'Prøv igen').click()); await ro(); t.sand(await page.evaluate(() => document.querySelectorAll('#ionSpg .ic-valg:not(:disabled)').length === 7 && document.querySelector('#ionSpg .ic-valg').getClientRects().length === 1), hvor + '»Prøv igen« viser mulighederne igen');
    await page.click('#ionSpg .ic-valg:has-text("Ca²⁺")'); await ro(); r = await R(); t.sand(r.ionSpg.b <= h && r.ionSpg.t >= 0, hvor + 'forklaringen og »Videre« er på skærmen (' + r.ionSpg.t + '–' + r.ionSpg.b + ')'); await page.evaluate(() => ionLuk());
    /* en opgave, der mangler en ion: et klik fører til spørgsmålet */
    await page.evaluate(() => scrollTo({top:0, behavior:'instant'})); await A.mus(page, '#saltTasks button:nth-child(3)'); await ro(); r = await R(); t.sand(r.saltTasks.t >= 0 && r.saltKnapper.b <= h, hvor + 'en valgt opgave: opgaven, bordet og knapperne er på skærmen (' + r.saltTasks.t + '–' + r.saltKnapper.b + ')');
    await A.mus(page, '#saltTaskBox .salt-afgoer'); t.sand(/Hvilken ion danner Klor/.test(await page.evaluate(() => document.getElementById('ionSpg').innerText)), hvor + 'klik på Cl i opgaven åbner spørgsmålet om klor'); await page.evaluate(() => ionLuk());
    /* byg det største salt */
    await alleIoner(page); await page.evaluate(() => { scrollTo({top:0, behavior:'instant'}); }); await A.mus(page, '#saltTasks button:nth-child(13)'); await ro(); const foer = await R(), y0 = await page.evaluate(() => scrollY);
    await laeg(page, 'saltKat', 'aluminium', 2); await laeg(page, 'saltAni', 'sulfat', 3); await page.waitForTimeout(150); r = await R(); const y1 = await page.evaluate(() => scrollY);
    t.lig([r.saltBord.t + y1, r.saltBord.b + y1, r.saltKat.t + y1], [foer.saltBord.t + y0, foer.saltBord.b + y0, foer.saltKat.t + y0], hvor + 'bordet og ionerne bliver stående, når saltet er færdigt');
    /* fluebenet må ikke gøre knapperne bredere: så kan de skifte linje og skubbe bordet */
    const bredder = await page.evaluate(() => { const m = () => [...document.querySelectorAll('#saltTasks button')].map(b => Math.round(b.getBoundingClientRect().width)), gemt = [...saltLoest]; saltLoest.clear(); saltOpgaver(); const ud = [m()]; SALT_OPG.forEach((o, i) => saltLoest.add(i)); saltOpgaver(); ud.push(m()); saltLoest.clear(); gemt.forEach(i => saltLoest.add(i)); saltOpgaver(); return ud; });
    t.lig(bredder[1], bredder[0], hvor + 'opgaveknapperne er lige brede før og efter, de er løst');
    t.sand(r.saltTasks.t >= 0 && r.saltAni.b <= h && r.saltVerdict.b <= h, hvor + 'opgave, ioner, bord og dom er på skærmen, når saltet er færdigt (' + r.saltTasks.t + '–' + r.saltVerdict.b + ')');
    t.sand(r.gmHost && h - r.gmHost.t >= (h > 650 ? 130 : 80) && r.gmHost.r < r.saltKat.l, hvor + 'krystallen dukker op ved siden af (' + (h - (r.gmHost || {t:0}).t) + ' px af den ses)');
    await A.mus(page, '#saltVerdict .salt-ned'); await ro(); r = await R(); t.sand(r.saltFakta.t >= -1 && r.saltFakta.b <= h + 1 || r.saltFakta.t <= 1, hvor + '»Mere om saltet« viser formel, masse og forklaring (' + r.saltFakta.t + '–' + r.saltFakta.b + ')');
    /* den sammensatte ion drejer videre: samme salt tegner ikke kortet om */
    t.sand(await page.evaluate(() => { const c = document.querySelector('#gmSam canvas'); saltRender(); return !!c && c === document.querySelector('#gmSam canvas') && viewers.some(v => v.cv === c); }), hvor + 'sulfat-ionen bliver stående, når siden tegnes om');
    t.lig(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, hvor + 'ingen vandret rulning');
    A.ingenFejl(t, fejl); await ctx.close();
  };

  await Promise.all([opgaver(), skaerm(SKAERME[0]), skaerm(SKAERME[1])]); await Promise.all([skaerm(SKAERME[2]), skaerm(SKAERME[3])]);

  /* telefon */
  { const {page, ctx, fejl} = await aabn(390, 844, {isMobile:true, hasTouch:true}); await alleIoner(page); await page.evaluate(() => saltVaelgOpg(12)); await laeg(page, 'saltKat', 'aluminium', 2); await laeg(page, 'saltAni', 'sulfat', 3);
    t.lig(await page.evaluate(() => [document.documentElement.scrollWidth - innerWidth, saltLoest.size]), [0, 1], '390 px: ingen vandret rulning, og opgaven kan løses'); A.ingenFejl(t, fejl); await ctx.close(); }
  await b.close(); t.slut();
})();
