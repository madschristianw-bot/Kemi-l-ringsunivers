/* Betjening på computer: hver skyder trækkes med musen fra ende til ende uden at slippe, alle valg i
   listerne prøves, talfelterne får skæve tal, og alle knapper trykkes. Intet må give fejl. */
const A = require('./app.cjs');

const SKAEVE = ['', '0', '-5', '1000000000', '2,5', '0.0001', 'abc'];

(async () => {
  const t = A.test('03 betjening');
  const b = await A.browser();
  const antal = {skydere:0, valg:0, felter:0, knapper:0};

  /* trækker en skyder til begge ender og ser, om den følger med */
  async function traek(page, el, hvor){
    const d = await el.evaluate(e => { e.scrollIntoView({block:'center'}); e.__maerke = 1;
      const trin = e.step === 'any' ? 0 : +e.step || 1; return {id:e.id || e.getAttribute('oninput') || 'skyder', min:+e.min, max:+e.max || 100, trin}; });
    for(const [ende, maal] of [['højre', d.max], ['venstre', d.min]]){
      /* skyderen må gerne hente sin scene frem på skærmen; siden skal bare stå stille igen, før der trækkes på ny */
      await page.evaluate(() => new Promise(ok => { let y = scrollY, ens = 0; const f = () => { ens = scrollY === y ? ens + 1 : 0; y = scrollY; ens > 3 ? ok() : requestAnimationFrame(f); }; requestAnimationFrame(f); }));
      const k = await el.boundingBox();
      if(!k){ t.sand(false, `${hvor}: skyderen ${d.id} forsvandt`); return; }
      const v = +await el.evaluate(e => e.value), y = k.y + k.height / 2;
      const x0 = k.x + 8 + (k.width - 16) * (v - d.min) / (d.max - d.min || 1);
      const x1 = ende === 'højre' ? k.x + k.width + 30 : k.x - 30;
      await page.mouse.move(x0, y); await page.mouse.down();
      for(let i = 1; i <= 8; i++) await page.mouse.move(x0 + (x1 - x0) * i / 8, y);
      await page.mouse.up();
      const r = await el.evaluate(e => ({v:+e.value, samme:e.isConnected && e.__maerke === 1}));
      t.sand(r.samme, `${hvor}: skyderen ${d.id} bygges om, mens man trækker, så den slipper musen`);
      if(!r.samme) return;
      t.sand(Math.abs(r.v - maal) <= d.trin, `${hvor}: skyderen ${d.id} trukket mod ${ende} endte på ${r.v}, ikke ${maal}`);
    }
    antal.skydere++;
  }
  const synlige = async (rod, sel) => { const ud = []; for(const e of await rod.$$(sel)) if(await e.isVisible() && await e.isEnabled()) ud.push(e); return ud; };

  /* vælger punkt nr. i i en liste. Siger nej, hvis listen er væk, eller punktet er spærret. */
  const vaelg = (e, i) => e.evaluate((e, i) => {
    if(!e.isConnected || !e.options[i] || e.options[i].disabled) return false;
    e.selectedIndex = i; e.dispatchEvent(new Event('input', {bubbles:true})); e.dispatchEvent(new Event('change', {bubbles:true})); return true; }, i);
  const skriv = (e, v) => e.evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event('input', {bubbles:true})); e.dispatchEvent(new Event('change', {bubbles:true})); }, v);

  /* fanerne deles på tre sider, der kører samtidig */
  const foerste = await A.aaben(b, 1366, 768);
  const alle = (await A.faner(foerste.page)).filter(x => x[0] !== 'phlogp');
  await foerste.ctx.close();
  await Promise.all([0, 1, 2].map(async nr => {
    const {page, fejl, net} = await A.aaben(b, 1366, 768);
    for(const x of alle.filter((_, i) => i % 3 === nr)){
      const hvor = A.navn(x), sel = x[1] ? `#ufp-${x[0]}-${x[1]}` : `#view-${x[0]}`;
      const tekstOk = async hvad => {
        const s = await page.$eval(sel, e => e.innerText), d = A.DAARLIG.exec(s);
        t.sand(!d, `${hvor}, ${hvad}: »${d && s.slice(Math.max(0, d.index - 40), d.index + 30).replace(/\s+/g, ' ')}«`);
      };
      await A.vis(page, x);
      await page.waitForTimeout(60);

      for(const e of await synlige(page, sel + ' input[type=range]')) await traek(page, e, hvor);
      await tekstOk('efter skyderne');

      for(const e of await synlige(page, sel + ' select')){
        const n = await e.evaluate(e => e.options.length);
        for(let i = 0; i < n; i++){
          if(!await vaelg(e, i)) continue;
          await tekstOk('valg nr. ' + (i + 1) + ' i listen');
          antal.valg++;
        }
      }
      for(const e of await synlige(page, sel + ' input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=file])')){
        const id = await e.evaluate(e => e.id || e.placeholder || 'felt');
        for(const v of SKAEVE){
          /* talfelter tager ikke imod bogstaver — det skriver browseren selv af */
          await skriv(e, v);
          await tekstOk(`»${v}« i ${id}`);
        }
        antal.felter++;
      }

      /* alle knapper, som de står, når afsnittet er åbnet forfra */
      const r = await page.evaluate(([f, k, sel, daarlig]) => {
        const aabn = () => { showTab(f); if(k) visUnderfane(f, k); };
        const D = new RegExp(daarlig), fejl = [];
        aabn();
        const rod = document.querySelector(sel);
        const knapper = [...rod.querySelectorAll('button,[onclick]')].filter(e => e.offsetParent && !e.disabled);
        let n = 0;
        knapper.forEach(e => {
          if(!e.isConnected) return;
          e.click(); n++;
          const m = D.exec(rod.textContent);
          if(m && fejl.length < 5) fejl.push(`knappen »${e.textContent.trim().slice(0, 40)}«: »${rod.textContent.slice(Math.max(0, m.index - 40), m.index + 30).replace(/\s+/g, ' ')}«`);
          if(!rod.offsetParent) aabn();
        });
        return {n, fejl};
      }, [x[0], x[1], sel, A.DAARLIG.source]);
      antal.knapper += r.n;
      t.lig(r.fejl, [], hvor + ', knapper');
      await page.waitForTimeout(60);
      if(fejl.length){ t.sand(false, `${hvor}: ${fejl.splice(0).slice(0, 3).join(' | ')}`); }
    }
    t.lig(net, [], 'netkald');
    A.ingenFejl(t, fejl);
    await page.context().close();
  }));

  /* molekylevælgeren under Stråling & drivhus: træk drejer og stopper, et klik starter igen */
  {
    const {page, fejl} = await A.aaben(b, 1366, 768);
    await A.vis(page, ['gw', 'mol']);
    const m = () => page.evaluate(() => ({auto:__GW.MOL3D.auto, drej:__GW.MOL3D.drej, knap:document.getElementById('mol-drej').textContent}));
    for(const id of ['N2', 'O2', 'CO2', 'H2O', 'R134a', 'R12']){
      await page.click(`#view-gw [data-mol="${id}"]`);
      const cv = page.locator('#mol3d'); await cv.scrollIntoViewIfNeeded();
      const r = await cv.boundingBox(), x = r.x + r.width/2, y = r.y + r.height/2;
      if(!(await m()).auto) await page.mouse.click(x, y);
      const foer = await m();
      await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 60, y, {steps:4}); await page.mouse.up();
      const trukket = await m(); await page.waitForTimeout(80); const staar = await m();
      t.sand(foer.auto && !trukket.auto && trukket.drej - foer.drej > 0.5 && staar.drej === trukket.drej && staar.knap === 'Står stille', `gw/mol, ${id}: et træk skal dreje og stoppe molekylet — ${JSON.stringify([foer, trukket, staar])}`);
      await page.mouse.click(x, y);
      t.sand((await m()).auto, `gw/mol, ${id}: et klik skal starte det igen`);
      /* intet må nå ud til kanten: den yderste ramme på 3 punkter er kun baggrund */
      const kant = await page.evaluate(() => { const c = document.getElementById('mol3d'), g = c.getContext('2d'); let maks = 0;
        for(let i = 0; i < 24; i++){ __GW.MOL3D.drej = i*0.262; __GW.tegn(5 + i*0.11); const d = g.getImageData(0, 0, c.width, 3).data; for(let k = 0; k < d.length; k += 4) maks = Math.max(maks, d[k], d[k + 1]); } return maks; });
      t.sand(kant < 90, `gw/mol, ${id}: molekylet når op over billedets kant (${kant})`);
    }
    A.ingenFejl(t, fejl, 'gw/mol'); await page.context().close();
  }

  /* h log p */
  const {page, fejl} = await A.aaben(b, 1366, 768);
  const f = await A.hlogp(page);
  const ok = async hvad => t.sand(!A.DAARLIG.test(await f.evaluate(() => document.body.innerText)), 'h log p, ' + hvad + ': regnefejl i teksten');
  for(const e of await synlige(f, 'select')){
    const n = await e.evaluate(e => e.options.length);
    for(let i = 0; i < n; i++) if(await vaelg(e, i)){ antal.valg++; await ok('valg nr. ' + (i + 1)); }
  }
  /* CO₂-booster og 2-trins NH₃-anlæg med kompressor slået til, så alle felter er fremme */
  for(const km of ['R744', 'R717']){
    await f.evaluate(km => {
      const a = document.getElementById('refA'); a.value = km; a.dispatchEvent(new Event('input', {bubbles:true}));
      ['compToggle', 'twoStageToggle', 'boosterToggle'].forEach(i => { const e = document.getElementById(i); if(!e.checked) e.click(); });
    }, km);
    for(const e of await synlige(f, 'input[type=range]')) await traek(page, e, 'h log p, ' + km);
    for(const e of await synlige(f, 'input[type=number]')){
      const id = await e.evaluate(e => e.id), foer = await e.evaluate(e => e.value);
      for(const v of [...SKAEVE, foer]){ await skriv(e, v); await ok(`${km}, »${v}« i ${id}`); }
      antal.felter++;
    }
  }
  antal.knapper += await f.evaluate(() => { const l = [...document.querySelectorAll('button')].filter(e => e.offsetParent && !e.disabled); l.forEach(e => e.isConnected && e.click()); return l.length; });
  await page.waitForTimeout(100);
  await ok('efter knapperne');
  A.ingenFejl(t, fejl, 'h log p');

  console.log(`   (${antal.skydere} skydere, ${antal.valg} valg i lister, ${antal.felter} felter, ${antal.knapper} knapper)`);
  t.sand(antal.skydere >= 25 && antal.valg >= 60 && antal.felter >= 15 && antal.knapper >= 600, 'for lidt blev prøvet: ' + JSON.stringify(antal));
  await b.close();
  t.slut();
})();
