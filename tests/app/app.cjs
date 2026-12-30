/* Fælles hjælpere til test af hele appen — bygger på Atomspillets lib.cjs */
const L = require('../atomspil/lib.cjs');
const fs = require('fs');

/* Tekst, som en elev aldrig må se: regnefejl og skabeloner, der ikke er fyldt ud */
const DAARLIG = /undefined|\bNaN\b|\bInfinity\b|\[object |\$\{/;

/* Samme tilfældige tal hver gang, så en fejl kan genskabes */
const FAST = () => { let x = 20270101; Math.random = () => { x = (x * 16807) % 2147483647; return x / 2147483647; }; };

/* husker, hvor siden er på vej hen, når appen eller testen ruller den. Se rolig() */
const FOELG = () => {
  window.__maal = null; const G = {scrollBy:window.scrollBy, scrollTo:window.scrollTo}, ind = Element.prototype.scrollIntoView;
  ['scrollBy', 'scrollTo'].forEach(n => { window[n] = function(p, q){ window.__maal = (n === 'scrollBy' ? scrollY : 0) + ((p !== null && typeof p === 'object' ? p.top : q) || 0); return G[n].apply(window, arguments); }; });
  /* målet findes ved at springe derhen og tilbage igen, før skærmen tegnes */
  Element.prototype.scrollIntoView = function(o){
    if(o && o.behavior === 'smooth'){ const y = scrollY; ind.call(this, Object.assign({}, o, {behavior:'instant'})); window.__maal = scrollY; G.scrollTo.call(window, {top:y, behavior:'instant'}); }
    return ind.apply(this, arguments);
  };
};

/* åbner appen med faste tilfældige tal; netkald samles, for appen skal virke uden internet */
async function aaben(b, bredde, hoejde, ekstra){
  const net = [];
  /* vinduets størrelse gælder også, når der gives andre indstillinger med i ctx */
  const r = await L.aaben(b, Object.assign({init:FAST}, ekstra, {ctx:Object.assign({viewport:{width:bredde, height:hoejde}}, ekstra && ekstra.ctx)}));
  r.page.on('request', q => { if(!/^(file|data|blob|about):/.test(q.url())) net.push(q.url()); });
  await r.page.evaluate(FOELG);
  return Object.assign(r, {net});
}

/* alle faner og deres afsnit som [fane, afsnit]. »cycle« er skjult med vilje. */
const faner = page => page.evaluate(() => {
  const ud = [];
  document.querySelectorAll('[id^="view-"]').forEach(v => {
    const f = v.id.slice(5);
    if(f === 'cycle') return;
    const k = [...v.querySelectorAll('[id^="ufp-' + f + '-"]')].map(e => e.id.slice(5 + f.length));
    (k.length ? k : [null]).forEach(x => ud.push([f, x]));
  });
  return ud;
});
const vis = (page, [f, k]) => page.evaluate(([f, k]) => { showTab(f); if(k) visUnderfane(f, k); window.scrollTo(0, 0); }, [f, k]);
const navn = ([f, k]) => k ? f + '/' + k : f;

/* h log p er en side for sig i en ramme */
async function hlogp(page){
  await page.evaluate(() => showTab('phlogp'));
  const el = await page.waitForSelector('#phlogpHost iframe');
  const f = await el.contentFrame();
  await f.waitForSelector('#cmpBody tr');
  return f;
}

/* scripts i index.html med linjenummer: {navn, linje, kode} */
function scripts(){
  const s = fs.readFileSync(L.FIL, 'utf8'), ud = [], linje = i => s.slice(0, i).split('\n').length;
  const ph = s.indexOf('id="phlogpSrc"'), re = /<script>/g;
  let m;
  while((m = re.exec(s)) && (ph < 0 || m.index < ph)){
    const e = s.indexOf('</script>', re.lastIndex);
    if(e < 0) break;
    ud.push({navn:'script ' + (ud.length + 1), linje:linje(re.lastIndex), kode:s.slice(re.lastIndex, e)});
    re.lastIndex = e;
  }
  if(ph > 0){
    const a = s.indexOf('<script>', ph) + 8, e = s.indexOf('<\\/script', a);
    ud.push({navn:'h log p', linje:linje(a), kode:s.slice(a, e)});
  }
  return {html:s, liste:ud, linje};
}

/* Et klik med musen, der hvor knappen er. page.click() må selv rulle siden, når klikket skal prøves igen,
   så den duer ikke, når det netop er rulningen, der måles. */
async function mus(page, sel){
  const r = await page.evaluate(s => { const e = document.querySelector(s), r = e.getBoundingClientRect(), x = r.left + r.width/2, y = r.top + r.height/2; return {x, y, fri:e.contains(document.elementFromPoint(x, y))}; }, sel);
  if(!r.fri) throw new Error('Knappen ' + sel + ' er dækket eller uden for skærmen');
  await page.mouse.click(r.x, r.y);
}

/* Trykker på en knap, der ruller scenen frem, og venter, til den bløde rulning er slut med scenen øverst.
   Det er browserens eget signal (scrollend), der tæller: på en langsom maskine kan rulningen stå stille
   længe uden at være færdig, og så fortsætter den midt i det næste, testen gør. */
async function rulFrem(page, knap, scene){
  await page.evaluate(s => { window.__rulSlut = null; window.__rulLyt = () => { window.__rulSlut = document.querySelector(s).getBoundingClientRect().top; }; addEventListener('scrollend', window.__rulLyt); }, scene);
  await page.click(knap);
  await page.waitForFunction(() => window.__rulSlut !== null && Math.abs(window.__rulSlut) < 1, null, {timeout:20000});
  await page.evaluate(() => removeEventListener('scrollend', window.__rulLyt));
}

/* Venter, til siden er nået hen, hvor den var på vej, og har stået stille i en tredjedel sekund. Tid alene er ikke nok:
   på en travl maskine kan rulningen være længe om at komme i gang eller gå i stå undervejs. Svarer med sidens plads. */
const rolig = page => page.evaluate(() => new Promise(faerdig => {
  const start = performance.now(); let y = scrollY, fra = start;
  const se = () => { const nu = performance.now(), bund = document.documentElement.scrollHeight - innerHeight;
    if(window.__maal != null && Math.abs(scrollY - Math.max(0, Math.min(bund, window.__maal))) < 1.5) window.__maal = null;
    if(scrollY !== y || window.__maal != null){ y = scrollY; fra = nu; }
    if(nu - fra >= 340 || nu - start > 8000){ window.__maal = null; faerdig(scrollY); } else requestAnimationFrame(se); };
  requestAnimationFrame(se);
}));

module.exports = Object.assign({}, L, {DAARLIG, FAST, aaben, faner, vis, navn, hlogp, scripts, mus, rulFrem, rolig});
