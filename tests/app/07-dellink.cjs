/* »Del link« i h log p: den, der åbner linket, ser det samme som afsenderen — og et skævt link vælter ikke siden. */
const A = require('./app.cjs');
const http = require('http'), fs = require('fs');

/* det, eleven kan se: valgene, tabellen og tegningerne */
const SER = () => {
  const u = {};
  document.querySelectorAll('input,select').forEach(e => u[e.id] = e.type === 'checkbox' ? e.checked : e.value);
  ['bigPhSvg', 'twoStageSvg', 'twoStageCalc', 'boosterSvg', 'boosterCalc', 'cmpBody'].forEach(id => { const e = document.getElementById(id); u[id] = e.getClientRects().length ? e.outerHTML.replace(/ class=""/g, '') : 'skjult'; });
  return u;
};
/* opstillinger: [felter, afkrydsninger] */
const OPSTILLINGER = [
  [{}, []],
  [{refA:'R717', refB:'R290', te:-25, tc:35}, ['twoStageToggle']],
  [{refA:'R744', refB:'R404A', te:-30, tc:25, sh:8}, ['boosterToggle']],
  [{refA:'R32', refB:'R22', te:-5, tc:50, sh:12, sc:4, ihxSH:18}, ['ihxA', 'compToggle']],
  [{refA:'R600a', refB:'R134a', te:0, tc:45}, ['tempToggle', 'dhToggle']],
  [{refA:'R449A', refB:'R1270', te:-35, tc:40, sc:6}, ['ihxB', 'compToggle', 'twoStageToggle', 'boosterToggle']]
];

(async () => {
  const t = A.test('07 del link');
  const html = fs.readFileSync(A.FIL);
  const srv = http.createServer((q, s) => { s.setHeader('content-type', 'text/html; charset=utf-8'); s.end(html); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const ROD = 'http://127.0.0.1:' + srv.address().port + '/Kemi-l-ringsunivers/';
  const b = await A.browser(), fejl = [];
  /* rammen er klar, når linkets valg er sat, og tabellen står der */
  const aabn = async url => { const x = await A.aaben(b, 1366, 768, {url}); fejl.push(x.fejl); return x; };
  const ramme = async page => { const f = await A.hlogp(page); await page.waitForTimeout(150); return f; };
  const link = f => f.evaluate(async () => {
    let u = ''; Object.defineProperty(navigator, 'clipboard', {value:{writeText:async x => { u = x; }}, configurable:true});
    document.getElementById('shareBtn').click(); await 0; return u; });

  await Promise.all(OPSTILLINGER.map(async ([felter, kryds], nr) => {
    const hvor = 'opstilling ' + (nr + 1), a = await aabn(ROD), fa = await ramme(a.page);
    const findes = await fa.evaluate(([felter, kryds]) => {
      const saet = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input', {bubbles:true})); return e.value === String(v) ? null : id; };
      const f = Object.entries(felter).map(([id, v]) => saet(id, v)).filter(Boolean);
      kryds.forEach(id => document.getElementById(id).click());
      return f;
    }, [felter, kryds]);
    t.lig(findes, [], hvor + ': felter, der ikke tager imod testens tal');
    const url = await link(fa);
    if(!t.sand(url.startsWith(ROD + '#hlogp?'), `${hvor}: linket er »${url}«`)) return;
    const m = await aabn(url);
    await m.page.waitForSelector('#phlogpHost iframe');
    t.sand(await m.page.isVisible('#view-phlogp'), hvor + ': linket åbner ikke h log p');
    const [x, y] = [await fa.evaluate(SER), await (await ramme(m.page)).evaluate(SER)];
    t.lig(Object.keys(x).filter(k => x[k] !== y[k]), [], hvor + ': modtageren ser noget andet i');
    await a.ctx.close(); await m.ctx.close();
  }));

  await Promise.all(['#hlogp?refA=R999&refB=R290&te=0', '#hlogp?', '#hlogp?refA=R290&refB=R32&te=%3Cimg%20src=x%3E&tc=abc&bREC=9999', '#noget'].map(async h => {
    const p = await aabn(ROD + h);
    const f = await ramme(p.page);
    t.sand(await f.evaluate(() => !document.querySelector('img') && document.querySelectorAll('#bigPhSvg *').length > 30 && document.getElementById('te').value !== '' && isFinite(document.getElementById('te').value)), 'skævt link ' + h + ' vælter diagrammet');
    await p.ctx.close();
  }));

  /* åbnet som fil på computeren peger linket på den udgivne side */
  const p = await aabn(A.SIDE);
  t.lig(await link(await ramme(p.page)), 'https://madschristianw-bot.github.io/Kemi-l-ringsunivers/#hlogp?refA=R290&refB=R404A&te=-10&tc=40', 'linket, når appen er åbnet som fil');

  A.ingenFejl(t, fejl.flat());
  await b.close(); srv.close();
  t.slut();
})();
