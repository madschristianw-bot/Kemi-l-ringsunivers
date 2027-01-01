/* Tegningerne af rigtige anlæg: »Fra installationerne«, »Når jern ruster« og »Syre i køleanlægget«.
   Eleven skal svare, før tegningen røber noget, og teksterne i tegningen må ikke dække hinanden. */
const A = require('./app.cjs');

/* tekster og bokse i en tegning, som er synlige lige nu; giver dem, der går ind over hinanden eller ud over kanten */
const sammenstoed = (page, q) => page.evaluate(q => {
  const svg = document.querySelector(q), k = svg.getBoundingClientRect(), ud = [];
  const T = [...svg.querySelectorAll('text')].filter(e => !e.closest('.ude-ion') && getComputedStyle(e).visibility === 'visible').map(e => {
    const o = e.closest('.anl-boks,.anl-pkt') || e, r = o.getBoundingClientRect(); return {o, s:e.textContent, l:r.left, r:r.right, t:r.top, b:r.bottom}; });
  T.forEach((a, i) => {
    if(a.l < k.left - 1 || a.r > k.right + 1 || a.t < k.top - 1 || a.b > k.bottom + 1) ud.push('»' + a.s + '« går ud over kanten');
    T.slice(i + 1).forEach(b => { if(a.o !== b.o && Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1.5 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 3) ud.push('»' + a.s + '« og »' + b.s + '«'); });
  });
  return ud;
}, q);

