/* »Må kølemidlet bruges i et nyt anlæg?« — hver opgave afgøres her ud fra lovteksten og det, der står på
   mærkepladen, og holdes op mod appens svar. Reglerne er skrevet af efter loven, ikke efter appen:
     EU       forordning (EU) 2024/573, bilag IV, nr. 3, 5, 6, 7, 8 og 9
     Danmark  bekendtgørelse nr. 1511 af 1. december 2025, § 1 og bilag 1, nr. 2, 4 og 5 */
const A = require('./app.cjs');

const GWP = {R290:0.02, R744:1, R32:675, R134a:1430, R410A:2088, R404A:3922, R449A:1396, R513A:629, R455A:146};
const NATURLIG = ['R290', 'R744'];
const UNDER = Infinity;   /* ingen grænse endnu */

/* [punkt i bilag IV, F-gassens GWP skal være under] for anlægget på pladen */
function bilagIV(p){
  const {anlaeg, kW, kg, aar} = p;
  if(/kølemøbel/i.test(anlaeg)) return ['nr. 3, litra c', 150];
  if(/centralanlæg i et supermarked/i.test(anlaeg) && kW >= 40) return ['nr. 6', 150];
  if(/chiller/i.test(anlaeg)) return kW > 12 ? ['nr. 7, litra d', 750] : ['nr. 7, litra b', 150];
  if(/monoblok/i.test(anlaeg)) return kW <= 12 ? ['nr. 8, litra b', 150] : kW <= 50 ? ['nr. 8, litra d', 150] : ['nr. 8, litra e', aar >= 2030 ? 150 : UNDER];
  if(/split/i.test(anlaeg)){
    const todelt = /én indedel/.test(anlaeg);
    if(kW <= 12) return aar >= 2029 ? ['nr. 9, litra c', 150] : todelt && kg < 3 ? ['nr. 9, litra a', 750] : ['nr. 9', UNDER];
    return aar >= 2033 ? ['nr. 9, litra f', 150] : aar >= 2029 ? ['nr. 9, litra e', 750] : todelt && kg < 3 ? ['nr. 9, litra a', 750] : ['nr. 9, litra e', UNDER];
  }
  if(/kølerum|frostrum/i.test(anlaeg)) return aar >= 2030 ? ['nr. 5, litra c', 150] : ['nr. 5, litra b', 2500];
  throw new Error('Testen kender ikke anlægstypen »' + anlaeg + '«');
}
function danmark(p, ton){
  if(NATURLIG.includes(p.r)) return ['§ 1', true];
  const fabrik = /fra fabrik/.test(p.samling), vp = /varmepumpe/i.test(p.anlaeg);
  if(fabrik && vp && p.kg <= 50) return ['nr. 2', true];
  if(ton <= 5) return ['nr. 4', true];
  if(fabrik && !vp && p.kg >= 0.15 && p.kg <= 10) return ['nr. 5', true];
  return ['nr. 4', false];
}
const tal = s => +/[\d.,]+/.exec(s)[0].replace(/\./g, '').replace(',', '.');
const komma = x => String(x).replace('.', ',');

