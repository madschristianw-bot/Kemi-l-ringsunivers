/* Tallene: GWP holdes op mod lovteksten, blandingerne regnes efter, og det samme tal skal stå
   alle steder i appen. Regnerne prøves mod formlerne. */
const A = require('./app.cjs');

/* Afskrevet fra lovteksten — ikke fra appen — så en tastefejl i appen bliver opdaget.
   HFC: forordning (EU) 2024/573 bilag I, del 1. HFO: bilag II, del 1. Naturlige: bilag VI. R11, R12, R22: 2024/590 bilag I. */
const LOV = {R32:675, R125:3500, R134a:1430, R143a:4470, R23:14800, R1234yf:0.501, 'R1234ze(E)':1.37,
  R170:0.437, R290:0.02, R600:0.006, R600a:0, R601:0, R601a:0, Cyclopentan:0, R717:0, R1150:4, R1270:0, R744:1, R718:0,
  R22:1960, R12:11200, R11:5560};
/* sammensætning i masseprocent (ASHRAE 34) */
const BLANDING = {
  R404A:{R143a:52, R125:44, R134a:4}, R410A:{R32:50, R125:50}, R507A:{R125:50, R143a:50},
  R407A:{R32:20, R125:40, R134a:40}, R407F:{R32:30, R125:30, R134a:40}, R513A:{R1234yf:56, R134a:44},
  R448A:{R32:26, R125:26, R1234yf:20, R134a:21, 'R1234ze(E)':7}, R449A:{R32:24.3, R125:24.7, R1234yf:25.3, R134a:25.7},
  R452A:{R32:11, R125:59, R1234yf:30}, R454B:{R32:68.9, R1234yf:31.1}, R455A:{R744:3, R32:21.5, R1234yf:75.5}};
const facit = id => id in LOV ? LOV[id] : BLANDING[id] && Math.round(Object.entries(BLANDING[id]).reduce((s, [k, w]) => s + w / 100 * LOV[k], 0) + 1e-9);

