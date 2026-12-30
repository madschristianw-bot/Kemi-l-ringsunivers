/* Appen på en computer: svaret på samme skærm som det, man vælger — og kloden regnet i en baggrundstråd. */
const A = require('./app.cjs');

/* element → plads på skærmen */
const R = q => { const r = document.querySelector(q).getBoundingClientRect(); return {t:r.top, b:r.bottom, l:r.left, r:r.right, h:r.height, w:r.width}; };

(async () => {
  const t = A.test('13 plads'), b = await A.browser(), fejl = [];
  const aabn = async (w, h) => { const x = await A.aaben(b, w, h); fejl.push(x.fejl); return x; };

  const pladser = Promise.all([[1280, 720], [1366, 768], [1600, 900], [1920, 950]].map(async ([w, h]) => {
    const {page, ctx} = await aabn(w, h), hvor = w + '×' + h + ', ';
    const r = q => page.evaluate(R, q), gaa = async x => { await A.vis(page, x); await page.waitForTimeout(80); };
    const ved = (a, b) => b.l >= a.r - 1 && b.t < a.b && b.b > a.t;                                   // b står til højre for a

    /* TEWI: hver skyder kan trækkes, mens resultatet er på skærmen */
    await gaa(['tewi', null]);
    const tot = await r('#tewiTotal'), ud = await r('#tewiVerdict'), sidst = await r('#tewiB');
    t.sand(tot.t > 0 && ud.b <= h + 20, hvor + 'TEWI: hele resultatet er på skærmen (' + Math.round(ud.b) + ')');
    t.sand(sidst.b <= h, hvor + 'TEWI: den sidste skyder er på samme skærm (' + Math.round(sidst.b) + ')');
    const tal = await page.evaluate(() => { const f = document.getElementById('tewiTotal').textContent, e = document.getElementById('tewiB'); e.value = 0.6; e.dispatchEvent(new Event('input', {bubbles:true})); return [f, document.getElementById('tewiTotal').textContent, document.getElementById('tewiBout').textContent]; });
    t.sand(tal[0] !== tal[1] && /0,6/.test(tal[2]), hvor + 'TEWI: skyderen ændrer resultatet');
    t.sand(ved(await r('.tewi-grid>:first-child'), await r('.tewi-formula-card')), hvor + 'TEWI: formlen står ved siden af skyderne');

    /* Regn med hjælp: alle fem trin på én gang, også når eleven selv skal svare */
    await gaa(['gas', 'regn']);
    for(const n of [0, 3]){
      await page.evaluate(n => rgSaetNiv(n), n);
      const l = await r('.rg-trinliste'), o = await r('.rg-opg');
      t.sand(l.b - o.t < h - 60, hvor + 'Regn med hjælp, trin ' + (n + 1) + ': opgaven og alle udregninger kan ses på én gang (' + Math.round(l.b - o.t) + ' px)');
    }
    t.sand(await page.evaluate(() => [...document.querySelectorAll('.rg-ind')].every(e => { const q = [...e.children].slice(0, 3).map(c => c.getBoundingClientRect()); return q[1].left >= q[0].right - 1 && q[2].left >= q[1].right - 1; })), hvor + 'Regn med hjælp: navn, formel og svar på samme linje');
    await page.evaluate(() => { rgHjaelp(0); rgHjaelp(1); });
    t.sand(await page.evaluate(() => { const a = [...document.querySelectorAll('.rg-hjt')].map(e => [e.getBoundingClientRect(), e.closest('.rg-trin').getBoundingClientRect()]); return a.length === 2 && a.every(([x, y]) => x.bottom <= y.bottom && x.right <= y.right); }), hvor + 'Regn med hjælp: hjælpen bliver inde i sit trin');

    /* PFAS: resultatet ved siden af det, man vælger, og spørgsmålene ved siden af hinanden */
    await gaa(['pfas', 'regn']);
    t.sand(ved(await r('#pfasRegnRk1'), await r('#pfasRegnUd')) || (await r('#pfasRegnUd')).l > (await r('.pfas-kg')).l + w * 0.3, hvor + 'Lækage-regneren: resultatet står ved siden af');
    await gaa(['pfas', 'luft']);
    t.sand(ved(await r('#pfasVejScene'), await r('#pfasVejTekst')) && (await r('#pfasVejStat')).t - (await r('#pfasVejScene')).b < 20, hvor + 'Følg molekylet: teksten ved siden af billedet og tallene lige under det');
    const stik = await page.evaluate(() => { let max = 0; const s = document.getElementById('pfasVejScene');
      for(let k = 0; k < document.querySelectorAll('#pfasVejKm button').length; k++){ document.querySelectorAll('#pfasVejKm button')[k].click();
        for(let i = 0; i < document.querySelectorAll('#pfasVejTrin .mb-task').length; i++){ document.querySelectorAll('#pfasVejTrin .mb-task')[i].click(); const q = s.getBoundingClientRect(); s.querySelectorAll('*').forEach(e => { const r = e.getBoundingClientRect(); max = Math.max(max, r.right - q.right, q.left - r.left, r.bottom - q.bottom); }); } } return max; });
    t.sand(stik <= 1, hvor + 'Følg molekylet: alle molekyler er inde i billedet (' + Math.round(stik) + ')');
    const raekke = async (id, n) => { const q = await page.evaluate(id => [...document.querySelectorAll('#' + id + ' .pfas-raekke')].map(e => Math.round(e.getBoundingClientRect().top)), id); t.lig(new Set(q.slice(0, n)).size, 1, hvor + id + ': ' + n + ' spørgsmål på samme linje'); };
    await raekke('pfasForudsig', 2);
    await gaa(['pfas', 'kilde']); await raekke('pfasHvem', 3); await gaa(['pfas', 'krop']);
    t.sand((await r('#pfasAdiUd')).l > (await r('#pfasAdiVaegt')).l + w * 0.3, hvor + 'Regn på din egen dag: resultatet står ved siden af');
    await gaa(['pfas', 'regler']); await raekke('pfasMyte', 2);

    /* flasken: et tryk på et punkt giver en forklaring på samme skærm */
    await gaa(['sik', 'flaske']);
    for(const n of [0, 4, 7]){
      await page.evaluate(n => document.querySelectorAll('#sikFlaskeKnapper button')[n].click(), n);
      const k = await r('.sik-flaskekort'), f = await r('.sik-fotoramme');
      t.sand(ved(f, k) && k.b <= h, hvor + 'Flasken, punkt ' + (n + 1) + ': forklaringen er på skærmen ved siden af flasken');
    }
    t.sand((await r('.sik-fototxt')).t >= (await r('.sik-flaskekort')).b - 1, hvor + 'Flasken: billedteksten står under forklaringen');
    t.sand(await page.evaluate(() => { const f = document.querySelector('.sik-fotoramme').getBoundingClientRect(); return [...document.querySelectorAll('.sik-punkt')].every(e => { const r = e.getBoundingClientRect(), x = r.left + r.width/2, y = r.top + r.height/2; return x > f.left && x < f.right && y > f.top && y < f.bottom; }); }), hvor + 'Flasken: punkterne sidder på flasken');
    t.sand(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), hvor + 'siden er ikke for bred');
    await ctx.close();
  }));

  /* ---------- kloden: tråden, siden selv og en tråd, der går i stå, giver samme billede ---------- */
  const klode = Promise.all(['tråd', 'uden tråd', 'tråden går i stå', 'ozon 40 fra start'].map(async maade => {
    const {page, ctx} = await aabn(1366, 768);
    await page.evaluate(m => {
      window.__traade = 0; const W = window.Worker;
      if(m === 'uden tråd') window.Worker = undefined;
      else window.Worker = class extends W { constructor(u){ super(m !== 'tråden går i stå' ? u : URL.createObjectURL(new Blob(['onmessage=()=>{throw new Error("x")}']))); __traade++; } };
    }, maade);
    const ozon = v => page.evaluate(v => { const e = document.getElementById('s-ozon'); for(const x of v){ e.value = x === 'max' ? e.max : x === 'min' ? e.min : x; e.dispatchEvent(new Event('input', {bubbles:true})); __GW.tegn(5); } }, v);
    if(maade === 'ozon 40 fra start') await page.evaluate(() => { __GW.S.ozon = 0.4; });
    await page.evaluate(() => { showTab('gw'); visUnderfane('gw', 'scene'); __GW.tegn(5); });
    const billede = () => page.evaluate(() => { __GW.tegn(5); return document.getElementById('scene3d').toDataURL(); });
    const foerst = await billede(), ud = {};
    await page.evaluate(() => document.getElementById('pause').click());
    /* Færdig er først, når tråden ikke mangler at svare, og scenen er gledet på plads (ca. 10 tegninger; her 30).
       En tegning kan bede tråden om et nyt billede, så det tjekkes igen bagefter. */
    const faerdig = async () => {
      for(let i = 0; i < 12; i++){
        await page.evaluate(() => __GW.tegn(5));
        await page.waitForFunction(() => !__GW.jordVenter(), null, {timeout:60000});
        if(await page.evaluate(() => { for(let k = 0; k < 30; k++) __GW.tegn(5); return !__GW.jordVenter(); })) break;
      }
      return billede();
    };
    ud.ind = await faerdig();
    if(maade !== 'ozon 40 fra start') await ozon(['max', 'min', 40]);
    ud.ozon = await faerdig();
    await page.evaluate(() => document.getElementById('v-ud').click()); ud.ud = await faerdig();
    const antal = await page.evaluate(() => __traade); await ctx.close();
    return {maade, foerst, ud, antal};
  }));

  await pladser;
  const [traad, uden, staa, fyrre] = await klode;
  t.lig([traad.antal, uden.antal, staa.antal], [1, 0, 1], 'kloden: én baggrundstråd, når browseren har den');
  t.sand(traad.foerst.length > 20000, 'kloden: der er et billede med det samme, også før kortet er klar');
  t.sand(traad.foerst !== traad.ud.ind, 'kloden: kortet kommer på, når det er regnet');
  for(const k of ['ind', 'ozon', 'ud']) for(const x of [uden, staa]) t.sand(x.ud[k] === traad.ud[k], 'kloden, »' + k + '«: samme billede med tråd som ' + x.maade);
  t.sand(traad.ud.ozon !== traad.ud.ind, 'kloden: ozon-skyderen ændrer billedet');
  t.sand(fyrre.ud.ind === traad.ud.ozon, 'kloden: 40 ozon giver samme billede, uanset om man trækker derhen eller starter der');

  A.ingenFejl(t, fejl.flat());
  await b.close(); t.slut();
})();