(async () => {
  const t = A.test('08 nyt anlæg');
  const b = await A.browser();
  const {page, fejl} = await A.aaben(b, 1366, 768);
  await page.evaluate(() => { document.getElementById('lrHold').value = 'Test'; document.getElementById('lrNavn').value = 'Test'; LR.opret(); });
  await A.vis(page, ['gw', 'nyt']);

  const plade = () => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('#nytData > div')].map(d => [d.children[0].textContent, d.children[1].textContent])));
  const synlig = id => page.evaluate(id => !!document.getElementById(id).offsetParent, id);
  /* alle opgaver klikkes direkte, så testen er hurtig — den nye elev til sidst bruger mus og tastatur */
  const klik = sel => page.$eval(sel, e => e.click());
  const vaelg = (k, ja) => klik(`#nytV-${k} [data-v="${ja ? 1 : 0}"]`);
  const udfyld = (g, ton) => page.evaluate(v => ['nytGwp', 'nytTon'].forEach((id, i) => { const e = document.getElementById(id); e.value = v[i]; e.dispatchEvent(new Event('input', {bubbles:true})); }), [String(g), String(ton)]);
  const historik = () => page.evaluate(() => LR._S.h.filter(e => e.a.startsWith('nyt:')).map(e => [e.a, e.k, e.ok, e.f]));

  const n = await page.$$eval('#nytListe button', e => e.length);
  t.sand(n >= 15, 'kun ' + n + ' opgaver');
  const facit = {ja:0, eu:0, dk:0, begge:0};
  for(let i = 0; i < n; i++){
    await klik(`#nytListe button:nth-child(${i + 1})`);
    const d = await plade();
    const p = {anlaeg:d['Anlæg'], samling:d['Samling'], kW:tal(d['Ydelse']), aar:tal(d['Nyt på markedet']), r:d['Kølemiddel'], kg:tal(d['Fyldning'])};
    const hvor = `opgave ${i + 1} (${p.anlaeg}, ${p.r}, ${p.aar})`;
    if(!t.sand(p.r in GWP, `${hvor}: skriv GWP for ${p.r} ind i testen — fra loven`)) continue;
    const g = GWP[p.r], ton = p.kg * g / 1000, [punkt, graense] = bilagIV(p), [dkPunkt, dk] = danmark(p, ton);
    const eu = NATURLIG.includes(p.r) || g < graense, ja = eu && dk;
    facit[ja ? 'ja' : eu ? 'dk' : dk ? 'eu' : 'begge']++;

    /* opgaven må ikke røbe tallet */
    const foer = await page.$eval('.nyt-grid', e => e.innerText) + await page.$eval('.nyt-grid', e => [...e.querySelectorAll('input')].map(x => x.placeholder + x.value).join(' '));
    if(g > 1) t.sand(!foer.includes(g.toLocaleString('da-DK')) && !foer.includes(String(g)), `${hvor}: GWP-tallet står i opgaven`);
    t.sand(!await synlig('nytStempel') && !(await page.textContent('#nytSvar')), `${hvor}: svaret vises, før der er svaret`);

    /* forkert afgørelse afvises */
    const skrevet = ton >= 0.01 ? komma(Math.round(ton * 100) / 100) : '0';
    await udfyld(g >= 1000 ? g.toLocaleString('da-DK') : komma(g), skrevet);
    if(i === 0){ await klik('#nytTjekK'); t.sand(await page.textContent('#nytH-eu') === 'Vælg ja eller nej.', 'et manglende svar bliver ikke nævnt'); }
    await vaelg('eu', !eu); await vaelg('dk', dk); await klik('#nytTjekK');
    t.sand(!await synlig('nytStempel') && await page.textContent('#nytH-eu') && !(await page.textContent('#nytH-dk')), `${hvor}: et forkert svar om EU godkendes`);
    await vaelg('eu', eu); await vaelg('dk', !dk); await klik('#nytTjekK');
    t.sand(!await synlig('nytStempel') && await page.textContent('#nytH-dk') && !(await page.textContent('#nytH-eu')), `${hvor}: et forkert svar om Danmark godkendes`);
    t.sand(await synlig('nytVisK'), `${hvor}: »Vis svaret« mangler efter to forkerte svar`);

    await vaelg('dk', dk); await klik('#nytTjekK');
    const s = await page.evaluate(() => ({stempel:document.getElementById('nytStempel').innerText, svar:document.getElementById('nytSvar').innerText,
      links:[...document.querySelectorAll('#nytSvar dd')].map(d => [...d.querySelectorAll('a')].map(a => a.textContent + ' ' + a.href).join('|'))}));
    t.lig(s.stempel, ja ? 'MÅ SÆTTES OP' : 'MÅ IKKE SÆTTES OP', hvor);
    t.sand(s.svar.startsWith(ja ? 'Ja, anlægget må sættes op' : 'Nej, anlægget må ikke sættes op'), `${hvor}: »${s.svar.slice(0, 60)}«`);
    t.sand(s.links.length === 4 && s.links[2].includes('bilag IV, ' + punkt) && s.links[2].includes('eur-lex.europa.eu') && s.links[2].includes('#anx_IV'), `${hvor}: skulle henvise til bilag IV, ${punkt} — viser »${s.links[2]}«`);
    t.sand(s.links[3].includes(dkPunkt) && s.links[3].includes('retsinformation.dk/eli/lta/2025/1511'), `${hvor}: skulle henvise til bekendtgørelsens ${dkPunkt} — viser »${s.links[3]}«`);
    t.sand(!A.DAARLIG.test(s.svar), `${hvor}: »${s.svar}«`);
    if(graense !== UNDER && !NATURLIG.includes(p.r)) t.sand(s.svar.includes('GWP skal være under ' + graense.toLocaleString('da-DK') + '.'), `${hvor}: grænsen skulle være ${graense}`);
  }
  t.sand(facit.ja >= 4 && facit.eu >= 3 && facit.dk >= 2 && facit.begge >= 1, 'svarene er for ens: ' + JSON.stringify(facit));
  t.lig(await page.textContent('#opgmrk-nyt'), `Alle ${n} løst ✓`, 'mærkatet');

  /* progressionen: én hændelse pr. anlæg, tredje forsøg, og den overlever, at siden lukkes */
  const h = await historik();
  t.lig(h.length, n, 'antal gemte svar');
  t.sand(h.every(e => e[1] === 'gw-co2e' && e[2] === 1 && e[3] === 3), 'gemt forkert: ' + JSON.stringify(h.slice(0, 3)));
  await page.waitForTimeout(700);
  await page.reload(); await A.vis(page, ['gw', 'nyt']);
  t.lig(await page.textContent('#opgmrk-nyt'), `Alle ${n} løst ✓`, 'mærkatet, når siden åbnes igen');
  t.lig((await historik()).length, n, 'svarene gemmes igen, når siden åbnes');

  /* en ny elev: hjælpen undervejs, og »Vis svaret« tæller ikke som løst */
  await page.evaluate(() => localStorage.clear());
  const ny = await A.aaben(b, 1366, 768), q = ny.page;
  await q.evaluate(() => { document.getElementById('lrHold').value = 'Test'; document.getElementById('lrNavn').value = 'Test'; LR.opret(); });
  await A.vis(q, ['gw', 'nyt']);
  const proev = async (nr, g, ton) => { await q.click(`#nytListe button:nth-child(${nr})`); await q.fill('#nytGwp', g); await q.fill('#nytTon', ton); await q.press('#nytTon', 'Enter'); return q.textContent('#nytH-tal'); };
  t.sand(/gamle GWP-tal/.test(await proev(1, '3', '0')), 'det gamle GWP-tal for R290 bliver ikke nævnt');
  t.sand(/Del med 1.000/.test(await proev(3, '3922', '4706')), 'svar i kg i stedet for tons bliver ikke nævnt');
  t.sand(/rigtigt med dit GWP-tal/.test(await proev(3, '2088', '2,51')), 'en rigtig udregning med forkert GWP bliver ikke nævnt');
  t.lig(await proev(3, '3.922', '4.7'), '', 'punktum som tusindtegn og som komma skal begge godtages');
  t.sand(/GWP passer ikke/.test(await proev(3, '392', '4,7')), 'et forkert GWP godkendes');
  t.sand(!await q.textContent('#nytH-eu'), 'grænserne bedømmes, før tallene er rigtige');
  /* feltet må ikke miste markøren, mens man skriver */
  await q.click('#nytGwp'); await q.keyboard.press('End'); await q.keyboard.type('2');
  t.lig(await q.evaluate(() => [document.activeElement.id, document.activeElement.value]), ['nytGwp', '3922'], 'markøren i GWP-feltet');
  await q.click('#nytVisK');
  t.lig(await q.textContent('#nytStempel'), 'MÅ IKKE SÆTTES OP', 'Vis svaret');
  t.lig(await q.textContent('#opgmrk-nyt'), `Opgaver · ${n}`, '»Vis svaret« tæller som løst');
  t.lig(await q.evaluate(() => LR._S.h.filter(e => e.a.startsWith('nyt:')).map(e => [e.ok, e.f])), [[0, 9]], '»Vis svaret« i historikken');
  const vedMitForloeb = await q.evaluate(() => { showTab('elev'); return document.getElementById('elevIndhold').innerText; });
  t.sand(!/nyt:/.test(vedMitForloeb), 'opgavens interne navn vises på elevens side');
  await A.vis(q, ['gw', 'nyt']);
  await q.click('#nytIgenK');
  t.lig(await q.evaluate(() => [document.getElementById('nytGwp').value, document.getElementById('nytGwp').disabled]), ['', false], 'Prøv igen');

  /* fanens animationer må ikke tegne videre bag opgaven — det gjorde maskinen langsom */
  const billeder = async k => { await A.vis(q, ['gw', k]); await q.waitForTimeout(150); const x = await q.evaluate(() => __GW.uret.frames); await q.waitForTimeout(400); return await q.evaluate(() => __GW.uret.frames) - x; };
  t.lig(await billeder('nyt'), 0, 'animationen tegner, mens den er skjult');
  t.sand(await billeder('scene') > 0, 'animationen under »Se det ske« står stille');
  t.sand(await billeder('mol') > 0, 'molekylet under »Hvorfor drivhusgas?« står stille');

  A.ingenFejl(t, fejl); A.ingenFejl(t, ny.fejl);
  await b.close();
  t.slut();
})();
