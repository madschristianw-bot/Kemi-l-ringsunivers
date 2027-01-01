/* Udtrykket: én skrift, der ligger i filen, ikoner i stedet for emojier, guld kun hvor det betyder noget, og en forside, der viser hele appen. */
const A = require('./app.cjs'), fs = require('fs');

/* alt det, der står på siden lige nu: teksten, og det, der er tegnet på et lærred */
const OPTAG = () => { window.__tegn = new Set(); window.__skrift = new Set(); const P = CanvasRenderingContext2D.prototype, f = P.fillText;
  P.fillText = function(s){ for(const c of String(s)) __tegn.add(c); if(String(s).trim()) __skrift.add(this.font.replace(/^.*?px /, '')); return f.apply(this, arguments); }; };
const SIDEN = () => { const ud = {emoji:[], skrift:[], versal:[]}, w = document.createTreeWalker(document.body, 4); let n;
  while((n = w.nextNode())){ const p = n.parentElement, t = n.data.trim(); if(!t || /^(SCRIPT|STYLE|OPTION)$/.test(p.tagName) || !p.getClientRects().length) continue;
    const s = getComputedStyle(p); if(/\p{Emoji_Presentation}|\u{FE0F}/u.test(t)) ud.emoji.push(t.slice(0, 30)); if(!/^"?Koelekemi Sans/.test(s.fontFamily)) ud.skrift.push(t.slice(0, 20) + ' ' + s.fontFamily.slice(0, 30)); if(s.textTransform === 'uppercase') ud.versal.push(t.slice(0, 30)); }
  for(const k in ud) ud[k] = [...new Set(ud[k])]; return ud; };

(async () => {
  const t = A.test('35 udtryk'), b = await A.browser(), html = fs.readFileSync(A.FIL || process.env.KEMI_FIL || require('path').join(__dirname, '../../index.html'), 'utf8');

  /* ---------- filen: skriften og ikonerne følger med, og licenserne står der ---------- */
  t.lig((html.match(/'d09GMg[A-Za-z0-9+\/=]{20000,}'/g) || []).length, 2, 'skriften ligger i filen, lige og kursiv');
  /* læst først bagefter nåede menuen og tegningerne at bruge en anden skrift på en langsom maskine */
  { const c = await b.newContext(), p = await c.newPage(); await p.addInitScript(() => new MutationObserver((_, o) => { if(document.body){ window.__foerst = [...document.fonts].map(f => f.style + ' ' + f.status); o.disconnect(); } }).observe(document, {childList:true, subtree:true}));
    await p.goto(A.SIDE); t.lig(await p.evaluate(() => window.__foerst), ['normal loaded', 'italic loaded'], 'skriften er klar, før siden bliver tegnet'); await c.close(); }
  t.sand(!/url\((?!data:|#|["']?data:|["']?#)/.test(html.slice(0, html.indexOf('</head>'))), 'ingen skrift eller billede hentes fra nettet');
  t.sand(/SIL Open Font License 1\.1/.test(html) && /Copyright © 2017 IBM Corp\./.test(html) && /ISC License, Copyright \(c\) 2026 Lucide/.test(html), 'licenserne for skrift og ikoner står i filen');

  const {page, ctx, fejl} = await A.aaben(b, 1366, 768); await page.evaluate(OPTAG);
  t.lig(await page.evaluate(() => [...document.querySelectorAll('use')].map(u => u.getAttribute('href')).filter(h => !document.querySelector(h))), [], 'alle ikoner findes');

  /* ---------- alle faner: samme skrift, ingen emojier, ingen små versaler ---------- */
  const faner = await A.faner(page); t.sand(faner.length > 80, 'antal afsnit: ' + faner.length);
  for(const f of faner){ await A.vis(page, f); const r = await page.evaluate(SIDEN);
    t.lig(r.emoji, [], A.navn(f) + ': emojier'); t.lig(r.skrift, [], A.navn(f) + ': tekst i en anden skrift'); t.lig(r.versal, [], A.navn(f) + ': tekst, der bliver lavet om til versaler'); }
  t.lig(await page.evaluate(() => [...__skrift].filter(s => !/^"?Koelekemi Sans/.test(s))), [], 'tegningerne bruger den samme skrift');

  /* på en telefon er knapperne skrevet med den samme skrift */
  { const o = await A.aaben(b, 390, 844); for(const f of [['elev', null], ['quiz', null], ['build', 'byg']]){ await A.vis(o.page, f); const r = await o.page.evaluate(SIDEN); t.lig([r.emoji, r.skrift], [[], []], 'telefon, ' + A.navn(f) + ': én skrift og ingen emojier'); } await o.ctx.close(); }

  /* Cl og Al kan ikke forveksles med CI og AI, og ladningerne er med i skriften */
  const bred = await page.evaluate(() => { const c = document.createElement('canvas').getContext('2d'), m = (s, f) => { c.font = '100px ' + f; return c.measureText(s).width; }, K = '"Koelekemi Sans",monospace', M = 'monospace';
    return {il:Math.abs(m('I', K) - m('l', K)), uden:[...'⁺⁻₊₋⇌▶⏸↺✓✗★²⁺₂Δλη°·−–'].filter(z => Math.abs(m(z, K) - m(z, M)) < .01 && Math.abs(m(z, K) - m('H', M)) < .01)}; });
  t.sand(bred.il > 5, 'stort I og lille l er forskellige (' + bred.il.toFixed(1) + ')'); t.lig(bred.uden, [], 'kemiens tegn er med i skriften');

  /* ---------- tre menulag, ét fyldt guldpunkt ---------- */
  await A.vis(page, ['lod', 'maal']);
  t.lig(await page.evaluate(() => { const g = e => getComputedStyle(e).backgroundColor === 'rgb(241, 199, 94)'; return [...document.querySelectorAll('.nv-spor-knap,.tab,.uf-knap,.uf-nr')].filter(e => e.getClientRects().length && g(e)).map(e => e.className); }), ['uf-nr'], 'kun afsnittets nummer er fyldt med guld i menuen');
  for(const [w, h] of [[1180, 680], [1200, 680], [1366, 680], [1920, 950]]){ const o = await A.aaben(b, w, h); await A.vis(o.page, ['lod', 'maal']);
    const r = await o.page.evaluate(() => ({bund:document.getElementById('faneraekke').getBoundingClientRect().bottom, bred:document.documentElement.scrollWidth - innerWidth, luft:Math.round(document.getElementById('faneraekke').getBoundingClientRect().right - Math.max(...[...document.querySelectorAll('#faneraekke .tab')].map(e => e.getBoundingClientRect().right))), hjaelp:[...document.querySelectorAll('.nv-top button')].filter(e => e.scrollWidth > e.clientWidth + 1).length}));
    t.sand(r.bund <= 96 && r.bred <= 0 && !r.hjaelp && r.luft >= 20, w + ': topbjælken er lav (' + Math.round(r.bund) + ' px), og fanerne kan være der, også hvis teksten bliver lidt bredere (' + r.luft + ' px luft)'); await o.ctx.close(); }

  /* ---------- forsiden: alle faner kan nås, også uden navn ---------- */
  await A.vis(page, ['elev', null]);
  const L = await page.evaluate(() => [[...document.querySelectorAll('.lr-ind-faner button')].map(b => b.textContent), [...document.querySelectorAll('#faneraekke .tab:not([data-spor="forloeb"])')].map(b => b.textContent)]);
  t.lig(L[0], L[1], 'forsiden viser alle faner i samme rækkefølge som menuen'); t.sand(L[0].length >= 20, 'antal faner på forsiden: ' + L[0].length);
  await A.mus(page, '.lr-ind-omr:nth-of-type(2) .lr-ind-faner button:nth-child(4)');
  t.lig(await page.evaluate(() => [document.querySelector('.tab.active').textContent, document.querySelector('.nv-spor-knap.on').id, getComputedStyle(document.getElementById('view-lod')).display]), ['Lodning og svejsning', 'spor-koel', 'block'], 'et klik på forsiden åbner fanen og området');

  /* ---------- h log p ligger i sin egen ramme og skal se ud som resten ---------- */
  await A.vis(page, ['phlogp', null]); const ramme = page.frames().find(f => f !== page.mainFrame()); await ramme.waitForSelector('.phchip');
  const h = await ramme.evaluate(async () => { await document.fonts.ready; return {ff:getComputedStyle(document.body).fontFamily, inde:[...document.fonts].filter(f => /Koelekemi/.test(f.family) && f.status === 'loaded').length, panel:getComputedStyle(document.querySelector('.panel')).backgroundColor}; });
  t.sand(/^"?Koelekemi Sans/.test(h.ff) && h.inde >= 1, 'h log p bruger appens skrift (' + h.ff.slice(0, 30) + ', ' + h.inde + ')');
  t.lig(h.panel, await page.evaluate(() => { const d = document.createElement('div'); d.style.color = 'var(--panel)'; document.body.append(d); const c = getComputedStyle(d).color; d.remove(); return c; }), 'h log p har de samme flader');

  A.ingenFejl(t, fejl); await ctx.close(); await b.close(); t.slut();
})();
