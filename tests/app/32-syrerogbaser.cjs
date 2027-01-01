/* Test 32: Syrer og baser. Facit står her og er regnet eller slået op uden om appen: væskernes pH, hvad de elleve stoffer gør i vand,
   pH under titreringen, fortyndingerne, svarene om køleanlægget og hvor mange syrer og baser der skal til hvert salt. */
const A = require('./app.cjs');
const SKAERME = [[1366, 680], [1536, 730], [1920, 950], [1280, 640]];
/* væske: [de trin, der er rigtige; et trin, der er for surt; et, der er for basisk] */
const VAESKE = {cola:[[2, 3], 0, 7], hav:[[8, 9], 5, 11], afkalk:[[1, 2], null, 6], kondens:[[5, 6], 2, 9], kaffe:[[4, 5], 1, 8], amm:[[11, 12], 7, 14], citron:[[2, 3], 0, 7], afloeb:[[13, 14], 9, null]};
/* linjen fra køleteknikken røber væsken og må først komme, når den er placeret */
const ROEBER = {afkalk:[2, /Kalk i køletårne/], kondens:[5, /drypbakken/], amm:[11, /R717/]};
/* stof: [hvad det gør, ionerne, der bliver dannet] */
const STOF = {'HCl':['syre', 'Cl⁻'], 'CH₄':['ingen'], 'NaOH':['base', 'Na⁺'], 'CH₃COOH':['syre', 'CH₃COO⁻'], 'NH₃':['base', 'NH₄⁺'], 'C₂H₅OH':['ingen'], 'H₂SO₄':['syre', 'HSO₄⁻'], 'H₂O':['begge', 'OH⁻'], 'Ca(OH)₂':['base', 'Ca²⁺'], 'C₃H₈':['ingen'], 'H₂CO₃':['syre', 'HCO₃⁻']};
/* syrens styrke, mL 0,1 M NaOH → pH i saltsyren og i eddikesyren (pKs 4,76), regnet i hånden */
const TITRER = [[.1, 0, '1,0', '2,9'], [.1, 50, '1,5', '4,8'], [.1, 60, '1,6', '4,9'], [.1, 99, '3,3', '6,8'], [.1, 100, '7,0', '8,7'], [.1, 110, '11,7', '11,7'], [.001, 0, '3,0', '2,9'], [.001, 1, '7,0', '3,0']];
const FORT = ['5', 'lige under 7', 'ca. 1.000 liter'];
const ANLAEG = ['HF', 'Skifter olien, sætter et burnout-filter i og tester igen senere', 'Neutraliserer den og måler pH', 'Glykolen er ved at blive nedbrudt til syre', 'De reagerer og danner et hvidt, fast salt', 'En base, der ætser'];
/* salt: [syren, antal, basen, antal, saltet, antal vand] */
const SALT = [['Saltsyre', 1, 'Natriumhydroxid', 1, 'NaCl', 1], ['Salpetersyre', 1, 'Kaliumhydroxid', 1, 'KNO₃', 1], ['Saltsyre', 1, 'Ammoniak', 1, 'NH₄Cl', 0], ['Eddikesyre', 1, 'Natriumhydroxid', 1, 'NaCH₃COO', 1], ['Saltsyre', 2, 'Calciumhydroxid', 1, 'CaCl₂', 2],
  ['Svovlsyre', 1, 'Natriumhydroxid', 2, 'Na₂SO₄', 2], ['Svovlsyre', 1, 'Calciumhydroxid', 1, 'CaSO₄', 2], ['Kulsyre', 1, 'Natriumhydroxid', 2, 'Na₂CO₃', 2], ['Kulsyre', 1, 'Calciumhydroxid', 1, 'CaCO₃', 2], ['Svovlsyre', 1, 'Ammoniak', 2, '(NH₄)₂SO₄', 0]];
