/* Appen på en computer: browserens Tilbage og Frem, adressen, minustegn, periodisk system og unødigt arbejde. */
const A = require('./app.cjs');
const http = require('http'), fs = require('fs');

/* hvor står eleven? fane, afsnit, adresse og hvor langt nede */
const HER = () => {
  const v = [...document.querySelectorAll('[id^="view-"]')].filter(e => e.getClientRects().length).map(e => e.id.slice(5));
  const p = [...document.querySelectorAll('[id^="ufp-"]')].filter(e => e.getClientRects().length).map(e => e.id.slice(4));
  return {fane:v.join(), afsnit:p.join(), hash:location.hash, y:Math.round(scrollY)};
};

(async () => {
  const t = A.test('09 computer');
  const html = fs.readFileSync(A.FIL);
  const srv = http.createServer((q, s) => { s.setHeader('content-type', 'text/html; charset=utf-8'); s.end(html); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const ROD = 'http://127.0.0.1:' + srv.address().port + '/';
  const b = await A.browser(), fejl = [];
  const aabn = async (url, w, h) => { const x = await A.aaben(b, w || 1366, h || 768, {url}); fejl.push(x.fejl); return x; };
  const er = async (page, fane, afsnit, hash, hvor) => {
    await page.waitForTimeout(60);
    const x = await page.evaluate(HER);
    t.lig([x.fane, x.afsnit, x.hash], [fane, afsnit, hash], hvor);
    return x;
  };

  await Promise.all([ROD, A.SIDE].map(async url => {
    const hvor = url === ROD ? 'på nettet' : 'som fil', {page, ctx} = await aabn(url);
    const start = await page.evaluate(() => history.length);
    await page.click('#spor-kemi');
    await er(page, 'build', 'build-byg', '#build/byg', hvor + ': sporet Kemi');
    await page.click('#tab-sb'); await page.click('#ufk-sb-stof');
    await page.evaluate(() => { scrollTo(0, 200); document.getElementById('spor-koel').click(); });
    await er(page, 'fridge', 'fridge-vaelg', '#fridge/vaelg', hvor + ': sporet Køleteknik');
    await page.click('#tab-fridge');                                   // samme sted igen er ikke et skridt
    t.lig(await page.evaluate(() => history.length) - start, 4, hvor + ': antal skridt i historikken');
    await page.goBack();
    const x = await er(page, 'sb', 'sb-stof', '#sb/stof', hvor + ': Tilbage');
    t.lig(x.y, 200, hvor + ': Tilbage lander samme sted på siden');
    t.sand(await page.evaluate(() => document.getElementById('tab-sb').classList.contains('active') && document.getElementById('spor-kemi').classList.contains('on')), hvor + ': menuen følger med tilbage');
    await page.goBack(); await er(page, 'sb', 'sb-ph', '#sb/ph', hvor + ': Tilbage et afsnit');
    await page.goForward(); await er(page, 'sb', 'sb-stof', '#sb/stof', hvor + ': Frem');
    await page.goBack(); await page.goBack(); await page.goBack();
    await er(page, 'elev', '', '', hvor + ': helt tilbage til start');
    t.lig(await page.evaluate(() => history.length) - start, 4, hvor + ': Tilbage laver ikke nye skridt');
    /* ét kald, der skifter både fane og afsnit, er ét skridt */
    await A.vis(page, ['gw', 'nyt']); await er(page, 'gw', 'gw-nyt', '#gw/nyt', hvor + ': genvej til et afsnit');
    await page.goBack(); await er(page, 'elev', '', '', hvor + ': ét skridt tilbage fra genvejen');
    await page.goForward(); await page.waitForTimeout(120);
    await page.evaluate(() => scrollTo(0, 180)); await page.waitForTimeout(350);
    await page.reload(); await page.waitForTimeout(150);
    t.lig((await er(page, 'gw', 'gw-nyt', '#gw/nyt', hvor + ': genindlæst')).y, 180, hvor + ': genindlæst samme sted på siden');
    await page.goBack(); await er(page, 'elev', '', '', hvor + ': Tilbage efter genindlæsning');
    await ctx.close();
  }));

  /* links direkte til et afsnit — og skæve links */
  await Promise.all([
    ['#gw/nyt', 'gw', 'gw-nyt', '#gw/nyt'], ['#ptable', 'ptable', '', '#ptable'], ['#fridge', 'fridge', 'fridge-vaelg', '#fridge/vaelg'],
    ['#gw/findesikke', 'gw', null, null], ['#noget', 'elev', '', ''], ['#constructor', 'elev', '', ''], ['#cycle', 'elev', '', ''], ['#gw/<b>', 'elev', '', '']
  ].map(async ([h, fane, afsnit, hash]) => {
    const {page, ctx} = await aabn(ROD + h);
    await page.waitForTimeout(80);
    const x = await page.evaluate(HER);
    t.lig(x.fane, fane, 'linket ' + h + ' åbner fanen');
    if(afsnit !== null) t.lig([x.afsnit, x.hash], [afsnit, hash], 'linket ' + h + ' åbner afsnittet');
    else t.sand(/^gw-/.test(x.afsnit), 'linket ' + h + ' åbner et afsnit, der findes');
    if(h === '#ptable'){                                               // adressen rettes i hånden
      await page.evaluate(() => { location.hash = '#sb/opg'; }); await er(page, 'sb', 'sb-opg', '#sb/opg', 'rettet adresse');
      await page.goBack(); await er(page, 'ptable', '', '#ptable', 'Tilbage efter rettet adresse');
    }
    await ctx.close();
  }));

  /* et delt h log p-link: videre og tilbage igen, uden at elevens egne ændringer nulstilles */
  {
    const {page, ctx} = await aabn(ROD + '#hlogp?refA=R717&refB=R290&te=-25&tc=35');
    let f = await A.hlogp(page);
    await f.evaluate(() => { const e = document.getElementById('te'); e.value = '-15'; e.dispatchEvent(new Event('input', {bubbles:true})); });
    await page.click('#tab-gw');
    await page.waitForTimeout(60);
    t.sand(!(await page.evaluate(() => location.hash)).startsWith('#hlogp'), 'det delte link bliver ikke hængende');
    await page.goBack(); await er(page, 'phlogp', '', '#phlogp', 'Tilbage til h log p');
    f = await A.hlogp(page);
    t.lig(await f.evaluate(() => [document.getElementById('refA').value, document.getElementById('te').value]), ['R717', '-15'], 'valgene i h log p efter Tilbage');
    await ctx.close();
  }

  /* negative tal har et rigtigt minus */
  {
    const {page, ctx} = await aabn(A.SIDE);
    for(const x of await A.faner(page)){
      await A.vis(page, x);
      t.lig(await page.evaluate(() => {
        const ud = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
        while((n = w.nextNode())){
          const e = n.parentElement;
          if(/SCRIPT|STYLE/.test(e.tagName) || !e.getClientRects().length) continue;
          const m = n.textContent.match(/(^|[\s(=:≈~<>])-\d[\d.,]*/g);
          if(m) ud.push(...m.map(s => s.trim()));
        }
        return ud;
      }), [], A.navn(x) + ': tal med bindestreg i stedet for minus');
    }
    /* olie: molekylernes form regnes én gang, ikke ved hvert skift */
    const n = await page.evaluate(() => {
      showTab('olie'); let n = 0; const org = window.olie3DMolRegn;
      window.olie3DMolRegn = function(){ n++; return org.apply(this, arguments); };
      ['visk', 'hydro', 'mol'].forEach(k => visUnderfane('olie', k)); showTab('sb'); showTab('olie');
      window.olie3DMolRegn = org; return n;
    });
    t.lig(n, 0, 'olie regner molekylerne igen, selv om intet er ændret');
    await ctx.close();
  }

  /* Stråling & drivhus: verdenskortene regnes i forvejen, mens eleven læser det første afsnit — i en baggrundstråd,
     og i browserens pauser, hvis den ikke har en. Ellers fryser siden, når »Se det ske« og »Vejen ud« åbnes */
  await Promise.all([true, false].map(async traad => {
    const {page, ctx} = await aabn(A.SIDE), hvor = traad ? 'med tråd: ' : 'uden tråd: ';
    await page.evaluate(traad => {
      window.__kort = {side:[], traad:[]};
      const org = CanvasRenderingContext2D.prototype.getImageData;
      CanvasRenderingContext2D.prototype.getImageData = function(x, y, w){ if(w >= 1600) __kort.side.push(w); return org.apply(this, arguments); };
      if(!traad){ window.Worker = undefined; return; }
      /* det samme målested inde i tråden: den melder hvert kort, og meldingen når ikke frem til appen */
      const maal = '{const P=OffscreenCanvasRenderingContext2D.prototype,o=P.getImageData;P.getImageData=function(x,y,w){if(w>=1600)postMessage({__kort:w});return o.apply(this,arguments);};}\n';
      const B = window.Blob, W = window.Worker;
      window.Blob = class extends B { constructor(d, o){ super(o && o.type === 'text/javascript' ? [maal, ...d] : d, o); } };
      window.Worker = class extends W { constructor(u){ super(u); this.addEventListener('message', e => { if(e.data.__kort){ __kort.traad.push(e.data.__kort); e.stopImmediatePropagation(); } }); } };
    }, traad);
    await page.evaluate(() => showTab('gw'));
    const klar = await page.waitForFunction(() => __kort.side.length + __kort.traad.length >= 4, null, {timeout:40000}).then(() => true, () => false);
    t.sand(klar, hvor + 'verdenskortene bliver ikke regnet i forvejen');
    await page.evaluate(() => visUnderfane('gw', 'scene')); await page.waitForTimeout(400);
    await page.evaluate(() => document.getElementById('v-ud').click()); await page.waitForTimeout(400);
    const alle = [1688, 1688, 1800, 1800];
    t.lig(await page.evaluate(() => __kort), traad ? {side:[], traad:alle} : {side:alle, traad:[]}, hvor + 'hvert verdenskort regnes præcis én gang, og det rigtige sted');
    await ctx.close();
  }));

  /* periodisk system: mærkaterne må ikke dække felterne, og elektronegativiteten bliver i sit felt */
  await Promise.all([[1280, 720], [1366, 768], [1920, 1080]].map(async ([w, h]) => {
    const {page, ctx} = await aabn(A.SIDE, w, h);
    await page.evaluate(() => showTab('ptable'));
    t.lig(await page.evaluate(() => {
      const ud = [], r = e => e.getBoundingClientRect(), felter = [...document.querySelectorAll('#ptbig .pcell:not(.empty)')];
      document.querySelectorAll('#ptbig .pt-boxlbl').forEach(m => { const a = r(m);
        felter.forEach(c => { const q = r(c); if(Math.min(a.right, q.right) - Math.max(a.left, q.left) > 1 && Math.min(a.bottom, q.bottom) - Math.max(a.top, q.top) > 1) ud.push(m.textContent + ' dækker ' + c.dataset.z); }); });
      felter.forEach(c => { const e = c.querySelector('.pc-eneg'); if(e && r(e).right > r(c).right) ud.push('elektronegativiteten stikker ud af ' + c.dataset.z); });
      return ud;
    }), [], w + ' px: periodisk system');
    await ctx.close();
  }));

  A.ingenFejl(t, fejl.flat());
  await b.close(); srv.close();
  t.slut();
})();