(async () => {
  const t = A.test('06 tal');
  const b = await A.browser();
  const {page, fejl} = await A.aaben(b, 1366, 768);

  Object.entries(BLANDING).forEach(([id, d]) => t.lig(Math.round(Object.values(d).reduce((a, x) => a + x, 0) * 10) / 10, 100, id + ' summer til 100 %'));

  const app = await page.evaluate(() => ({
    refr:REFR.map(r => [r.r, r.gwp]), koele:[...document.querySelectorAll('#gwp-krop tr')].map(r => [r.cells[0].textContent.trim(), r.cells[4].textContent]),
    kilde:REFR.map(r => { const e = document.createElement('div'); e.innerHTML = gwpKildeHTML(r.r); return [r.r, e.textContent, !!e.querySelector('a')]; })}));
  t.sand(app.refr.length >= 31, 'kun ' + app.refr.length + ' kølemidler');
  app.refr.forEach(([id, g]) => { if(t.sand(facit(id) !== undefined, `${id} mangler i testens lovtal — tilføj det i 06-tal.cjs`)) t.lig(g, facit(id), 'GWP for ' + id); });
  /* tabellen skriver »0,02 (før 3)« — det nye tal står først */
  t.sand(app.koele.length >= 11, 'GWP-tabellen har kun ' + app.koele.length + ' rækker');
  app.koele.forEach(([id, s]) => t.lig(+s.split('(')[0].trim().replace(/\./g, '').replace(',', '.'), facit(id), `GWP for ${id} i tabellen under Stråling & drivhus`));
  app.kilde.forEach(([id, s, link]) => t.sand(link && /forordning \(EU\) 2024\/(573|590)/.test(s) && /bilag|art\./.test(s), `${id}: kilden til GWP er ikke vist`));

  const f = await A.hlogp(page);
  const ph = await f.evaluate(() => Object.entries(REF.refs).map(([id, r]) => [id, r.meta && r.meta.gwp]));
  t.sand(ph.length >= 8, 'h log p: fandt kun ' + ph.length + ' kølemidler');
  ph.filter(([id]) => facit(id) !== undefined).forEach(([id, g]) => t.lig(g, facit(id), `GWP for ${id} i h log p`));

  /* F-gasberegneren: t CO₂e = kg · GWP / 1000 */
  await A.vis(page, ['gw', 'koel']);
  for(const [id, kg, ton] of [['R404A', 10, '39,22'], ['R134a', 3, '4,29'], ['R32', 8, '5,40'], ['R290', 2, '0,00004']]){
    await page.selectOption('#k-mid', id); await page.fill('#k-mas', String(kg));
    const s = await page.textContent('#k-ton');
    t.sand(s.trim() === ton + ' t CO₂e', `${kg} kg ${id} giver »${s}« — ventede ${ton} t CO₂e`);
  }

  /* Glid: tallet i erstatningskortet er det samme som kurven ved −10 °C, og teksterne siger det samme */
  const glid = await page.evaluate(() => Object.keys(GLID_KURVE).map(id => {
    const k = GLID_KURVE[id]['-10'], r = REFR.find(x => x.r === id), par = QZ.flatMap(q => q.par || []).find(p => p[0] === id && /glid/.test(p[1]));
    return {id, kurve:k[k.length - 1] - k[0], kort:KOEL_GLID[id], tekst:[r.desc, par && par[1]].filter(Boolean)};
  }));
  t.sand(glid.length >= 11, 'fandt kun ' + glid.length + ' glid-kurver');
  glid.forEach(g => {
    t.sand(Math.abs(g.kurve - g.kort) <= 0.06, `${g.id}: glidet er ${g.kort} K i erstatningskortet, men ${g.kurve.toFixed(2)} K på kurven ved −10 °C`);
    g.tekst.forEach(s => { const m = s.replace(/<[^>]+>/g, '').match(/glid(?:et)?[^.()]{0,40}?(?:ca\.|omkring) (\d+(?:,\d+)?) K/i);
      if(m) t.sand(Math.abs(+m[1].replace(',', '.') - g.kurve) <= 0.5, `${g.id}: teksten siger et glid på ${m[1]} K, kurven ${g.kurve.toFixed(1)} K`); });
  });

  /* pH: EU's grænse står ved reglen og kun dér, med link til punktet */
  await A.vis(page, ['sb', null]);
  for(const p of [0, 2, 3, 7, 11, 12, 14]){
    const n = await page.evaluate(p => { sbVaelgPH(p); const e = document.querySelector('#sbPHkort .ph-clp'); return e && {tekst:e.textContent, url:e.querySelector('a').href}; }, p);
    if(p <= 2 || p >= 12) t.sand(n && /3\.2\.3\.1\.2/.test(n.tekst) && /pH 2 og derunder/.test(n.tekst) && /11,5 og derover/.test(n.tekst) && /32008R1272|02008R1272/.test(n.url), `pH ${p}: noten om EU's grænse mangler`);
    else t.sand(!n, `pH ${p}: noten om EU's grænse skulle ikke stå her`);
  }

  /* TEWI = GWP · m · (L · n + 1 − α) + n · E · β */
  await A.vis(page, ['tewi', null]);
  for(const id of ['R404A', 'R134a', 'R290']){
    const r = await page.evaluate(id => {
      document.getElementById('tewiRefr').value = id; calcTEWI();
      const v = [...document.querySelectorAll('#view-tewi input[type=range]')].map(e => [e.id, +e.value]);
      return {v:Object.fromEntries(v), tekst:document.getElementById('view-tewi').innerText};
    }, id);
    const tal = [...r.tekst.matchAll(/([\d.]+) kg\n/g)].map(m => +m[1].replace(/\./g, ''));
    const n = r.v, g = facit(id);
    const direkte = g * n.tewiM * (n.tewiL / 100 * n.tewiN + 1 - n.tewiA / 100), indirekte = n.tewiN * n.tewiE * n.tewiB;
    t.sand(tal.some(x => Math.abs(x - direkte) <= 1), `TEWI, ${id}: den direkte påvirkning skulle være ${Math.round(direkte)} kg — siden viser ${tal}`);
    t.sand(tal.some(x => Math.abs(x - indirekte) <= 1), `TEWI, ${id}: den indirekte påvirkning skulle være ${Math.round(indirekte)} kg — siden viser ${tal}`);
  }

  /* returflasken: en overfyldt flaske får altid højere tryk, når den bliver varmere */
  await A.vis(page, ['flaske', 'prak']);
  const flaske = await page.evaluate(() => {
    const fejl = []; let n = 0;
    igSaetVol(40);
    Object.keys(GASD.km).forEach(k => { igSaetKM(k); [20, 30, 40, 60, 100, 500].forEach(kg => { igSaetMasse(kg); [0, 20, 50].forEach(T => { igSaetTemp(T); n++;
      const s = document.getElementById('igDom').textContent.replace(/\s+/g, ' '), m = /trykket stiger (?:med [-−]|—)[^.]*/.exec(s);
      if(m || (/helt væskefyldt/.test(s) && !/trykket stiger (med \d|voldsomt)/.test(s))) fejl.push(`${kg} kg ${k} ved ${T} °C: »${m ? m[0] : s.slice(0, 80)}«`); }); }); });
    return {fejl, n};
  });
  t.sand(flaske.n >= 200, 'returflasken: kun ' + flaske.n + ' fyldninger prøvet');
  t.lig(flaske.fejl, [], 'returflasken: trykket i en væskefyldt flaske');

  /* Ellære, »Regn selv«: facit er regnet her ud fra opgaveteksterne, ikke taget fra appen */
  const e = 1.602e-19, aar = 365 * 24 * 3600, ellFacit = [[.5 * 60], [6 * 120], [.25 * 4 * 3600], [900 / 180], [.08 * 60 / e], null, [20e-6 * aar, 20e-6 * aar / e], [1e20 * e / 3.2]];
  await A.vis(page, ['el', 'opg']);
  t.lig(await page.evaluate(() => ELL_OPG.length), ellFacit.length, 'antal opgaver i Regn selv');
  const komma = v => String(+v.toPrecision(3)).replace('.', ',');
  const tjek = async svar => { for(const [i, v] of svar.entries()) await page.fill(`.ell-rsvar:nth-child(${i + 1}) input`, v); await page.keyboard.press('Enter'); return page.textContent('#ellFb'); };
  for(const [i, f] of ellFacit.entries()){
    await page.click(`#ellOpgListe button:nth-child(${i + 1})`);
    const nr = `Regn selv, opgave ${i + 1}`;
    if(!f){ t.sand(await page.isVisible('#ellOpgBoks textarea'), nr + ': eleven skal kunne skrive sin forklaring'); continue; }
    t.sand(!(await page.isVisible('#ellVisK')) && !(await page.textContent('#ellOpgSvar')), nr + ': svaret kan ses, før eleven har prøvet');
    const skriv = v => { if(v < 1e6) return komma(v); const p = Math.floor(Math.log10(v)); return komma(v / 10 ** p) + '·10^' + p; };
    t.sand(/Ikke helt|passer ikke/.test(await tjek(f.map(v => skriv(v * 1.1)))), nr + ': et svar, der er 10 % forkert, bliver godkendt');
    t.sand(await page.isVisible('#ellVisK') && !(await page.evaluate(i => ellLoest.has(i), i)), nr + ': efter et forkert svar skal svaret kunne vises, og opgaven må ikke tælle som løst');
    const tid = await page.evaluate(i => ELL_SVARFELT[i].flatMap((x, n) => x.fejl.map(([v]) => [n, v])), i);
    for(const [n, v] of tid) t.sand(Math.abs(v - f[n]) > f[n] * .02, `${nr}: den typiske fejl ${v} er det samme som facit`);
    t.sand((await tjek(f.map(skriv))).startsWith('Rigtigt'), nr + ': facit ' + f.map(skriv) + ' bliver ikke godkendt');
    t.sand(await page.evaluate(i => ellLoest.has(i), i) && (await page.textContent('#ellOpgSvar')).length > 60, nr + ': udregningen vises ikke efter et rigtigt svar');
  }
  /* potensen i sit eget lille felt, og en typisk fejl med sin egen forklaring */
  await page.click('#ellOpgListe button:nth-child(5)'); await page.fill('.ell-rsvar input', '3,0'); await page.fill('.ell-reks', '19'); await page.click('#ellOpgBoks .btn.primary');
  t.sand((await page.textContent('#ellFb')).startsWith('Rigtigt'), 'Regn selv: 3,0 med 19 i potensfeltet bliver ikke godkendt');
  await page.click('#ellOpgListe button:nth-child(2)'); t.sand(/sekunder/.test(await tjek(['12'])), 'Regn selv: at regne med minutter får ikke sin egen forklaring');

  A.ingenFejl(t, fejl);
  await b.close();
  t.slut();
})();