const FORMEL = {Saltsyre:'HCl', Svovlsyre:'H₂SO₄', Salpetersyre:'HNO₃', Eddikesyre:'CH₃COOH', Kulsyre:'H₂CO₃', Natriumhydroxid:'NaOH', Kaliumhydroxid:'KOH', Calciumhydroxid:'Ca(OH)₂', Ammoniak:'NH₃'};
const GAET = {sbph:3, sbstyrke:3, sbmoed:2, ph:1};

const NED = '₀₁₂₃₄₅₆₇₈₉', OP = '⁰¹²³⁴⁵⁶⁷⁸⁹', ned = s => s.replace(/\d/g, d => NED[d]);
/* atomer og ladning på hver side af pilen, også med parenteser som (NH₄)₂SO₄ */
const tael = led => { const m = led.trim().match(/^(\d*)\s*(.+)$/), n = +m[1] || 1, ud = {}; let f = m[2], q = f.match(/([⁰¹²³⁴⁵⁶⁷⁸⁹]*)([⁺⁻])$/); const laeg = (e, x) => { ud[e] = (ud[e] || 0) + n*x; };
  if(q){ laeg('ladning', (q[2] === '⁺' ? 1 : -1)*(q[1] ? OP.indexOf(q[1]) : 1)); f = f.slice(0, -q[0].length); }
  const tal = s => s ? +[...s].map(c => NED.indexOf(c)).join('') : 1; f = f.replace(/\(([^)]+)\)([₀-₉]*)/g, (x, i, k) => { for(const a of i.matchAll(/([A-Z][a-z]?)([₀-₉]*)/g)) laeg(a[1], tal(a[2])*tal(k)); return ''; }); for(const a of f.matchAll(/([A-Z][a-z]?)([₀-₉]*)/g)) laeg(a[1], tal(a[2])); return ud; };
const gaarOp = s => { const [v, h] = s.split(/→|⇌/).map(x => x.split(' + ').map(tael).reduce((a, b) => { for(const k in b) a[k] = (a[k] || 0) + b[k]; return a; }, {})); return Object.keys({...v, ...h}).every(k => (v[k] || 0) === (h[k] || 0)); };

/* skriften og kuglerne på et lærred, tegnet til tiden t (null: som det står) */
const LAES = ([id, t]) => { const s = LOD.sc[id], foer = {t:s.t, koer:s.koer}, g = CanvasRenderingContext2D.prototype, ft = g.fillText, gk = window.korrKugle, T = {}, K = {}; if(t !== null) s.t = t; s.koer = false;
  g.fillText = function(q, x, y){ T[q + '|' + Math.round(x) + '|' + Math.round(y)] = String(q); return ft.apply(this, arguments); }; window.korrKugle = function(c, x, y, r, f){ K[f] = (K[f] || 0) + 1; return gk.apply(this, arguments); };
  lodTegn(id); g.fillText = ft; window.korrKugle = gk; Object.assign(s, foer); return {T:Object.values(T), K}; };
/* er der noget lyst helt ude i kanten af lærredet? Så er en tegning eller tekst skåret af */
const KANT = ([id, t]) => { const s = LOD.sc[id], foer = {t:s.t, koer:s.koer}; if(t !== null) s.t = t; s.koer = false; lodTegn(id); Object.assign(s, foer); const c = document.getElementById(id), g = c.getContext('2d'), W = c.width, H = c.height; let n = 0;
  for(const [x, y, w, h] of [[0, 0, W, 2], [0, H - 2, W, 2], [0, 0, 2, H], [W - 2, 0, 2, H]]){ const d = g.getImageData(x, y, w, h).data; for(let i = 0; i < d.length; i += 4) if(Math.max(d[i], d[i + 1], d[i + 2]) > 95) n++; } return n; };
const txt = (page, id) => page.evaluate(id => document.getElementById(id).innerText.replace(/\s+/g, ' ').trim(), id);
const mrk = (page, id) => page.evaluate(id => document.getElementById('opgmrk-' + id).textContent, id);
const KUN = (page, sel) => page.evaluate(s => document.querySelector(s).click(), sel);

