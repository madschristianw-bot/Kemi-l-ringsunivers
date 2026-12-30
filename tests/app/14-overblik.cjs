/* Appen på en computer: det, eleven vælger, og det, der ændrer sig, er på skærmen samtidig — og intet hopper. */
const A = require('./app.cjs');

const STR = [[1200, 760], [1366, 768], [1920, 950]];

(async () => {
  const t = A.test('14 overblik'), b = await A.browser(), fejl = [];
  const aabn = async (w, h) => { const x = await A.aaben(b, w, h); fejl.push(x.fejl); return x; };

  /* ---------- indledningen står kun i det første afsnit, og afsnitslinjen ligger samme sted i alle ---------- */
  const linje = async () => {
    const {page, ctx} = await aabn(1366, 768);
    const maal = () => page.evaluate(() => {
      const ud = {};
      document.querySelectorAll('.uf-raekke').forEach(rk => {
        const fane = rk.id.slice(4), sek = document.getElementById('view-' + fane); showTab(fane);
        ud[fane] = [...rk.querySelectorAll('.uf-knap')].map(k => {
          k.click(); const p = sek.querySelector(':scope > p.sub, :scope > p.manchet, .uf-panel > p.sub:first-child, .uf-panel > p.manchet:first-child'), r = rk.getBoundingClientRect();
          return {top:Math.round(r.top + scrollY), hoej:Math.round(r.height), intro:!!p && p.getClientRects().length > 0, over:!!p && p.getBoundingClientRect().top < r.top};
        });
      });
      return ud;
    });
    const stor = await maal();
    t.sand(Object.keys(stor).length >= 13, 'afsnitslinjer fundet: ' + Object.keys(stor).length);
    for(const f in stor){
      t.lig(new Set(stor[f].map(x => x.top)).size, 1, f + ': afsnitslinjen ligger samme sted i alle afsnit');
      t.lig(stor[f].map(x => x.intro), stor[f].map((x, i) => i === 0), f + ': indledningen står kun i det første afsnit');
    }
    await page.setViewportSize({width:1100, height:768}); await page.waitForTimeout(150);
    const lille = await maal();
    for(const f in lille) t.sand(lille[f].every(x => x.intro && x.over), f + ': under 1180 px står indledningen over afsnitslinjen i alle afsnit');
    await page.setViewportSize({width:1200, height:768}); await page.waitForTimeout(150);
    const igen = await maal();
    for(const f in igen){
      t.lig(igen[f].map(x => x.intro), igen[f].map((x, i) => i === 0), f + ': tilbage på computerbredde står den i det første afsnit igen');
      t.sand(igen[f][0].hoej < 60, f + ': afsnitslinjen er én linje på en lille bærbar (' + igen[f][0].hoej + ' px)');
    }
    await ctx.close();
  };

  /* ---------- Stråling & drivhus og Flasken i praksis: valg, billede og svar på samme skærm ---------- */
  const samme = async ([w, h]) => {
    const {page, ctx} = await aabn(w, h), hvor = w + '×' + h + ', ';
    const r = q => page.evaluate(q => { const r = document.querySelector(q).getBoundingClientRect(); return {t:r.top, b:r.bottom, l:r.left, r:r.right}; }, q);
    const oven = (a, c) => a.l < c.r - 1 && c.l < a.r - 1 && a.t < c.b - 1 && c.t < a.b - 1;
    for(const v of ['ind', 'ud', 'uv', 'klor']){
      if(v === 'ind') await A.vis(page, ['gw', 'scene']);
      await page.evaluate(v => document.getElementById('v-' + v).click(), v); await page.waitForTimeout(80);
      const s = await r('#kort-scene .scene'), u = await r('#udlaes'), f = await r('#forklaring'), k = await r('#styring :is(input,button)');
      t.sand(s.b <= h, hvor + v + ': hele scenen er på skærmen (' + Math.round(s.b) + ')');
      t.sand([u, f, k].every(x => x.l >= s.r) && k.t < u.t && u.b <= h && f.t < h - 40, hvor + v + ': knapper, tal og forklaring står ved siden af scenen');
      t.sand(!oven(u, f), hvor + v + ': tal og forklaring dækker ikke hinanden');
    }
    await page.evaluate(() => document.getElementById('v-ud').click());
    t.sand(await page.evaluate(() => { const s = [...document.querySelectorAll('#styring .maerker > span')].map(e => e.getBoundingClientRect()).sort((a, b) => a.left - b.left); return s.length > 1 && s.every((x, i) => !i || x.left >= s[i-1].right + 2); }), hvor + 'mærkerne under drivhus-skyderen støder ikke sammen');
    for(const [k, billede] of [['mol', '#mol3d'], ['spek', '#spektrum']]){
      await A.vis(page, ['gw', k]); await page.evaluate(k => document.querySelectorAll('#ufp-gw-' + k + ' .knapraekke button')[4].click(), k); await page.waitForTimeout(60);
      const s = await r(billede), u = await r(k === 'mol' ? '#mol-udlaes' : '#sp-udlaes'), f = await r(k === 'mol' ? '#mol-forklaring' : '#sp-forklaring');
      t.sand(u.l >= s.r && f.l >= s.r && u.b <= h && f.t < h - 40, hvor + k + ': tal og forklaring står ved siden af billedet');
    }

    await A.vis(page, ['flaske', 'prak']); await page.waitForTimeout(60);
    const g = await r('#igGraf svg'), st = await r('#igStyr'), km = await r('#igKM');
    t.sand(g.l >= st.r && g.b <= h && st.b <= h && km.t > 0, hvor + 'Flasken i praksis: valg, skydere og kurve er på skærmen samtidig (' + Math.round(st.b) + ', ' + Math.round(g.b) + ')');
    await page.evaluate(() => document.querySelectorAll('#gaet-flaske button')[2].click()); await page.waitForTimeout(60);
    t.lig([await r('#igStyr'), await r('#igKM'), (await r('#igGraf svg')).t], [st, km, g.t], hvor + 'Flasken i praksis: et svar på gættet flytter ikke skydere og kurve');
    t.sand(await page.evaluate(() => { const e = document.querySelector('#gaet-flaske .gaet-efter > span'); return !!e && /skriv 17 kg i feltet/.test(e.textContent); }), hvor + 'Flasken i praksis: »skriv 17 kg i feltet« står i én sætning');

    /* Fasediagrammer: knapperne bliver stående på alle veje og trin */
    await A.vis(page, ['fase', 'diagram']); await page.waitForTimeout(80);
    const top = await page.evaluate(async () => {
      const T = new Set(), maal = () => T.add(Math.round(document.getElementById('faseVejRk').getBoundingClientRect().top + scrollY));
      for(const s of [0, 1]){
        document.querySelectorAll('#view-fase .mb-tasks')[0].querySelectorAll('button')[s].click(); maal();
        for(let i = 0; i < document.querySelectorAll('#faseVejRk button').length; i++){
          document.querySelectorAll('#faseVejRk button')[i].click(); maal();
          for(let n = 0; n < 14; n++){ const f = [...document.querySelectorAll('#faseStyr button')].find(b => /Næste/.test(b.textContent)); if(!f || f.disabled) break; f.click(); maal(); }
        }
      }
      return [...T];
    });
    t.lig(top.length, 1, hvor + 'Fasediagrammer: knapperne bliver stående (' + top + ')');
    await ctx.close();
  };

  /* ---------- animationerne: knapperne følger med ned til forklaringen ---------- */
  const foelg = async () => {
    const {page, ctx} = await aabn(1366, 768);
    for(const x of [['mol', 'kov'], ['salt', 'ion'], ['sb', 'moed'], ['korr', 'par'], ['korr', 'galv']]){
      await A.vis(page, x); await page.waitForTimeout(80);
      const s = await page.evaluate(id => {
        const nb = [...document.querySelectorAll('#ufp-' + id + ' .nb')].find(n => n.querySelector('.nb-grid')), k = nb.querySelector('.nb-controls');
        nb.lastElementChild.scrollIntoView({block:'end', behavior:'instant'});
        const r = k.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width/2, r.top + 6);
        return {top:Math.round(r.top), rullet:nb.getBoundingClientRect().top < -40, oeverst:k.contains(e), hoej:r.height};
      }, x.join('-'));
      t.sand(!s.rullet || (s.top === 0 && s.oeverst && s.hoej < 90), x.join('/') + ': knapperne er på skærmen ved forklaringen (' + JSON.stringify(s) + ')');
    }
    await ctx.close();
  };

  /* ---------- spektret: ingen tekst dækker en anden, uanset kølemiddel og skrifttype (bred: som en computer uden appens skrift) ---------- */
  const spektrum = async bred => {
    const {page, ctx} = await aabn(1366, 900); await A.vis(page, ['gw', 'spek']);
    if(bred) await page.addStyleTag({content:'#spektrum text{font-family:"DejaVu Sans",Verdana,sans-serif!important;letter-spacing:.25px}'});
    const skrift = bred ? 'spektret i bred skrift, ' : 'spektret, ';
    const n = await page.evaluate(() => document.querySelectorAll('#sp-valg button').length);
    t.sand(n >= 10, 'spektret: antal valg ' + n);
    for(let i = 0; i < n; i++){
      const s = await page.evaluate(i => {
        const k = document.querySelectorAll('#sp-valg button')[i]; k.click();
        const T = [...document.querySelectorAll('#spektrum text')].map(e => [e.textContent, e.getBBox()]), ud = [];
        T.forEach(([a, p], x) => T.slice(x + 1).forEach(([c, q]) => { if(p.x < q.x + q.width - 1 && q.x < p.x + p.width - 1 && p.y < q.y + q.height - 2 && q.y < p.y + p.height - 2) ud.push(a + ' / ' + c); }));
        const stik = T.filter(([, p]) => p.x < 0 || p.x + p.width > 900 || p.y + p.height > 570).map(x => x[0]);
        return {navn:k.textContent, ud, stik, baand:T.filter(x => /^\d+,\d µm$/.test(x[0])).length};
      }, i);
      t.lig([s.ud, s.stik], [[], []], skrift + s.navn + ': teksterne er fri af hinanden');
      t.sand(i === 0 ? s.baand === 0 : s.baand > 0, skrift + s.navn + ': båndenes tal vises');
    }
    await ctx.close();
  };

  /* ---------- 3D-kuglerne: lyset regnes én gang, men hver farve og dybde skal være som regnet punkt for punkt ---------- */
  const kugler = async () => {
    const {page, ctx} = await aabn(1366, 768);
    const s = await page.evaluate(() => {
      let afvig = 0, n = 0;
      for(const hex of [ATOM_COL.O, ATOM_COL.C, ATOM_COL.Cl, ATOM_COL.H]) for(const trin of [0, 3, KM_DISTRIN]) for(const lille of [false, true]){
        const cv = kmKugle(hex, trin, lille), N = cv.width, R = N/2 - 1, d = cv.getContext('2d').getImageData(0, 0, N, N).data;
        for(let j = 3; j < N; j += 7) for(let i = 2; i < N; i += 7){
          const x = (i + .5 - N/2)/R, y = -(j + .5 - N/2)/R, r = Math.hypot(x, y); if(r > .97) continue;
          const f = kmFarve(x, y, Math.sqrt(1 - x*x - y*y), kmHex(hex), trin/KM_DISTRIN*KM_DISMAX, 1), o = (j*N + i)*4;
          n++; if([0, 1, 2].some(k => Math.abs(d[o + k] - f[k]) > 0)) afvig++;
        }
      }
      return {n, afvig};
    });
    t.sand(s.n > 3000 && s.afvig === 0, '3D-kuglerne: ' + s.afvig + ' af ' + s.n + ' punkter har en forkert farve');
    await ctx.close();
  };

  await Promise.all([linje(), ...STR.map(samme), foelg(), spektrum(false), spektrum(true), kugler()]);
  A.ingenFejl(t, fejl.flat());
  await b.close(); t.slut();
})();
