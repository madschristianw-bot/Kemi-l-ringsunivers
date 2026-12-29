/* Computeren: overblikket. Det, eleven skal gøre eller lige har ændret, er på skærmen uden at rulle —
   på »Mit læringsunivers«, i h log p og i Fasediagrammer. */
const A = require('./app.cjs');
const NOEGLE = 'kemikoel.elev.v1', SKAERME = [[1366, 680], [1536, 730], [1920, 950]];

(async () => {
  const t = A.test('18 overblik'), b = await A.browser();

  /* ---------- Mit læringsunivers ---------- */
  const elev = async (w, h) => {
    const {page, ctx, fejl} = await A.aaben(b, w, h), hvor = w + '×' + h + ', ';
    page.setDefaultTimeout(8000);
    await page.evaluate(() => showTab('elev'));
    await page.fill('#lrHold', 'KØL'); await page.fill('#lrNavn', 'Prøve Elev'); await page.click('[onclick="LR.opret()"]');
    await A.vis(page, ['sb', 'opg']); await page.waitForTimeout(1300);
    /* lægger 60 besvarelser ind, og lukker for appens egen gemning, så de ikke bliver skrevet over */
    await page.evaluate(n => {
      const d = JSON.parse(localStorage[n]), K = Object.keys(LR.KOMP), ts = Date.now() - 1e6;
      for(let i = 0; i < 60; i++) d.h.push({ts:ts + i*1000, a:'ion:P' + i, k:K[i % 15], ok:i % 15 < 4 ? 0 : 1, f:1});
      localStorage.setItem(n, JSON.stringify(d)); Storage.prototype.setItem = () => {};
    }, NOEGLE);
    await page.reload(); await page.evaluate(() => showTab('elev')); await page.waitForTimeout(150);
    const m = await page.evaluate(() => {
      const H = window.innerHeight, kort = t => [...document.querySelectorAll('#elevIndhold .card')].find(c => c.querySelector('h2').textContent.startsWith(t)), R = e => e.getBoundingClientRect();
      const nu = R(kort('Hvad skal du gøre nu')), pr = R(kort('Din progression')), fej = kort('Mine fejl');
      return {nu:nu.top, knap:R(document.querySelector('[onclick="LR.fortsaet()"]')).bottom, pr:pr.top, side:pr.left >= nu.right,
        omr:[...document.querySelectorAll('.lr-omr')].filter(e => R(e).bottom <= H).length, H, fejl:fej ? R(fej).width / R(document.getElementById('elevIndhold')).width : 0,
        bred:document.documentElement.scrollWidth - document.documentElement.clientWidth, linjer:[...document.querySelectorAll('.lr-omr-navn')].filter(e => R(e).height > 30).length};
    });
    t.sand(m.knap <= m.H, hvor + '»Fortsæt hvor du slap« er på skærmen (' + Math.round(m.knap) + ')');
    t.sand(m.side && Math.abs(m.pr - m.nu) < 3, hvor + 'progressionen står ved siden af »Hvad skal du gøre nu?«');
    t.sand(m.omr >= 8, hvor + 'mindst otte områder er på skærmen (' + m.omr + ')');
    t.lig([m.bred, m.linjer], [0, 0], hvor + 'intet stikker ud, og områdernes navne står på én linje');
    t.sand(m.fejl > 0.95, hvor + '»Mine fejl« bruger hele bredden');
    if(w === 1366){
      /* områderne kan foldes ud fra tastaturet, og fokus bliver, hvor det er */
      await page.focus('#lrOmr-atom'); await page.keyboard.press('Enter');
      const ud = () => page.evaluate(() => [document.getElementById('lrOmr-atom').getAttribute('aria-expanded'), document.getElementById('lrDet-atom').getClientRects().length > 0, document.activeElement.id]);
      t.lig(await ud(), ['true', true, 'lrOmr-atom'], hvor + 'Enter folder området ud');
      await page.keyboard.press('Enter'); t.lig(await ud(), ['false', false, 'lrOmr-atom'], hvor + 'Enter folder det sammen igen');
      t.sand(await page.evaluate(() => { const e = document.querySelectorAll('.lr-omr-navn')[1]; e.closest('.lr-omr').click(); e.closest('.lr-omr').click(); return e.getAttribute('aria-expanded') === e.closest('.lr-omr').nextElementSibling.style.display.replace('none', 'false').replace('block', 'true'); }), hvor + 'et klik på rækken følger samme tilstand');
      const tekst = await page.evaluate(() => document.querySelector('.lr-fortsaet span').textContent);
      t.sand(/Syrer og baser · \p{L}/u.test(tekst), hvor + 'afsnittet er nævnt (' + tekst.trim() + ')');
      await page.click('[onclick="LR.fortsaet()"]'); await page.waitForTimeout(200);
      t.lig(await page.evaluate(() => [location.hash, document.getElementById('ufp-sb-opg').getClientRects().length > 0]), ['#sb/opg', true], hvor + '»Fortsæt hvor du slap« åbner det rigtige afsnit');
    }
    A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- h log p ---------- */
  const hlogp = async (w, h) => {
    const {page, ctx, fejl} = await A.aaben(b, w, h), hvor = w + '×' + h + ', h log p: ';
    const f = await A.hlogp(page); await page.waitForTimeout(500);
    const y0 = await page.evaluate(() => document.querySelector('#phlogpHost iframe').getBoundingClientRect().top);
    const m = await f.evaluate(() => { const R = s => { const r = document.querySelector(s).getBoundingClientRect(); return {t:r.top, b:r.bottom, l:r.left, r:r.right}; };
      return {felt:R('#sc').b, tal:R('#phNoegle'), dia:R('#bigPhSvg'), valg:R('.ph-valg'), tab:R('table.cmp'), klip:[...document.querySelectorAll('.nk span,.nk')].filter(e => e.scrollWidth > e.clientWidth + 1).length}; });
    t.sand(y0 + m.felt <= h, hvor + 'alle temperaturfelter er på skærmen (' + Math.round(y0 + m.felt) + ')');
    t.sand(y0 + m.tal.b <= h * 0.6, hvor + 'nøgletallene er på skærmen (' + Math.round(y0 + m.tal.b) + ')');
    const synlig = (h - y0 - m.dia.t) / (m.dia.b - m.dia.t);
    t.sand(synlig >= 0.5, hvor + 'mindst halvdelen af diagrammet er på skærmen med det samme (' + Math.round(100 * synlig) + ' %)');
    t.sand(m.dia.b - m.tal.t <= h, hvor + 'nøgletal og diagram kan ses på én gang');
    t.sand(m.tab.l >= m.valg.r, hvor + 'tabellen står i diagrammets spalte');
    t.lig(m.klip, 0, hvor + 'nøgletallene er ikke klippet');
    if(w === 1536){
      /* tallene er tabellens egne, også med kompressordata, veksler og et temperatursæt uden for området */
      const ens = () => f.evaluate(() => {
        const raek = re => [...document.querySelectorAll('#cmpBody tr:not(.sec)')].find(r => re.test(r.cells[0].textContent.replace(/\u00ad/g, '')));
        const T = [/^COP/, /^Volumetrisk/, /^Specifik kuldeydelse/, /^Hotgas/, /^Trykforhold/].map(raek).map(r => [1, 2].map(i => r.cells[i].textContent + (r.cells[i].classList.contains('win') ? '*' : '')));
        const N = [...document.querySelectorAll('.nk')].slice(1).map(k => [...k.querySelectorAll('b')].map(e => e.textContent + (e.classList.contains('win') ? '*' : '')));
        return [JSON.stringify(T), JSON.stringify(N), document.querySelector('.nk').textContent];
      });
      const saet = (id, v) => f.evaluate(([id, v]) => { const e = document.getElementById(id); if(e.type === 'checkbox'){ if(e.checked !== v) e.click(); } else { e.value = v; e.dispatchEvent(new Event('input', {bubbles:true})); e.dispatchEvent(new Event('change', {bubbles:true})); } }, [id, v]);
      let foer = '';
      for(const [navn, trin] of [['start', []], ['frost', [['te', '-30'], ['tc', '35']]], ['kompressordata', [['compToggle', true]]], ['veksler', [['ihxA', true]]], ['R717', [['refA', 'R717']]], ['varm CO₂', [['refA', 'R744'], ['tc', '40']]]]){
        for(const [i, v] of trin) await saet(i, v);
        const [T, N, hoved] = await ens(); t.lig(N, T, hvor + navn + ': nøgletallene er tabellens'); t.sand(N !== foer, hvor + navn + ': tallene følger valget'); foer = N;
        if(navn === 'R717') t.sand(/R717/.test(hoved) && await f.evaluate(() => { const R = s => document.querySelector(s).getBoundingClientRect(); return R('#twoStagePanel').top >= R('.ph-dia').bottom && R('table.cmp').top >= R('#twoStagePanel').bottom; }), hvor + 'to-trins anlægget står mellem diagrammet og tabellen');
        if(navn === 'varm CO₂'){
          const note = await f.evaluate(() => (document.querySelector('.ph-noegle .note') || {textContent:''}).textContent);
          t.sand(/over den kritiske temperatur/.test(note) && /nedenfor/.test(note) && !/ingen gyldig/.test(note), hvor + 'beskeden om CO₂ står ved tallene, én gang (' + note.slice(0, 60) + ')');
        }
      }
    }
    A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- Fasediagrammer ---------- */
  const fase = async (w, h) => {
    const {page, ctx, fejl} = await A.aaben(b, w, h), hvor = w + '×' + h + ', Fasediagrammer: ';
    await A.vis(page, ['fase', null]); await page.waitForTimeout(250);
    const m = await page.evaluate(() => { const R = e => e.getBoundingClientRect(), K = [...document.querySelectorAll('#view-fase > .card')].map(R), d = R(document.querySelector('.fase-svg')), o = R(document.querySelector('.fase-kort h2')), v = R(document.getElementById('faseStofRk'));
      return {luft:K.slice(1).map((k, i) => Math.round(k.top - K[i].bottom)), synlig:(window.innerHeight - d.top) / d.height, dia:d.top, over:v.bottom > d.top || (v.left < o.left + 230)}; });
    t.sand(m.luft.length === 2 && m.luft.every(x => x >= 12), hvor + 'der er luft mellem kortene (' + m.luft + ')');
    t.sand(m.synlig >= 0.75, hvor + 'mindst tre fjerdedele af diagrammet er på skærmen (' + Math.round(100 * m.synlig) + ' %)');
    t.sand(!m.over, hvor + 'stofferne kan vælges ved siden af overskriften');
    A.ingenFejl(t, fejl); await ctx.close();
  };

  await Promise.all(SKAERME.flatMap(s => [elev(...s), hlogp(...s), fase(...s)]));

  /* de smalleste computerskærme: nøgletallenes navne støder ikke sammen */
  await Promise.all([1180, 1280].map(async w => {
    const {page, ctx} = await A.aaben(b, w, 640), f = await A.hlogp(page); await page.waitForTimeout(400);
    t.lig(await f.evaluate(() => [...document.querySelectorAll('.nk span,.nk')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent)), [], w + ' px, h log p: nøgletallene er ikke klippet');
    await ctx.close();
  }));

  /* telefonen: nøgletallene er kun til computeren, og intet stikker ud */
  const {page, ctx} = await A.aaben(b, 390, 800);
  const f = await A.hlogp(page); await page.waitForTimeout(400);
  t.lig(await f.evaluate(() => [document.getElementById('phNoegle').getClientRects().length, Math.max(0, document.documentElement.scrollWidth - innerWidth)]), [0, 0], '390 px, h log p: ingen nøgletal og intet, der stikker ud');
  await ctx.close(); await b.close(); t.slut();
})();