(async () => {
  const t = A.test('16 tegninger'), b = await A.browser(), fejl = [];

  const {page, fejl:f1} = await A.aaben(b, 1366, 680); fejl.push(f1);
  await A.vis(page, ['korr', 'case']);
  const antal = await page.evaluate(() => [KORR_CASE.length, UDE.length, UDE_TEGN.length, document.querySelectorAll('#korrCases button').length]);
  t.lig(antal, [5, 5, 5, 5], 'fem tilfælde med tekst, spørgsmål, tegning og knap');
  const stand = () => page.evaluate(() => {
    const vis = s => [...document.querySelectorAll('#udeTegn ' + s)].some(e => getComputedStyle(e).visibility === 'visible' && +getComputedStyle(e).opacity > .5);
    return {trin:document.querySelector('#udeTegn svg').dataset.trin, sker:vis('.u1'), loest:vis('.u2'), efter:document.getElementById('udeEfter').getClientRects().length > 0,
      alt:document.querySelector('#udeTegn svg').getAttribute('aria-label'), bund:Math.round(document.getElementById('udeSpm').getBoundingClientRect().bottom), svgBund:Math.round(document.querySelector('#udeTegn svg').getBoundingClientRect().bottom)};
  });
  for(let i = 0; i < 5; i++){
    await page.click(`#korrCases button:nth-child(${i + 1})`);
    const navn = await page.evaluate(i => KORR_CASE[i].navn, i);
    const data = await page.evaluate(i => ({rigtige:UDE[i].svar.filter(s => s.ok).length, ok:UDE[i].svar.findIndex(s => s.ok), antal:UDE[i].svar.length}), i);
    t.lig(data.rigtige, 1, navn + ': ét rigtigt svar');
    let s = await stand();
    t.sand(s.trin === '0' && !s.sker && !s.loest && !s.efter, navn + ': tegningen røber ikke svaret på forhånd');
    t.sand(!/tærer|ANODE|KATODE/.test(await page.evaluate(() => [...document.querySelectorAll('#udeTegn text')].filter(e => getComputedStyle(e).visibility === 'visible').map(e => e.textContent).join(' '))), navn + ': ingen synlig tekst siger, hvad der tærer');
    t.lig(await sammenstoed(page, '#udeTegn svg'), [], navn + ', før svaret: tekster i tegningen');
    t.sand(s.svgBund <= 680 && s.bund <= 680, navn + ': tegning og spørgsmål er på skærmen samtidig (' + s.svgBund + ', ' + s.bund + ')');

    /* forkert svar først: eget svar forklares, det rigtige vises, og fokus bliver på knappen */
    const forkert = (data.ok + 1) % data.antal;
    await page.focus(`#udeGaet .gaet-svar button:nth-child(${forkert + 1})`); await page.keyboard.press('Enter'); await page.waitForTimeout(550);
    s = await stand();
    t.sand(s.trin === '1' && s.sker && !s.loest && s.efter, navn + ': efter svaret viser tegningen, hvad der sker');
    const svar = await page.evaluate(() => ({fokus:[...document.querySelectorAll('#udeGaet .gaet-svar button')].indexOf(document.activeElement), facit:[...document.querySelectorAll('#udeGaet .gaet-svar button')].findIndex(b => b.classList.contains('facit')), fb:document.getElementById('udeFb').textContent}));
    t.lig([svar.fokus, svar.facit], [forkert, data.ok], navn + ': fokus bliver på svaret, og det rigtige er markeret');
    t.sand(svar.fb.length > 30, navn + ': det forkerte svar bliver forklaret');
    t.lig(await sammenstoed(page, '#udeTegn svg'), [], navn + ', det sker: tekster i tegningen');
    t.sand(await page.evaluate(() => document.querySelectorAll('#udeTegn .u1 .ude-el').length) > 0, navn + ': elektronerne er tegnet');

    await page.click('.ude-trin button:nth-child(2)'); await page.waitForTimeout(550);
    const s2 = await stand();
    t.sand(s2.trin === '2' && s2.loest && !s2.sker, navn + ': løsningen vises');
    t.sand(new Set([await page.evaluate(i => UDE[i].alt[0], i), s.alt, s2.alt]).size === 3, navn + ': hvert trin har sin egen beskrivelse til skærmlæsere');
    t.lig(await sammenstoed(page, '#udeTegn svg'), [], navn + ', løsningen: tekster i tegningen');

    await page.click('#udeEfter .gaet-igen');
    s = await stand(); t.sand(s.trin === '0' && !s.efter, navn + ': »Svar igen« begynder forfra');
    await page.click(`#udeGaet .gaet-svar button:nth-child(${data.ok + 1})`);
    t.sand(await page.evaluate(i => document.querySelectorAll('#korrCases button')[i].classList.contains('done') && document.getElementById('udeGaet').classList.contains('rigtig'), i), navn + ': rigtigt svar giver grøn markering');
  }
  /* anoden i tegningen er det uædleste metal i spændingsrækken */
  const anode = await page.evaluate(() => KORR_CASE.map((c, i) => { const E = s => SPAEND.find(m => m.s === s).E, a = E(c.a) < E(c.b) ? c.a : c.b;
    return [a, (UDE_TEGN[i]().match(/>(Fe|Zn|Al)<tspan dy/) || [])[1]]; }));
  anode.forEach(([a, tegnet], i) => t.lig(tegnet, a, `tilfælde ${i + 1}: metal-ionen i tegningen er anodens`));
  /* knappen til modellen tager de samme to metaller med */
  await page.click('#korrCases button:nth-child(3)'); await page.click('#udeEfter .btn'); await page.waitForTimeout(100);
  t.lig(await page.evaluate(() => [korrA, korrB, document.getElementById('ufp-korr-par').getClientRects().length > 0]), ['Al', 'Cu', true], '»Se de to metaller i modellen« åbner modellen med aluminium og kobber');

  /* når jern ruster: forsøget først, så dråben */
  await A.vis(page, ['korr', 'rust']);
  const R = '#rustTegn svg', synlig = k => page.evaluate(k => [...document.querySelectorAll('#rustTegn .' + k)].some(e => getComputedStyle(e).visibility === 'visible'), k);
  t.sand(!(await synlig('r1')) && !(await page.isVisible('#rustEfter')), 'tre søm: tegningen røber ikke svaret på forhånd');
  t.lig(await sammenstoed(page, R), [], 'tre søm, før svaret: tekster i tegningen');
  await page.focus('#rustGaet .gaet-svar button'); await page.keyboard.press('Enter'); await page.waitForTimeout(550);
  t.lig(await page.evaluate(() => { const B = [...document.querySelectorAll('#rustGaet .gaet-svar button')]; return [B.indexOf(document.activeElement), B.find(b => b.classList.contains('facit')).textContent]; }), [0, 'Kun i C'], 'tre søm: fokus bliver på svaret, og det rigtige er markeret');
  t.sand(await synlig('r1') && await page.isVisible('#rustEfter'), 'tre søm: rusten og forklaringen vises efter svaret');
  t.lig(await sammenstoed(page, R), [], 'tre søm, efter svaret: tekster i tegningen');
  await page.click('#rustEfter .btn');
  /* atomer og ladninger skal gå op i alle fire skemaer */
  const skema = await page.evaluate(() => [...document.querySelectorAll('#rustTrin button')].map(b => b.lastChild.textContent));
  t.lig(skema.length, 4, 'fire trin i dråben');
  skema.forEach(s => {
    const side = x => { const n = {}, ned = c => '₀₁₂₃₄₅₆₇₈₉'.indexOf(c), op = c => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c);
      x.split(' + ').forEach(l => { const m = /^(\d*)(.*?)([⁰¹²³⁴-⁹]*)([⁺⁻]?)$/.exec(l.trim()), k = +(m[1] || 1);
        if(m[4]) n.q = (n.q || 0) + k * (m[4] === '⁺' ? 1 : -1) * ([...m[3]].reduce((a, c) => a * 10 + op(c), 0) || 1);
        if(m[2] !== 'e') for(const a of m[2].replace(/[()]/g, '').matchAll(/([A-Z][a-z]?)([₀-₉]*)/g)) n[a[1]] = (n[a[1]] || 0) + k * ([...a[2]].reduce((v, c) => v * 10 + ned(c), 0) || 1); });
      return JSON.stringify(Object.entries(n).filter(x => x[1]).sort()); };
    const [v, h] = s.split(' → '); t.lig(side(v), side(h), 'rust: ' + s + ' er afstemt');
  });
  for(let i = 0; i < 4; i++){
    await page.click(`#rustTrin li:nth-child(${i + 1}) button`); await page.waitForTimeout(550);
    const lag = []; for(const k of ['r2', 'r3', 'r4']) lag.push(await synlig(k));
    t.lig(lag, [i >= 1, i >= 2, i >= 3], `dråben, trin ${i + 1}: tegningen viser det, der er sket indtil nu`);
    t.lig(await page.evaluate(() => [...document.querySelectorAll('#rustTrin li p')].map(p => p.getClientRects().length > 0)), [0, 1, 2, 3].map(n => n === i), `dråben, trin ${i + 1}: kun ét trin er foldet ud`);
    t.lig(await sammenstoed(page, R), [], `dråben, trin ${i + 1}: tekster i tegningen`);
    const bund = await page.evaluate(() => Math.round(Math.max(document.querySelector('#rustTegn svg').getBoundingClientRect().bottom, document.getElementById('rustTrin').getBoundingClientRect().bottom)));
    t.sand(bund <= 680, `dråben, trin ${i + 1}: tegning og tekst er på skærmen samtidig (${bund})`);
  }

  /* syre i køleanlægget */
  await A.vis(page, ['sb', 'anlaeg']);
  for(let i = 0; i < 4; i++){
    if(i % 2) await page.click(`#anlTegn .anl-pkt[data-n="${i + 1}"]`); else await page.click(`#anlSteder li:nth-child(${i + 1}) button`);
    await page.waitForTimeout(100); await page.waitForFunction(() => !document.getElementById('anlTegn').getAnimations({subtree:true}).some(a => a.playState === 'running'), null, {timeout:5000}).catch(() => {});   // boksene toner ind og ud
    const s = await page.evaluate(() => ({li:[...document.querySelectorAll('#anlSteder li')].map(l => l.querySelector('p').getClientRects().length > 0), pkt:[...document.querySelectorAll('#anlTegn .anl-pkt')].map(e => e.classList.contains('on')),
      boks:[...document.querySelectorAll('#anlTegn .anl-boks')].map(e => getComputedStyle(e).visibility === 'visible'), aria:[...document.querySelectorAll('#anlSteder button')].map(b => b.getAttribute('aria-expanded') === 'true'),
      bund:Math.round(Math.max(document.querySelector('#anlTegn svg').getBoundingClientRect().bottom, document.getElementById('anlSteder').getBoundingClientRect().bottom))}));
    const kun = [0, 1, 2, 3].map(n => n === i);
    t.lig([s.li, s.pkt, s.boks, s.aria], [kun, kun, kun, kun], `køleanlægget, sted ${i + 1}: tekst, nummer og boks følges ad`);
    t.sand(s.bund <= 680, `køleanlægget, sted ${i + 1}: tegning og tekst er på skærmen samtidig (${s.bund})`);
    t.lig(await sammenstoed(page, '#anlTegn svg'), [], `køleanlægget, sted ${i + 1}: tekster i tegningen`);
  }

  /* i ro: intet bevæger sig, men elektronerne står stadig fordelt */
  const ro = await A.aaben(b, 1366, 768, {ctx:{viewport:{width:1366, height:768}, reducedMotion:'reduce'}}); fejl.push(ro.fejl);
  await A.vis(ro.page, ['korr', 'case']); await ro.page.click('#udeGaet .gaet-svar button'); await ro.page.waitForTimeout(100);
  const e = await ro.page.evaluate(() => [...document.querySelectorAll('#udeTegn .u1 .ude-el')].map(x => { const r = x.getBoundingClientRect(); return [getComputedStyle(x).animationName, Math.round(r.left) + ',' + Math.round(r.top)]; }));
  t.sand(e.every(x => x[0] === 'none') && new Set(e.map(x => x[1])).size === e.length, 'med »reducer bevægelse« står elektronerne stille og hver for sig');

  /* telefon: under hinanden og ikke bredere end skærmen */
  const tlf = await A.aaben(b, 390, 800); fejl.push(tlf.fejl);
  for(const s of [['korr', 'case'], ['korr', 'rust'], ['sb', 'anlaeg']]){
    await A.vis(tlf.page, s);
    t.sand(await tlf.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'telefon: ' + A.navn(s) + ' er ikke bredere end skærmen');
  }
  A.ingenFejl(t, fejl.flat());
  await b.close(); t.slut();
})();
