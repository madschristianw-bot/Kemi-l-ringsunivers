/* Alle faner og afsnit på to computerskærme og en telefon: der er indhold, ingen regnefejl i teksten,
   ingen vandret rulning og ingen netkald. Og menuen fører derhen, den skal. */
const A = require('./app.cjs');

(async () => {
  const t = A.test('02 faner');
  const b = await A.browser();

  await Promise.all([[1366, 768], [1920, 1080], [390, 844]].map(async ([w, h]) => {
    const {page, fejl, net} = await A.aaben(b, w, h);
    const alle = await A.faner(page);
    t.sand(alle.length >= 45, `${w} px: fandt kun ${alle.length} faner og afsnit`);
    for(const x of alle){
      const hvor = `${A.navn(x)} (${w} px)`;
      if(x[0] === 'phlogp') await A.hlogp(page); else await A.vis(page, x);
      await page.waitForTimeout(120);
      const r = await page.evaluate(([f, k]) => {
        const v = document.getElementById(k ? 'ufp-' + f + '-' + k : 'view-' + f);
        /* en farve eller markør, som ligger i en tegning på en skjult side, bliver ikke vist: tegningen står uden farve */
        const farver = new Set();
        v.querySelectorAll('svg *').forEach(e => { if(e.getClientRects().length) for(const at of ['fill', 'stroke', 'filter', 'clip-path', 'mask', 'marker-end', 'marker-start', 'style']){
          const m = /url\(["']?#([^"')]+)/.exec(e.getAttribute(at) || ''), d = m && document.getElementById(m[1]);
          if(m && (!d || !d.closest('svg').getClientRects().length)) farver.add(m[1]);
        } });
        return {farver:[...farver], tekst:v.innerText, bred:document.documentElement.scrollWidth - window.innerWidth, hoej:v.offsetHeight};
      }, x);
      t.sand(r.hoej > 80 && (x[0] === 'phlogp' || r.tekst.trim().length > 40), `${hvor} er tom`);
      const d = A.DAARLIG.exec(r.tekst);
      t.sand(!d, `${hvor}: »${d && r.tekst.slice(Math.max(0, d.index - 40), d.index + 30).replace(/\s+/g, ' ')}«`);
      t.sand(r.bred <= 0, `${hvor} er ${r.bred} px for bred`);
      t.lig(r.farver, [], `${hvor}: farver i tegningen, som ikke kan findes`);
    }
    const f = await A.hlogp(page);
    const r = await f.evaluate(() => ({tekst:document.body.innerText, bred:document.documentElement.scrollWidth - window.innerWidth}));
    t.sand(r.tekst.length > 500 && !A.DAARLIG.test(r.tekst), `h log p (${w} px): tom eller regnefejl i teksten`);
    t.sand(r.bred <= 0, `h log p (${w} px) er ${r.bred} px for bred i sin ramme`);
    t.lig(net, [], `netkald (${w} px)`);
    A.ingenFejl(t, fejl, w + ' px');
  }));

  /* menuen med rigtige klik */
  const {page, fejl} = await A.aaben(b, 1366, 768);
  const spor = await page.$$eval('[onclick^="visSpor("]', l => l.map(e => e.getAttribute('onclick')));
  t.lig(spor.length, 4, 'antal spor i menuen');
  const besoegt = new Set();
  for(const s of spor){
    await page.click(`[onclick="${s}"]`);
    const tabs = await page.$$eval('[id^="tab-"]', l => l.filter(e => e.offsetParent).map(e => e.id.slice(4)));
    for(const n of tabs){
      await page.click('#tab-' + n);
      besoegt.add(n);
      t.sand(await page.isVisible('#view-' + n), `menupunktet ${n} viser ikke sin fane`);
      for(const k of await page.$$eval(`[id^="ufk-${n}-"]`, l => l.filter(e => e.offsetParent).map(e => e.id.slice(4)))){
        await page.click('#ufk-' + k);
        t.sand(await page.isVisible('#ufp-' + k), `afsnitsknappen ${k} viser ikke sit afsnit`);
      }
    }
  }
  const uden = (await A.faner(page)).map(x => x[0]).filter(f => !besoegt.has(f));
  t.lig(uden, [], 'faner, man ikke kan nå fra menuen');
  A.ingenFejl(t, fejl, 'menuen');
  await b.close();
  t.slut();
})();