(async () => {
  const t = A.test('32 syrerogbaser'), b = await A.browser();

  /* ---------- pH-skalaen ---------- */
  const ph = async () => {
    const {page, ctx, fejl, net} = await A.aaben(b, 1366, 680); await A.vis(page, ['sb', 'ph']); await page.waitForTimeout(80);
    for(let p = 0; p <= 14; p++){ await page.evaluate(p => sbVaelgPH(p), p); await page.waitForFunction(p => { lodTegn('sbPhCv'); return Math.abs(SBA.pv - p) < 1e-9; }, p, {timeout:8000}); const x = await page.evaluate(LAES, ['sbPhCv', null]), k = await txt(page, 'sbPHkort'), n = Math.abs(7 - p), g = '1' + '0'.repeat(n).replace(/(?=(000)+$)/g, '.');
      t.lig([x.T.filter(q => q === '·10').length, x.T.filter(q => q === ':10').length], [n, n], `pH ${p}: ${n} klodser til hver side`);
      if(n){ const ord = p < 7 ? 'flere' : 'færre'; t.sand(k.includes(g + ' gange ' + ord + ' H⁺'), `pH ${p}: ${g} gange ${ord} H⁺ (${k.slice(0, 90)})`); t.sand(['flere', 'færre'].every(o => x.T.includes(g + ' gange ' + o)), `pH ${p}: begge ioner har fået tal på tegningen`); } else t.sand(/lige mange H⁺ og OH⁻/.test(k), 'pH 7: lige mange'); }
    for(const k in ROEBER){ await page.evaluate(p => { SBA.ph = null; sbVaelgPH(p); }, ROEBER[k][0]); t.sand(!ROEBER[k][1].test(await txt(page, 'sbPHkort')), k + ': kortet røber ikke væsken'); }
    let n = 0; for(const k in VAESKE){ const [ok, surt, basisk] = VAESKE[k]; await A.mus(page, `#sbPhOpg [data-k="${k}"]`); const paa = p => A.mus(page, `#sbSkala button:nth-child(${p + 1})`);
      if(surt !== null){ await paa(surt); t.sand(/mod den basiske ende/.test(await txt(page, 'sbPhOpg')), k + ': for surt'); } if(basisk !== null){ await paa(basisk); t.sand(/mod den sure ende/.test(await txt(page, 'sbPhOpg')), k + ': for basisk'); }
      t.sand(n ? (await mrk(page, 'sbph')).includes(n + ' af 8') : !/løst/.test(await mrk(page, 'sbph')), k + ': forkerte trin tæller ikke'); await paa(ok[n % 2]); n++; t.sand(/har pH/.test(await txt(page, 'sbPhOpg')), `${k}: pH ${ok[(n - 1) % 2]} er rigtigt`); t.sand((await mrk(page, 'sbph')).includes(n === 8 ? 'Alle 8' : n + ' af 8'), k + ': tælleren'); }
    for(const k in ROEBER){ await page.evaluate(p => sbVaelgPH(p), ROEBER[k][0]); t.sand(ROEBER[k][1].test(await txt(page, 'sbPHkort')), k + ': linjen fra køleteknikken kommer bagefter'); }
    await page.focus('#sbPhOpg [data-k="cola"]'); await page.keyboard.press('Enter'); await page.waitForTimeout(60); t.lig(await page.evaluate(() => document.activeElement.dataset.k), 'cola', 'tastatur: fokus bliver på væsken');
    t.lig(net, [], 'ingen netkald'); A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- syre eller base? ---------- */
  const stof = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 680); await A.vis(page, ['sb', 'stof']); await page.waitForTimeout(80); const F = Object.keys(STOF);
    t.lig((await page.evaluate(() => [...document.querySelectorAll('#sbMolListe button')].map(e => e.textContent))).map(ned), F, 'de elleve stoffer står som formler'); t.lig(await page.evaluate(() => [...document.querySelectorAll('#sbMolListe button')].filter(e => e.title).length), 0, 'navnet står ikke på knappen');
    for(let i = 0; i < F.length; i++){ const [art, ion] = STOF[F[i]]; if(i) await A.mus(page, '#sbMolKort [data-naeste]'); t.lig(await page.evaluate(() => SBA.mol), i, F[i] + ': er det næste stof'); t.lig(await page.evaluate(() => document.getElementById('sbMolGo').disabled), true, F[i] + ': »Se igen« venter');
      let T = (await page.evaluate(LAES, ['sbMolCv', 0])).T; t.sand(!T.some(q => /⁺|⁻/.test(q) && q !== ion && q.length > 2), F[i] + ': tegningen røber ikke svaret (' + T.join(' ') + ')'); t.lig(await page.evaluate(KANT, ['sbMolCv', 0]), 0, F[i] + ': er ikke skåret af før svaret');
      for(const v of ['syre', 'base', 'begge', 'ingen'].filter(v => v !== art)){ await KUN(page, `#sbMolKort [data-v="${v}"]`); t.sand(((await txt(page, 'sbMolKort')).split('Nej.')[1] || '').length > 25, `${F[i]}, ${v}: forkert, og der står hvorfor`); } t.sand(i ? (await mrk(page, 'sbmol')).includes(i + ' af 11') : !/løst/.test(await mrk(page, 'sbmol')), F[i] + ': forkerte svar tæller ikke');
      await A.mus(page, `#sbMolKort [data-v="${art}"]`); const k = await txt(page, 'sbMolKort'); t.sand(k.includes({syre:'SYRE', base:'BASE', begge:'BÅDE SYRE OG BASE', ingen:'HVERKEN SYRE ELLER BASE'}[art]), F[i] + ': ' + art); t.sand((await mrk(page, 'sbmol')).includes(i === 10 ? 'Alle 11' : i + 1 + ' af 11'), F[i] + ': tælleren');
      const L = await page.evaluate(() => { const e = document.querySelector('#sbMolKort .lod-form'); return e ? e.innerHTML.split('<br>').map(x => x.replace(/<[^>]*>/g, '')) : []; }); t.lig(L.length > 0, art !== 'ingen', F[i] + ': reaktionsskema'); for(const l of L) t.sand(gaarOp(l), F[i] + ': skemaet går op i atomer og ladning: ' + l); if(ion) t.sand(L.join(' ').includes(ion), F[i] + ': ' + ion + ' i skemaet');
      if(i === 0) await page.waitForFunction(() => LOD.sc.sbMolCv.t >= LOD.sc.sbMolCv.slut, null, {timeout:30000}); else await page.evaluate(() => { const s = LOD.sc.sbMolCv; s.t = s.slut; s.koer = false; }); t.lig(await page.evaluate(KANT, ['sbMolCv', 5.6]), 0, F[i] + ': er ikke skåret af til sidst');
      /* ladningerne på de tegnede atomer giver 0, og intet atom forsvinder undervejs */
      const m = await page.evaluate(() => { const m = SB_MOL[SBA.mol], tal = t => { const B = sbMolBillede(m, t, true, false), n = {}; B.at.forEach(a => { n[a.el] = (n[a.el] || 0) + 1; }); return JSON.stringify(n); }, B = sbMolBillede(m, 5.6, true, false); return {ens:tal(0) === tal(5.6) && tal(0) === tal(2.6), io:B.ioner.map(x => [x.f, x.q])}; }); t.sand(m.ens, F[i] + ': de samme atomer før og efter');
      if(ion) t.sand(m.io.length >= 1, F[i] + ': ionerne har skyer'); else t.lig(m.io.length, 0, F[i] + ': ingen ioner'); }
    t.sand(/alle elleve/.test(await txt(page, 'sbMolKort')), 'alle elleve er fundet'); await KUN(page, '#sbMolListe button:nth-child(7)'); t.lig(await page.evaluate(() => document.getElementById('sbMolSkift').hidden), false, 'svovlsyre: oktet-strukturen kan vælges'); await A.mus(page, '#sbMolSkift button:nth-child(2)'); t.sand(/8 elektroner yderst/.test(await txt(page, 'sbMolKort')), 'svovlsyre: oktet-strukturen er forklaret');
    t.lig(await page.evaluate(() => { const B = sbMolBillede(SB_MOL[6], 0, true, true); return [B.at.filter(a => a.qa !== 0).map(a => a.q).filter(Boolean), B.b.filter(x => x[2] === 2).length]; }), [['2+', '−', '−'], 0], 'oktet-strukturen: ladninger og kun enkeltbindinger');
    await page.evaluate(() => { SBA.molLoest = {}; SBA.molSvar = {}; sbVaelgMol(0); }); await page.focus('#sbMolKort [data-v="syre"]'); await page.keyboard.press('Enter'); await page.waitForTimeout(80); t.lig(await page.evaluate(() => document.activeElement.textContent), 'Næste stof', 'tastatur: fokus går til næste stof'); await page.keyboard.press('Enter'); await page.waitForTimeout(80); t.lig(await page.evaluate(() => document.activeElement.dataset.v), 'syre', 'tastatur: og videre til svarene'); A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- stærk eller svag? ---------- */
  const styrke = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 680); await A.vis(page, ['sb', 'styrke']); await page.waitForTimeout(80);
    for(const [c, ml, hcl, edd] of TITRER){ await KUN(page, `#sbStC button:nth-child(${c === .1 ? 1 : 2})`); await page.evaluate(ml => { const e = document.getElementById('sbStN'); e.value = ml; e.dispatchEvent(new Event('input', {bubbles:true})); }, ml); const R = await page.evaluate(() => [...document.querySelectorAll('#sbStUd tbody tr')].map(r => [...r.querySelectorAll('td')].map(d => d.textContent))), navn = `${c} M og ${ml} mL`.replace('.', ',');
      t.lig(R[0], [hcl, edd], navn + ': pH'); const x = await page.evaluate(LAES, ['sbStCv', null]); t.sand(x.T.includes('pH ' + hcl) && x.T.includes('pH ' + edd), navn + ': pH på tegningen'); const Cl = await page.evaluate(() => ATOM_COL.Cl), frie = Math.max(0, Math.round(c*1000 - ml));
      t.lig(x.K[Cl], c*1000 + 1, navn + ': en Cl⁻ for hvert molekyle, og én i forklaringen'); t.lig(R[1][0], frie ? String(frie) : 'under 1', navn + ': frie H⁺ i saltsyren'); t.lig(R[2][1], ml >= 100 ? '0' : R[2][1], navn + ': al eddikesyren er brugt'); if(ml < 97) t.sand(Math.abs(+R[2][1] - (100 - Math.max(ml, 1.3))) <= 1, `${navn}: ${R[2][1]} H sidder fast`); t.lig(await page.evaluate(KANT, ['sbStCv', null]), 0, navn + ': intet er skåret af'); }
    await KUN(page, '#sbStC button'); await page.evaluate(() => { const e = document.getElementById('sbStN'); e.value = 100; e.dispatchEvent(new Event('input', {bubbles:true})); }); t.sand(!/lige meget NaOH/.test(await txt(page, 'sbStUd')), 'svaret står ikke i kortet før gættet'); await page.click('#gaet-sbstyrke .gaet-svar button:nth-child(3)'); await page.waitForTimeout(80); t.sand(/lige meget NaOH/.test(await txt(page, 'sbStUd')), 'men bagefter gør det'); A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- fortynding, svovlsyre og køleanlægget ---------- */
  const fort = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 680); await A.vis(page, ['sb', 'fort']); await page.waitForTimeout(80);
    for(const [v, P] of [['syre', [1, 2, 3, 4, 5, 6]], ['base', [13, 12, 11, 10, 9, 8]]]){ await KUN(page, `#sbFoS button:nth-child(${v === 'syre' ? 1 : 2})`); for(let i = 0; i < 6; i++){ if(i) await A.mus(page, '#fortBtn'); const T = (await page.evaluate(LAES, ['sbFoCv', 2.2])).T.filter(q => /^pH/.test(q)); t.lig(T, P.slice(0, i + 1).map(p => 'pH ' + p), `${v}, ${i} gange fortyndet`); } t.lig(await page.evaluate(() => document.getElementById('fortBtn').disabled), true, v + ': der er ikke flere glas'); await KUN(page, '#fortForfra'); }
    const opg = async (vaert, id, facit) => { for(let i = 0; i < facit.length; i++){ const S = await page.evaluate(v => [...document.querySelectorAll('#' + v + ' .vak-svar button')].map(e => e.textContent), vaert), ok = S.indexOf(ned(facit[i])) < 0 ? S.indexOf(facit[i]) : S.indexOf(ned(facit[i])); t.sand(ok >= 0, `${id} ${i + 1}: svaret findes`);
        for(let k = 0; k < S.length; k++) if(k !== ok){ await KUN(page, `#${vaert} [data-v="${k}"]`); t.sand(((await txt(page, vaert)).split('Nej.')[1] || '').length > 25, `${id} ${i + 1}, »${S[k]}«: forkert, og der står hvorfor`); } t.sand(i ? (await mrk(page, id)).includes(`${i} af ${facit.length}`) : !/løst/.test(await mrk(page, id)), `${id} ${i + 1}: forkerte svar tæller ikke`);
        await KUN(page, `#${vaert} [data-v="${ok}"]`); t.sand(/Rigtigt\./.test(await txt(page, vaert)), `${id} ${i + 1}: ${facit[i]}`); if(i < facit.length - 1) await KUN(page, `#${vaert} .nyt-link`); } t.sand((await mrk(page, id)).includes('Alle ' + facit.length), id + ': alle er løst'); };
    await opg('sbFoOpg', 'sbfort', FORT);
    const foer = (await page.evaluate(LAES, ['sbSiCv', 0])).T; t.sand(foer.includes('?') && !/god|skidt/.test(await page.evaluate(() => document.getElementById('sbSiUd').className)), 'svovlsyre: intet svar, før der er valgt'); await KUN(page, '#sbSiV button:nth-child(2)'); t.sand(/koger og sprutter/.test(await txt(page, 'sbSiUd')) && (await page.evaluate(LAES, ['sbSiCv', 5])).T.includes('vand øverst'), 'vandet i syren: det koger øverst');
    await KUN(page, '#sbSiV button:nth-child(1)'); t.sand(/Rigtigt/.test(await txt(page, 'sbSiUd')) && /først vandet, så syren/.test(await txt(page, 'sbSiUd')), 'syren i vandet er rigtigt'); t.sand((await page.evaluate(LAES, ['sbSiCv', 7])).T.includes('fortyndet syre'), 'syren bliver blandet'); await A.vis(page, ['sb', 'anlaeg']); await opg('sbAnOpg', 'sbanl', ANLAEG); A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- neutralisation ---------- */
  const opg = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 680); await A.vis(page, ['sb', 'opg']); await page.waitForTimeout(80); const vaelg = (id, n) => page.evaluate(([id, n]) => [...document.querySelectorAll('#' + id + ' button')].find(e => e.textContent === n).click(), [id, n]), lig = () => page.evaluate(() => document.getElementById('sbLigning').textContent.replace(/\s+/g, ' ').trim());
    for(let i = 0; i < 10; i++){ const [s, a, bb, bn, salt, vand] = SALT[i]; if(i) await KUN(page, '#sbOpgBox [data-naeste]'); t.lig(await page.evaluate(() => [sbOpg, sbSyre, sbBase, SBA.a, SBA.b]), [i, null, null, 1, 1], salt + ': begynder uden syre og base'); t.lig(ned(await page.evaluate(i => document.querySelectorAll('#sbOpgListe button')[i].textContent, i)), salt, salt + ': står på knappen');
      const fs = s === 'Eddikesyre' ? 'Kulsyre' : 'Eddikesyre', fb = bb === 'Kaliumhydroxid' ? 'Ammoniak' : 'Kaliumhydroxid'; await vaelg('sbSyrer', fs); await vaelg('sbBaser', bb); t.sand(/Ikke den syre/.test(await txt(page, 'sbOpgBox')), salt + ': forkert syre'); await vaelg('sbSyrer', s); if(a*bn === 1 && i % 3 === 0){ t.sand(/Rigtigt/.test(await txt(page, 'sbOpgBox')), salt + ': løst med én af hver'); }
      else { if(a*bn > 1){ t.sand(/ret på antallet/.test(await txt(page, 'sbOpgBox')), salt + ': én af hver går ikke op'); t.sand((await lig()).endsWith('→ ?'), salt + ': højre side venter'); t.sand((await page.evaluate(LAES, ['sbNeCv', 1.6])).T.filter(q => q === 'har ingen makker').length === 1, salt + ': én mangler makker'); } }
      if(!(await page.evaluate(i => sbOpgLoest.has(i), i))){ await vaelg('sbBaser', fb); t.sand(/Ikke den base/.test(await txt(page, 'sbOpgBox')), salt + ': forkert base'); await vaelg('sbBaser', bb); }
      for(let k = 1; k < a; k++) await KUN(page, '#sbAntA button:last-child'); for(let k = 1; k < bn; k++) await KUN(page, '#sbAntB button:last-child'); t.sand(/^Rigtigt/.test(await txt(page, 'sbOpgBox')), salt + ': løst'); const n = x => x > 1 ? x + ' ' : '';
      const L = ned(await lig()).replace(/([₀-₉]) (?=[A-Z(])/g, (m, d) => NED.indexOf(d) + ' '); t.lig(L, `${n(a)}${FORMEL[s]} + ${n(bn)}${FORMEL[bb]} → ${salt}${vand ? ` + ${n(vand)}H₂O` : ''}`, salt + ': ligningen'); t.sand(gaarOp(L), salt + ': ligningen går op'); const T = (await page.evaluate(LAES, ['sbNeCv', 1.6])).T; t.lig(T.filter(q => q === 'H₂O').length, vand, salt + ': vand på tegningen'); t.sand(!T.includes('har ingen makker') && T.some(q => /^Saltets ioner:/.test(q)), salt + ': alle har en makker'); t.lig(await page.evaluate(KANT, ['sbNeCv', 1.6]), 0, salt + ': intet er skåret af'); t.sand((await mrk(page, 'sb')).includes(i === 9 ? 'Alle 10' : i + 1 + ' af 10'), salt + ': tælleren'); }
    for(const [n, r] of [[2, /Halvér begge tal/], [3, /Del begge tal med 3/]]){ await page.evaluate(n => { sbVaelgOpg(0); sbVaelgSyre(0); sbVaelgBase(0); SBA.a = SBA.b = n; sbNeuUd(); }, n); t.sand(r.test(await txt(page, 'sbOpgBox')), `${n} af hver: kan forkortes`); }
    A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- gættene og teksterne ---------- */
  const tekst = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 680); for(const [id, k] of [['sbph', 'ph'], ['sbstyrke', 'styrke'], ['ph', 'fort'], ['sbmoed', 'moed']]){ await A.vis(page, ['sb', k]); await A.rolig(page); if(id !== 'ph') t.sand(await page.evaluate(id => { const e = document.querySelector('.gaet-forkl[data-gaet="' + id + '"]'); return !e.innerText.trim() || getComputedStyle(e).visibility === 'hidden' || !e.getClientRects().length; }, id), id + ': forklaringen venter på gættet'); await page.click(`#gaet-${id} .gaet-svar button:nth-child(${GAET[id]})`); t.sand(/Rigtigt/.test(await txt(page, 'gaet-' + id)), id + ': svar ' + GAET[id] + ' er det rigtige'); }
    const x = await page.evaluate(() => document.getElementById('view-sb').textContent.replace(/\s+/g, ' ')); for(const [p, n] of [[/pKs 4,76/, 'eddikesyrens styrke'], [/HF er en svag syre, men en af de farligste/, 'flussyre er svag og farlig'], [/pH ca\. 8,7/, 'slutpunktet for eddikesyre'], [/mg KOH pr\. gram olie/, 'syretallet']]) t.sand(p.test(x), 'teksten: ' + n);
    t.lig(await page.evaluate(() => [...document.querySelectorAll('#view-sb a[href^="http"]')].filter(a => a.target !== '_blank' || !/noopener/.test(a.rel)).length), 0, 'kilderne åbner i en ny fane'); const tegn = await page.evaluate(() => Object.keys(window).filter(k => /^(nb_|sb|initNeutral)/.test(k) && typeof window[k] === 'function').flatMap(k => String(window[k]).match(/(['`])[^'`\n]*brint[^'`\n]*\1/gi) || [])); t.sand(!/brint/i.test(x) && !tegn.length, 'grundstoffet hedder hydrogen hele vejen, også på tegningerne ' + tegn.join(' ')); A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- skærmene ---------- */
  const plads = async ([w, h]) => {
    const {page, ctx, fejl} = await A.aaben(b, w, h); for(const [k, cv] of [['ph', 'sbPhCv'], ['stof', 'sbMolCv'], ['styrke', 'sbStCv'], ['fort', 'sbFoCv'], ['opg', 'sbNeCv']]){ await A.vis(page, ['sb', k]); await page.waitForTimeout(90); const m = await page.evaluate(([k, cv]) => { const r = document.getElementById(cv).getBoundingClientRect(), v = [...document.querySelectorAll('#ufp-sb-' + k + ' button')].filter(e => e.getClientRects().length && e.scrollWidth > e.clientWidth + 1); return {bund:Math.round(r.bottom), over:document.documentElement.scrollWidth - innerWidth, knap:v.length}; }, [k, cv]); t.sand(m.bund <= h, `${w}×${h}, ${k}: hele tegningen er på skærmen (${m.bund})`); t.sand(m.over <= 0 && !m.knap, `${w}×${h}, ${k}: intet er for bredt`); t.lig(await page.evaluate(KANT, [cv, null]), 0, `${w}×${h}, ${k}: intet er skåret af`); }
    A.ingenFejl(t, fejl); await ctx.close();
  };
  const lille = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 390, 844, {ctx:{isMobile:true, hasTouch:true}}); for(const k of ['ph', 'stof', 'styrke', 'fort', 'moed', 'anlaeg', 'opg']){ await A.vis(page, ['sb', k]); await page.waitForTimeout(60); if(k === 'anlaeg') await KUN(page, '#sbAnOpg [data-nr="1"]'); t.lig(await page.evaluate(k => [document.documentElement.scrollWidth - innerWidth <= 0, [...document.querySelectorAll('#ufp-sb-' + k + ' .vak-svar button')].filter(e => e.getBoundingClientRect().right > innerWidth - 10).length], k), [true, 0], 'telefon, ' + k + ': intet stikker ud'); } A.ingenFejl(t, fejl); await ctx.close();
  };

  await Promise.all([ph(), stof(), styrke()]); await Promise.all([fort(), opg(), tekst()]); await Promise.all([...SKAERME.map(plads), lille()]);
  await b.close(); t.slut();
})();
