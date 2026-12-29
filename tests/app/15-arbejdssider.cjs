/* De store arbejdssider på en computer: det, eleven bruger, og svaret på det er på skærmen samtidig.
   Vinduerne er dem, en skolebærbar har, når browserens egne linjer er trukket fra. Alt prøves også med lidt
   bredere bogstaver, for skriften er ikke den samme på alle computere. */
const A = require('./app.cjs');

(async () => {
  const t = A.test('15 arbejdssider'), b = await A.browser(), fejl = [];

  const sider = async ([w, h], bred) => {
    const {page, ctx, fejl:f} = await A.aaben(b, w, h); fejl.push(f);
    if(bred) await page.addStyleTag({content:'body{letter-spacing:.35px}'});
    const hvor = w + '×' + h + (bred ? ' (bred skrift)' : '') + ', ';
    const r = q => page.evaluate(q => { const e = document.querySelector(q); if(!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return {t:Math.round(r.top), b:Math.round(r.bottom), l:Math.round(r.left), r:Math.round(r.right)}; }, q);

    /* topbjælken: navn, spor og progressionsfil på én linje */
    const top = [await r('header.top h1'), await r('.nv-spor'), await r('.lr-fil-knapper')];
    t.sand(top[2].b - top[2].t < 44 && top.every(x => x.b < 62), hvor + 'topbjælken er én linje (' + top.map(x => x.b) + ')');
    t.sand(top[0].r <= top[1].l && top[1].r <= top[2].l && top[2].r <= w, hvor + 'topbjælken: intet dækker noget andet');

    /* Byg et atom */
    await A.vis(page, ['build', 'byg']);
    await page.evaluate(() => { for(let i = 0; i < 6; i++) ['p', 'n', 'e'].forEach(x => step(x, 1)); });
    const bin = await r('#ufp-build-byg .bins'), st = await r('#stage'), sym = await r('#symEl');
    if(w >= 1280) t.sand(bin.b <= h && st.t > 0 && sym.b <= h, hvor + 'Byg et atom: model, svar og plus/minus er på skærmen (' + bin.b + ')');

    /* Byg molekyler */
    await A.vis(page, ['mol', 'byg']);
    await page.evaluate(() => { document.querySelectorAll('#mbTasks button')[3].click(); [...document.querySelectorAll('#mbPalette .mbcell')].find(b => /Carbon/.test(b.textContent)).click(); mbFillH(); });
    const vk = await r('#ufp-mol-byg .mb-toolbar .primary'), tal = await r('#mbCount');
    t.sand(vk.b <= h && tal.b <= h, hvor + 'Byg molekyler: knapperne og formlen er på skærmen (' + vk.b + ')');
    if(w >= 1500){
      const an = await r('#mbFormula'), dom = await r('#mbMass'), bord = await r('#mbStage');
      t.sand(an.l > bord.r && dom.b <= h && an.t < bord.b, hvor + 'Byg molekyler: analysen står ved siden af bordet');
    } else t.sand(await page.evaluate(() => /^CH4 · 16,0 u · 5 af/.test(document.getElementById('mbCount').innerText)), hvor + 'Byg molekyler: massen står ved formlen');
    /* et atom følger musen, også når bordet er bredere end tegningen */
    const flyt = await page.evaluate(() => { const r = document.querySelector('#mbStage [data-atom]').getBoundingClientRect(); return [r.left + r.width/2, r.top + r.height/2]; });
    await page.mouse.move(...flyt); await page.mouse.down(); await page.mouse.move(flyt[0] + 30, flyt[1] + 12, {steps:3}); await page.mouse.move(flyt[0] + 60, flyt[1] + 24, {steps:3});
    const efter = await page.evaluate(() => { const r = document.querySelector('#mbStage [data-atom]').getBoundingClientRect(); return [r.left + r.width/2, r.top + r.height/2]; });
    await page.mouse.up();
    t.sand(Math.abs(efter[0] - flyt[0] - 60) < 4 && Math.abs(efter[1] - flyt[1] - 24) < 4, hvor + 'Byg molekyler: atomet følger musen (' + efter.map((x, i) => Math.round(x - flyt[i])) + ')');

    /* Byg et salt */
    await A.vis(page, ['salt', 'byg']);
    const f0 = await r('#saltBord');
    await page.evaluate(() => { ['Ca', 'Cl'].forEach(s => ionLoest.add(s)); saltPalette(); saltIonListe(); saltVaelgOpg(2); const k = (id, x) => [...document.querySelectorAll('#' + id + ' button')].find(b => b.textContent.includes(x)).click(); k('saltKat', 'calcium'); k('saltAni', 'chlorid'); });
    const bord = await r('#saltBord'), kat = await r('#saltKat'), dom = await r('#saltVerdict');
    if(w >= 1280) t.lig([bord.t, bord.b], [f0.t, f0.b], hvor + 'Byg et salt: bordet flytter sig ikke, når der lægges ioner på');
    if(w >= 1280) t.sand(kat.r <= bord.l && dom.l === bord.l && dom.t < h, hvor + 'Byg et salt: bord og dom står ved siden af ionerne (' + dom.t + ')');
    /* det største salt i opgaverne: alle ioner og rammen om formel-enheden ligger inden for bordet */
    const stort = await page.evaluate(async () => {
      ionLoest.add('Al'); saltPalette(); saltIonListe(); bordRyd();
      const k = (id, x) => [...document.querySelectorAll('#' + id + ' button')].find(b => b.textContent.includes(x)).click();
      for(let i = 0; i < 2; i++) k('saltKat', 'aluminium'); for(let i = 0; i < 3; i++) k('saltAni', 'sulfat');
      await new Promise(f => setTimeout(f, 900));
      const bo = document.getElementById('saltBord').getBoundingClientRect(), el = [...document.querySelectorAll('#saltBord .si, #saltBord .salt-halo.on, #saltBord .salt-halo.on span')];
      return {n:el.length, inde:el.every(e => { const r = e.getBoundingClientRect(); return r.top >= bo.top && r.bottom <= bo.bottom && r.left >= bo.left && r.right <= bo.right; })};
    });
    t.lig(stort, {n:7, inde:true}, hvor + 'Byg et salt: Al₂(SO₄)₃ og rammen om formel-enheden er inden for bordet');
    await page.evaluate(() => document.getElementById('saltAni').scrollIntoView({block:'end', behavior:'instant'})); await page.waitForTimeout(50);
    const rul = [await r('#saltBord'), await r('#saltAni')];
    if(w >= 1280) t.sand(rul[0].t >= 0 && rul[0].b <= h && rul[1].b <= h + 1, hvor + 'Byg et salt: bordet er på skærmen sammen med de negative ioner');

    /* Afstem et reaktions-skema */
    await A.vis(page, ['rx', 'opg']); await page.evaluate(() => rxVaelg('r4'));
    const eq = await r('#rxEq'), regn = await r('#rxCount');
    if(w >= 1500) t.sand(regn.l > eq.r && regn.b <= h && (await r('#rxVerdict')).t < h - 20, hvor + 'Afstem skemaet: atom-regnskab og dom er på skærmen sammen med skemaet (' + regn.b + ')');
    else t.sand(regn.t > eq.b, hvor + 'Afstem skemaet: regnskabet står under skemaet');

    /* Idealgasloven */
    await A.vis(page, ['gas', 'formel']); await page.waitForTimeout(60);
    const gs = await Promise.all(['#gvS-p', '#gvS-V', '#gvS-n', '#gvS-T', '#gvLaas', '#gvFormel', '#gvR .gv-r', '#gvMol canvas'].map(r));
    if(w >= 1280){
      t.sand(gs.every(x => x && x.b <= h && x.t > 0), hvor + 'Idealgasloven: skydere, cylinder, formel og R er på skærmen (' + gs.map(x => x && x.b) + ')');
      t.sand(gs[0].r <= gs[7].l && gs[7].r <= gs[6].l, hvor + 'Idealgasloven: tre spalter uden overlap');
    }

    /* knapper uden egen skrift må ikke få browserens Arial */
    t.lig(await page.evaluate(() => { const s = getComputedStyle(document.body).fontFamily; return [...document.querySelectorAll('.btn')].filter(b => getComputedStyle(b).fontFamily === 'Arial').length + (s ? 0 : 1); }), 0, hvor + 'ingen knapper i Arial');
    await ctx.close();
  };

  /* den hurtige beregning af molekylernes form skal give præcis de samme molekyler som før */
  const form = async () => {
    const {page, ctx, fejl:f} = await A.aaben(b, 1366, 768); fejl.push(f);
    const s = await page.evaluate(() => {
      const M = {
        propan:[['C','C','C','H','H','H','H','H','H','H','H'], [[0,1,1],[1,2,1],[0,3,1],[0,4,1],[0,5,1],[1,6,1],[1,7,1],[2,8,1],[2,9,1],[2,10,1]]],
        CO2:[['C','O','O'], [[0,1,2],[0,2,2]]],
        R1234ze:[['C','C','C','F','F','F','H','H','F'], [[0,1,1],[1,2,2],[0,3,1],[0,4,1],[0,5,1],[1,6,1],[2,7,1],[2,8,1]]],
        cyclopentan:[['C','C','C','C','C','H','H','H','H','H','H','H','H','H','H'], [[0,1,1],[1,2,1],[2,3,1],[3,4,1],[4,0,1],[0,5,1],[0,6,1],[1,7,1],[1,8,1],[2,9,1],[2,10,1],[3,11,1],[3,12,1],[4,13,1],[4,14,1]]]
      };
      const ud = {};
      for(const k in M) for(const D of [2, 3]){ let x = 0; mbRelax(M[k][0].map(el => ({el})), M[k][1], D).forEach(p => p.forEach(v => { x = (x*31 + Math.round(v*1e6)) | 0; })); ud[k + D] = x; }
      return ud;
    });
    t.lig(s, FACIT, 'molekylernes form er uændret');
    await ctx.close();
  };
  /* regnet med den gamle, langsomme beregning */
  const FACIT = {propan2:642484832, propan3:543641181, CO22:1275772864, CO23:-1383822664, R1234ze2:-117287519, R1234ze3:-957198628, cyclopentan2:1892039871, cyclopentan3:-643482394};

  await Promise.all([sider([1280, 680]), sider([1366, 690]), sider([1536, 730]), sider([1920, 950])]);
  await Promise.all([sider([1200, 740]), sider([1366, 690], true), sider([1536, 730], true), form()]);
  A.ingenFejl(t, fejl.flat());
  await b.close(); t.slut();
})();
