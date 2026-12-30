/* Appen på en computer: tastaturets plads, animationer uden for skærmen, tekst der kan læses, og sider uden huller. */
const A = require('./app.cjs');
const BRED = 1366, HOEJ = 768;

/* mister tastaturet sin plads, når en knap bygges om? Én knap af hver slags i hvert afsnit. */
const KNAPPER = ([f, k]) => {
  const v = document.getElementById(k ? 'ufp-' + f + '-' + k : 'view-' + f), set = new Set(), l = [];
  v.querySelectorAll('button').forEach(e => {
    if(!e.getClientRects().length || e.disabled) return;
    const n = (e.getAttribute('onclick') || '?').replace(/\(.*/, '') + '|' + (e.getAttribute('onclick') ? '' : e.className + (e.parentElement.id || e.parentElement.className));
    if(set.has(n) || /gemFil|hentFil|print|download|nulstil/i.test(n)) return;
    set.add(n); l.push([...document.querySelectorAll('button')].indexOf(e));
  });
  return l;
};
const TRYK = nr => {
  const e = document.querySelectorAll('button')[nr];
  if(!e || !e.getClientRects().length || e.disabled) return null;
  e.focus({preventScroll:true}); if(document.activeElement !== e) return null;
  const y = scrollY, navn = (e.getAttribute('onclick') || e.className || '?').slice(0, 40) + ' »' + e.textContent.trim().slice(0, 24) + '«'; e.click();
  return new Promise(o => setTimeout(() => o({navn, tabt:document.activeElement === document.body, ude:!e.isConnected, hop:Math.abs(scrollY - y)}), 25));
};

/* hvor meget lærred der bliver tegnet, og på hvilket */
const TAELLER = () => {
  window.__tegnet = {};
  const P = CanvasRenderingContext2D.prototype, org = P.clearRect;
  const tael = c => { const id = c.id || c.className || '?'; __tegnet[id] = (__tegnet[id] || 0) + 1; };
  P.clearRect = function(){ tael(this.canvas); return org.apply(this, arguments); };
  ['fillRect', 'fill', 'stroke'].forEach(n => { const o = P[n]; P[n] = function(){ tael(this.canvas); return o.apply(this, arguments); }; });
};

(async () => {
  const t = A.test('12 komfort'), b = await A.browser(), fejl = [];
  const aabn = async (w, h, o) => { const x = await A.aaben(b, w, h, o); fejl.push(x.fejl); return x; };

  /* ---------- 1 · tastaturet beholder sin plads ---------- */
  const start = await aabn(BRED, HOEJ), alle = (await A.faner(start.page)).filter(x => x[0] !== 'phlogp');
  let ombygget = 0;
  const fokus = async del => {
    const {page, ctx} = await aabn(BRED, HOEJ);
    for(const x of del){
      await A.vis(page, x);
      for(const nr of await page.evaluate(KNAPPER, x)){
        const r = await page.evaluate(TRYK, nr); if(!r) continue;
        if(r.ude) ombygget++;
        t.sand(!r.tabt, A.navn(x) + ': fokus er væk efter ' + r.navn);
        await A.vis(page, x);
      }
    }
    await ctx.close();
  };
  await Promise.all([0, 1, 2].map(i => fokus(alle.filter((x, n) => n % 3 === i))));
  t.sand(ombygget > 35, 'der er prøvet ' + ombygget + ' knapper, som bygges om (mindst 35 ventet)');

  /* den samme knap — ikke bare en hvilken som helst */
  const {page} = start;
  const samme = async (x, find, hvor) => {
    await A.vis(page, x);
    const r = await page.evaluate(q => { const e = [...document.querySelectorAll('button')].filter(e => e.getClientRects().length && (e.getAttribute('onclick') || '').startsWith(q))[1];
      const foer = e.textContent.trim(); e.focus(); e.click(); return new Promise(o => setTimeout(() => o([foer, document.activeElement.textContent.trim(), e.isConnected]), 30)); }, find);
    t.lig(r[1], r[0], hvor + ': fokus på den samme knap'); t.sand(!r[2], hvor + ': knappen er bygget om');
  };
  await samme(['fridge', 'fordamp'], 'setVcT', 'Fordampningsvarme'); await samme(['gas', 'regn'], 'rgSaetNiv', 'Beregninger');
  await samme(['sb', 'opg'], 'sbVaelgBase', 'Syre og base'); await samme(['mol', 'byg'], 'mbPickTask', 'Byg-bordet');

  /* knappen skifter tekst, når den bruges (✓ foran emnet) */
  await A.vis(page, ['quiz', null]);
  const em = await page.evaluate(() => { const e = document.querySelectorAll('#quizStart button[onclick^="qzSaetEmne"]')[2], k = e.getAttribute('onclick'); e.focus(); e.click();
    return new Promise(o => setTimeout(() => o([k, document.activeElement.getAttribute('onclick')]), 30)); });
  t.lig(em[1], em[0], 'Quizzens emner: fokus på det samme emne');

  /* med musen skal fokus blive, hvor det er, så mellemrum stadig ruller siden */
  await A.vis(page, ['fridge', 'fordamp']);
  await page.click('button[onclick^="setVcT"] >> nth=2'); await page.waitForTimeout(40);
  t.sand(await page.evaluate(() => document.activeElement === document.body), 'et klik med musen flytter ikke fokus');

  /* quizzen kan startes med Enter, og næste Tab er det første svar */
  await A.vis(page, ['quiz', null]);
  await page.evaluate(() => { qzUdvaelg = () => QZ.filter(q => (q.type || 'mc') === 'mc').slice(0, 5); });      // ellers er spørgsmålene tilfældige
  await page.evaluate(() => [...document.querySelectorAll('#quizStart button')].find(e => /qzStart\(/.test(e.getAttribute('onclick') || '')).focus());
  await page.keyboard.press('Enter'); await page.waitForTimeout(60);
  t.lig(await page.evaluate(() => document.activeElement.id), 'quizQ', 'quizzen: fokus på spørgsmålet efter start');
  await page.keyboard.press('Tab');
  t.sand(await page.evaluate(() => document.getElementById('quizOptions').contains(document.activeElement)), 'quizzen: første Tab er et svar');
  /* hele vejen med Enter: forkert svar → prøv igen → rigtigt svar → næste spørgsmål */
  const nr = rigtig => page.evaluate(r => qz.vist.findIndex(v => (v === qz.liste[qz.i].c) === r), rigtig);
  const hvor = () => page.evaluate(() => [qz.i, qz.svaret, document.activeElement.id || document.activeElement.textContent.trim()]);
  const tast = async (...l) => { for(const k of l){ await page.keyboard.press(k); await page.waitForTimeout(60); } };
  const svar = async rigtig => { const n = await nr(rigtig); await page.evaluate(n => document.querySelectorAll('#quizOptions .quiz-opt')[n].focus(), n); await tast('Enter'); };
  await svar(false); t.lig(await hvor(), [0, true, 'Prøv igen →'], 'quizzen: forkert svar — fokus på »Prøv igen«');
  await tast('Enter'); t.lig(await hvor(), [0, false, 'quizQ'], 'quizzen: Enter på »Prøv igen« giver det samme spørgsmål igen');
  await svar(true); t.lig(await hvor(), [0, true, 'quizNextBtn'], 'quizzen: rigtigt svar — fokus på »Næste«');
  await tast('Enter'); t.lig(await hvor(), [1, false, 'quizQ'], 'quizzen: ét Enter er ét spørgsmål frem');
  await tast('abcd'[await nr(true)], 'Enter'); t.lig(await hvor(), [2, false, 'quizQ'], 'quizzen: svar med et bogstav og videre med Enter');
  await tast('abcd'[await nr(false)]); await page.evaluate(() => document.activeElement.blur()); await tast('Enter');
  t.lig((await hvor()).slice(0, 2), [2, false], 'quizzen: Enter efter et forkert svar springer ikke spørgsmålet over');
  await svar(false);
  await page.evaluate(() => [...document.querySelectorAll('#quizFeedback button')].find(b => /Vis mig svaret/.test(b.textContent)).focus());
  await tast('Enter');
  t.lig(await page.evaluate(() => [qz.i, (qz.log[qz.log.length - 1] || {}).valgt]), [2, '(vist)'], 'quizzen: Enter på »Vis mig svaret« viser svaret');
  await start.ctx.close();

  /* ---------- 2 · det, der er rullet ud af skærmen, bliver ikke tegnet ---------- */
  const UDE = [['korr', 'par', 'kr_cvOverview'], ['sb', 'moed', 'nb_cvOverview'], ['mol', 'kov', 'kb_cv'], ['salt', 'ion', 'ib_cv'], ['korr', 'galv', 'gv_cv'], ['gw', 'scene', 'scene3d'], ['gw', 'mol', 'mol3d'], ['olie', 'glas', 'olieCv'], ['gas', 'formel', 'gvCv'], ['fridge', 'vaelg', null], ['el', 'stroem', 'ellLedning'], ['flaske', 'prak', null], ['lod', 'maal', 'lodMaalCv'], ['lod', 'flamme', 'lodFlamCv'], ['lod', 'metode', 'lodMetCv'], ['lod', 'lys', 'lodLyCv'], ['lod', 'gas', 'lodGasCv'], ['vak', 'prove', 'vakPrCv'], ['vak', 'hold', 'vakHoCv']];
  await Promise.all([0, 1].map(async i => {
    const {page, ctx} = await aabn(BRED, HOEJ);
    await page.evaluate(TAELLER);
    const maal = async ms => { await page.evaluate(() => { __tegnet = {}; }); await page.waitForTimeout(ms); return page.evaluate(() => __tegnet); };
    for(const [f, k, id] of UDE.filter((x, n) => n % 2 === i)){
      await A.vis(page, [f, k]); await page.waitForTimeout(80);
      const cid = await page.evaluate(([f, k, id]) => { const c = id ? document.getElementById(id) : document.querySelector('#ufp-' + f + '-' + k + ' canvas'); if(!c) return null; c.scrollIntoView({block:'center', behavior:'instant'}); return c.id || c.className; }, [f, k, id]);
      t.sand(cid, f + '/' + k + ': lærredet findes'); if(!cid) continue;
      await page.waitForTimeout(120);
      const inde = (await maal(300))[cid] || 0;
      /* så langt væk, at hele kortet er ude: en høj blok øverst i siden */
      await page.evaluate(() => { const d = document.createElement('div'); d.id = 'afstand'; d.style.height = '4000px'; document.body.prepend(d); scrollTo({top:0, behavior:'instant'}); });
      await page.waitForTimeout(150);
      const ude = (await maal(300))[cid] || 0;
      await page.evaluate(() => { document.getElementById('afstand').remove(); }); await page.evaluate(c => { (document.getElementById(c) || document.querySelector('canvas.' + c.split(' ')[0])).scrollIntoView({block:'center', behavior:'instant'}); }, cid);
      await page.waitForTimeout(150);
      const igen = (await maal(300))[cid] || 0;
      t.sand(inde > 0, f + '/' + k + ': ' + cid + ' bliver tegnet, når det kan ses');
      t.lig(ude, 0, f + '/' + k + ': ' + cid + ' bliver ikke tegnet uden for skærmen');
      t.sand(igen > 0, f + '/' + k + ': ' + cid + ' kører igen, når der rulles tilbage');
    }
    await ctx.close();
  }));

  /* vinduet ændres, mens animationen ligger under skærmkanten: lærredet må ikke stå tomt */
  const rs = await aabn(1280, 380);
  for(const [f, k, id] of [['korr', 'par', 'kr_cvOverview'], ['sb', 'moed', 'nb_cvOverview']]){
    await A.vis(rs.page, [f, k]); await rs.page.evaluate(() => scrollTo(0, 0)); await rs.page.waitForTimeout(150);
    await rs.page.setViewportSize({width:f === 'korr' ? 1500 : 1280, height:380}); await rs.page.waitForTimeout(500);
    const r = await rs.page.evaluate(id => { const c = document.getElementById(id), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for(let i = 3; i < d.length; i += 400) if(d[i]) n++; return [c.getBoundingClientRect().top > innerHeight, n > 50]; }, id);
    t.lig(r, [true, true], f + '/' + k + ': lærredet under skærmkanten er tegnet, efter vinduet har skiftet størrelse');
  }
  /* på pause: »Forstør« skal stadig give et skarpt billede */
  const st = await aabn(1440, 900);
  for(const [f, k, p] of [['mol', 'kov', 'kb'], ['salt', 'ion', 'ib']]){
    await A.vis(st.page, [f, k]); await st.page.waitForTimeout(100);
    const r = await st.page.evaluate(async p => {
      const cv = document.getElementById(p + '_cv'), vent = ms => new Promise(o => setTimeout(o, ms));
      cv.scrollIntoView({block:'center'}); document.getElementById(p + '_btnPlay').click(); await vent(60);
      const foer = [cv.width, cv.parentNode.clientWidth]; cv.closest('.view, [id^="view-"]').querySelector('.nb-stor-knap').click(); await vent(200);
      const efter = [cv.width, cv.parentNode.clientWidth]; cv.closest('[id^="view-"]').querySelector('.nb-stor-knap').click(); return {foer, efter};
    }, p);
    t.sand(r.efter[1] > r.foer[1] * 1.2, f + '/' + k + ': Forstør gør billedet større');
    t.lig(r.efter[0], r.efter[1], f + '/' + k + ': lærredet er tegnet om i den nye størrelse, også på pause');
  }

  /* ---------- 3 · Ellære uden huller, og modellen ved siden af sin forklaring ---------- */
  await Promise.all([[1280, 720], [1366, 768], [1920, 950]].map(async ([w, h]) => {
    const {page, ctx} = await aabn(w, h), hvor = w + ' px, ';
    for(const k of ['ladning', 'stroem', 'ledning', 'anlaeg']){
      await A.vis(page, ['el', k]); await page.waitForTimeout(150);
      const r = await page.evaluate(k => {
        const a = document.querySelector('#ufp-el-' + k + ' .ell-afsnit'), q = [...a.children].map(e => e.getBoundingClientRect()).filter(r => r.height);
        const bred = a.getBoundingClientRect().width * 0.7, midt = a.getBoundingClientRect().left + a.clientWidth / 2;
        let hul = 0, oven = 0;
        /* blokkene mellem to brede rækker: hvor meget tomt er der inde i den ene spalte? */
        [0, 1].forEach(s => { const l = q.filter(r => r.width > bred || (r.left > midt - 5 ? 1 : 0) === s).sort((x, y) => x.top - y.top);
          l.slice(1).forEach((r, i) => { const d = r.top - l[i].bottom; if(r.width < bred) hul = Math.max(hul, d); oven = Math.min(oven, d); }); });
        const kort = a.closest('.card').getBoundingClientRect();
        return {hul:Math.round(hul), oven:Math.round(oven), stikker:[...a.closest('[id^="ufp-"]').querySelectorAll('canvas, table')].filter(e => { const p = e.parentElement.getBoundingClientRect(), r = e.getBoundingClientRect(); return r.width && (r.right > Math.min(p.right, kort.right) + 1 || r.left < p.left - 1); }).map(e => e.id || e.tagName)};
      }, k);
      t.sand(r.hul < 60, hvor + 'Ellære/' + k + ': intet tomt hul mellem blokkene (' + r.hul + ' px)');
      t.sand(r.oven > -2, hvor + 'Ellære/' + k + ': ingen blokke ligger oven i hinanden (' + r.oven + ' px)');
      t.lig(r.stikker, [], hvor + 'Ellære/' + k + ': intet stikker ud over kortet');
    }
    for(const [f, k, p] of [['mol', 'kov', 'kb'], ['salt', 'ion', 'ib']]){
      await A.vis(page, [f, k]); await page.waitForTimeout(80);
      for(const m of await page.evaluate(p => [...document.querySelectorAll('#' + p + '_modelTabs button')].map(e => e.dataset.model), p)){
        const r = await page.evaluate(([p, m]) => { document.querySelector('#' + p + '_modelTabs button[data-model="' + m + '"]').click();
          const a = document.getElementById(p + '_modelHost').getBoundingClientRect(), n = document.getElementById(p + '_modelNote').getBoundingClientRect(); return {ved:n.left >= a.right && n.top < a.bottom, h:a.height, n:n.height, b:a.width}; }, [p, m]);
        if(m === 'alle') t.sand(r.b > w * 0.6, hvor + f + '/' + k + ': »Alle seks« fylder hele bredden');
        else t.sand(r.ved && r.n <= r.h + 60, hvor + f + '/' + k + ': forklaringen står ved siden af modellen »' + m + '«');
      }
    }
    await ctx.close();
  }));

  /* ---------- 4 · tekst, der var for svag ---------- */
  const s = await aabn(BRED, HOEJ);
  const kontrast = (q, i) => s.page.evaluate(([q, i]) => {
    const L = c => { const f = v => (v /= 255) <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
    const tal = c => { const m = c.match(/[\d.]+/g).map(Number); return [m[0], m[1], m[2], m[3] == null ? 1 : m[3]]; };
    const e = [...document.querySelectorAll(q)].filter(e => e.getClientRects().length)[i || 0]; if(!e) return 0;
    let lag = [], op = 1; for(let n = e; n; n = n.parentElement){ const g = getComputedStyle(n), c = tal(g.backgroundColor); lag.unshift([c, op]); op *= +g.opacity; }
    const bund = lag.reduce((b, [c]) => b.map((v, j) => v * (1 - c[3]) + c[j] * c[3]), [13, 27, 42]), f = tal(getComputedStyle(e).color), a = f[3] * op, t = bund.map((v, j) => v * (1 - a) + f[j] * a);
    const x = L(t), y = L(bund); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05);
  }, [q, i]);
  for(const [x, q, hvor] of [
    [['flaske', 'prak'], '.ig-to .binder .lbl', 'flaskens krav'], [['flaske', 'prak'], '.ig-to div:not(.binder) .txt', 'flaskens andet krav'],
    [['fridge', 'fordamp'], '.hint span', 'kilden under fordampningsvarme'], [['gas', 'regn'], '.rg-stige button:not(.on) span', 'trinnets nummer'],
    [['gas', 'formel'], '.gv-lig', 'lighedstegnet'], [['korr', 'galv'], '.gv-navn', 'metallets navn'], [['korr', 'galv'], '#view-korr .nb-points li[style*="opacity"]', 'de kommende trin'],
    [['sik', 'sds'], '.sik-sds.laas span + span, .sik-sds.laas', 'databladets punkter'], [['pfas', 'luft'], '.pfas-trinnav .btn', 'Forrige og Næste']
  ]){
    await A.vis(s.page, x); await s.page.waitForTimeout(60);
    const k = await kontrast(q); t.sand(k >= 4.5, A.navn(x) + ': ' + hvor + ' kan læses (kontrast ' + k.toFixed(1) + ')');
  }

  A.ingenFejl(t, fejl.flat());
  await b.close(); t.slut();
})();
