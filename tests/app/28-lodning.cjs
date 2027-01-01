/* Test 28: Lodning og svejsning. Facit for samlingerne, loddet, baggassen, flammen og fejlene i maskinrummet
   står her, så appens egne svar bliver holdt op mod noget andet end sig selv. */
const A = require('./app.cjs');
const SKAERME = [[1366, 680], [1536, 730], [1920, 950], [1280, 640]];

/* holder samlingen? rækker: kobber–kobber, kobber–messing, kobber–stål, stål–stål. Søjler: fosforlod uden og med flusmiddel, sølvlod med */
const HOLDER = [[1, 1, 1], [0, 1, 1], [0, 0, 1], [0, 0, 1]];
/* [spalte i 1/100 mm, flammen, kobberet, overskrift, fyldt i orden] */
const FUGER = [[10, 'hel', 'ren', 'Hele fugen er fyldt', 1], [3, 'hel', 'ren', 'Hele fugen er fyldt', 1], [20, 'hel', 'ren', 'Hele fugen er fyldt', 1], [2, 'hel', 'ren', 'For trang', 0], [21, 'hel', 'ren', 'For stor spalte', 0], [50, 'hel', 'ren', 'For stor spalte', 0],
  [10, 'kant', 'ren', 'Loddet standsede ved kanten', 0], [10, 'stang', 'ren', 'En klat på koldt kobber', 0], [10, 'hel', 'sort', 'Loddet perler af', 0], [10, 'kant', 'sort', 'Loddet perler af', 0]];
const FEJL = ['mano', 'n2', 'acet', 'kasse', 'luft', 'slukker', 'stang'], IORDEN = ['oxy', 'brille'];
const GIFTIG = {R134a:1, R32:1, R22:1, R290:0, R744:0};
/* det, der ville røbe svaret, hvis det stod fremme, før der er gættet */
const ROEBER = {maal:/kun loddet|metalbinding|loddet smelter/i, fuge:/kapillar|\bsug|trækker/i, nitro:/glødeskal|kobberoxid|sort skal/i, flamme:/fra luften|5 O₂ fra/i, metode:/afgiver oxygen|aktiv|2 CO + O₂|glasøer/i, svejs:/væk|når smelten|porer/i, lys:/70 %|minus til plus|smelter/i};

/* går antallet af atomer op på begge sider? */
const SUB = '₀₁₂₃₄₅₆₇₈₉';
function atomer(led){
  led = led.trim(); const m = led.match(/^(\d*)(½?)\s*(.+)$/), gange = (m[1] ? +m[1] : m[2] ? 0 : 1) + (m[2] ? .5 : 0), s = m[3], ud = {}, stak = [ud];
  const re = /([A-Z][a-z]?)([₀-₉]*)|(\()|\)([₀-₉]*)/g, tal = q => q ? +[...q].map(c => SUB.indexOf(c)).join('') : 1; let x;
  while((x = re.exec(s))){
    if(x[3]) stak.push({});
    else if(x[1]){ const o = stak[stak.length - 1]; o[x[1]] = (o[x[1]] || 0) + tal(x[2]); }
    else { const o = stak.pop(), u = stak[stak.length - 1]; for(const k in o) u[k] = (u[k] || 0) + o[k]*tal(x[4]); }
  }
  for(const k in ud) ud[k] *= gange; return ud;
}
function stemmer(r){
  const [v, h] = r.split('→').map(q => q.split(' + ').map(atomer).reduce((a, b) => { for(const k in b) a[k] = (a[k] || 0) + b[k]; return a; }, {}));
  return Object.keys(Object.assign({}, v, h)).every(k => Math.abs((v[k] || 0) - (h[k] || 0)) < 1e-9);
}
/* alt, der bliver skrevet og malet på ét lærred i ét billede */
const LAES = id => { const g = CanvasRenderingContext2D.prototype, ft = g.fillText, fr = g.fillRect, f = g.fill, T = [], sort = []; const se = q => { if(q.fillStyle === '#0b0807') sort.push(q.getTransform().f); };
  g.fillText = function(s){ T.push(String(s)); return ft.apply(this, arguments); }; g.fillRect = function(x, y){ if(this.fillStyle === '#0b0807') sort.push(y*this.getTransform().a); return fr.apply(this, arguments); }; g.fill = function(){ se(this); return f.apply(this, arguments); };
  lodTegn(id); g.fillText = ft; g.fillRect = fr; g.fill = f; const H = document.getElementById(id).height; return {tekst:T, oppe:sort.filter(y => y < H/2).length, nede:sort.filter(y => y >= H/2).length}; };
/* baggas-tegningen på et bestemt tidspunkt: oxygen-tallene, O₂-molekylerne og flammerne i hvert rør */
const RØR = t => { const s = LOD.sc.lodNiCv, H = s.H, foer = {t:s.t, koer:s.koer}, o2 = lodO2m, fl = lodFlamme, g = CanvasRenderingContext2D.prototype, ft = g.fillText, ud = {o2:[0, 0], flamme:[0, 0], tekst:[], pct:[]};
  s.t = t; s.koer = false; window.lodO2m = function(c, x, y){ if(x > 0 && x < s.B*.94) ud.o2[y < H/2 ? 0 : 1]++; return o2.apply(this, arguments); }; window.lodFlamme = function(c, x, y){ if(c.globalAlpha > .05) ud.flamme[y < H/2 ? 0 : 1]++; return fl.apply(this, arguments); };
  g.fillText = function(q){ ud.tekst.push(String(q)); const m = /^oxygen: (.+) %$/.exec(q); if(m) ud.pct.push(m[1]); return ft.apply(this, arguments); };
  lodTegn('lodNiCv'); window.lodO2m = o2; window.lodFlamme = fl; g.fillText = ft; Object.assign(s, foer); return ud; };
/* spol frem til lige før slut, og lad appen selv spille det sidste */
const SPOL = async (page, id) => { await page.evaluate(id => { const s = LOD.sc[id]; s.t = Math.max(s.t, s.slut - .08); }, id); await page.waitForFunction(id => LOD.sc[id].t >= LOD.sc[id].slut, id, {timeout:15000}); };
const slut = (page, id) => page.waitForFunction(id => LOD.sc[id].t >= LOD.sc[id].slut, id, {timeout:60000});
const skyd = (page, id, v) => page.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input', {bubbles:true})); }, [id, v]);
const txt = (page, id) => page.evaluate(id => document.getElementById(id).innerText.replace(/\s+/g, ' ').trim(), id);
const klas = (page, id) => page.evaluate(id => document.getElementById(id).className, id);

(async () => {
  const t = A.test('28 lodning'), b = await A.browser();

  /* ---------- fanen ligger under Køleteknik og åbnes med musen ---------- */
  const fane = async () => {
    const {page, ctx, fejl, net} = await A.aaben(b, 1366, 680); await A.vis(page, ['fridge', null]); await page.waitForTimeout(80); await A.mus(page, '#tab-lod');
    t.sand(await page.evaluate(() => document.getElementById('view-lod').getClientRects().length > 0 && document.querySelector('#tab-lod').classList.contains('active')), 'fanen åbner under Køleteknik');
    t.lig(await page.evaluate(() => document.querySelectorAll('#ufr-lod .uf-knap').length), 11, 'fanen har elleve afsnit');
    t.sand(await page.evaluate(() => /Baggas/.test(document.getElementById('ufr-lod').innerText)), 'baggas er et afsnit for sig');

    /* temperaturen: hvad er smeltet i de tre samlinger? */
    await A.vis(page, ['lod', 'maal']); const dom = () => page.evaluate(() => document.getElementById('lodMaalCv').getAttribute('aria-label').split(/(?:Blødlodning|Hårdlodning|Svejsning): /).slice(1).map(q => q.trim().replace(/\.$/, '')));
    const T = async v => { await skyd(page, 'lodT', v); return dom(); };
    t.lig(await T(200), ['Alt er fast', 'Alt er fast', 'Stålet er fast'], '200 °C: intet smelter');
    t.lig(await T(260), ['Loddet flyder, kobberet er fast', 'Alt er fast', 'Stålet er fast'], '260 °C: kun tinloddet');
    await page.evaluate(() => document.getElementById('lodTny').click()); await T(750); t.lig((await dom())[1], 'Loddet flyder, kobberet er fast', '750 °C: hårdloddet flyder, før det hele er smeltet'); t.lig((await T(20))[1], 'Samlet: loddet er størknet i fugen', '750 °C var nok til hårdloddet'); await T(260);
    t.lig(await T(820), ['Loddet flyder, kobberet er fast', 'Loddet flyder, kobberet er fast', 'Stålet er fast'], '820 °C: hårdloddet flyder, kobberet er fast');
    t.lig(await T(20), ['Samlet: loddet er størknet i fugen', 'Samlet: loddet er størknet i fugen', 'Stålet er fast'], 'kølet igen: de to loddede er samlet, stålet er ikke');
    const v = await T(1150); t.sand(/ødelagt/.test(v[0]) && /ødelagt/.test(v[1]) && v[2] === 'Stålet er fast', '1.150 °C: kobberet er smeltet, stålet er fast');
    t.lig((await T(1560))[2], 'Stålet smelter og flyder sammen', '1.560 °C: stålet smelter'); t.lig(await T(20), ['Hul i røret', 'Hul i røret', 'Svejst: nu er det ét stykke stål'], 'et smeltet kobberrør bliver ikke helt igen');
    await A.mus(page, '#lodTny'); t.lig(await dom(), ['Alt er fast', 'Alt er fast', 'Stålet er fast'], '»Nye samlinger« begynder forfra');
    await A.mus(page, '#lodTvalg [data-v="250"]'); await page.waitForFunction(() => LOD.T === 250, null, {timeout:10000}); t.lig((await dom())[0], 'Loddet flyder, kobberet er fast', 'knappen 250 °C fører temperaturen derop');
    t.sand((await page.evaluate(LAES, 'lodMaalCv')).tekst.some(s => /450|blødlodning/.test(s)), 'grænsen mellem blødlodning og hårdlodning står på termometeret');

    /* flammen: 2 C₂H₂ skal have 5 O₂, uanset hvor de kommer fra */
    await A.vis(page, ['lod', 'flamme']); const gulv = await page.evaluate(() => [+document.getElementById('lodO2').min, +document.getElementById('lodO2').max]);
    t.lig(ROEBER.flamme.exec((await page.evaluate(LAES, 'lodFlamCv')).tekst.join(' ')), null, 'tegningen siger ikke, hvor resten af oxygenet kommer fra, før der er gættet');
    await A.mus(page, '#lodEmne [data-v="fe"]'); await page.evaluate(() => gaetVaelg('lodflamme', 0)); let skaeve = 0; const typer = new Set();
    for(let r = gulv[0]; r <= gulv[1]; r += 5){ await skyd(page, 'lodO2', r); const m = (await page.evaluate(LAES, 'lodFlamCv')).tekst.map(s => s.match(/^([\d,]+) fra (flasken|luften)$/)).filter(Boolean).map(m => +m[1].replace(',', '.'));
      if(m.length !== 2 || Math.abs(m[0] + m[1] - 5) > .101 || Math.abs(m[0] - 2*r/100) > .051) skaeve++;
      const ud = await txt(page, 'lodFlamUd'), vent = r < 95 ? /Karburerende/ : r <= 115 ? /Neutral/ : /Oxiderende/; typer.add(vent.source); if(!vent.test(ud) || (await klas(page, 'lodFlamUd')).includes('god') !== (r >= 95 && r <= 115)) skaeve++; }
    t.lig(skaeve, 0, 'flammen: oxygen fra flasken og fra luften giver 5 i alt, og navnet passer, for alle stillinger'); t.lig(typer.size, 3, 'skyderen når alle tre flammer');
    t.sand(/aldrig løbe i kobberrør/.test(await page.evaluate(() => document.getElementById('ufp-lod-flamme').innerText)), 'advarslen om acetylen i kobberrør står der');
    A.ingenFejl(t, fejl); t.lig(net, [], 'fanen henter ikke noget fra nettet'); await ctx.close();
  };

  /* ---------- loddefugen ---------- */
  const fuge = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 680); await A.vis(page, ['lod', 'fuge']); await page.waitForTimeout(80);
    t.sand(!/^[✓✗]/.test(await txt(page, 'lodFugeUd')), 'fugen: dommen venter, til der er loddet'); await skyd(page, 'lodSp', 10); await A.mus(page, '#lodFugeGo'); await page.waitForTimeout(400);
    t.sand(/på vej/.test(await txt(page, 'lodFugeUd')), 'fugen: der står, at loddet er på vej'); await slut(page, 'lodFugeCv'); t.sand(/Hele fugen er fyldt/.test(await txt(page, 'lodFugeUd')), 'fugen: filmen spiller til ende af sig selv');
    for(const [sp, varm, ren, h, ok] of FUGER){
      await skyd(page, 'lodSp', sp); await A.mus(page, '#lodVarm [data-v="' + varm + '"]'); await A.mus(page, '#lodRen [data-v="' + ren + '"]');
      t.sand(!/^[✓✗]/.test(await txt(page, 'lodFugeUd')), h + ': et nyt valg er uloddet igen'); await A.mus(page, '#lodFugeGo'); await SPOL(page, 'lodFugeCv');
      const u = await txt(page, 'lodFugeUd'), hvor = sp/100 + ' mm, ' + varm + ', ' + ren + ': '; t.sand(u.startsWith((ok ? '✓ ' : '✗ ') + h + '.'), hvor + h + ' (' + u.slice(0, 40) + ')'); t.lig((await klas(page, 'lodFugeUd')).includes('god'), !!ok, hvor + 'farven passer');
      const s = u.match(/Suget er ([\d,.]+)( %)?/); if(s){ const v = +s[1].replace(',', '.')/(s[2] ? 100 : 1); t.sand(Math.abs(v/(10/sp) - 1) < .06, hvor + 'halv spalte giver dobbelt sug (' + s[0] + ')'); }
    }
    A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- vælg loddet: 12 felter ---------- */
  const SKEMA = {'1-1':'ZnO + B₂O₃ → Zn(BO₂)₂', '1-2':'ZnO + B₂O₃ → Zn(BO₂)₂', '2-0':'3 Fe + P → Fe₃P', '2-2':'FeO + B₂O₃ → Fe(BO₂)₂', '0-0':'2 P + 5 CuO → P₂O₅ + 5 Cu'};
  const valg = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 680); await A.vis(page, ['lod', 'valg']); await page.waitForTimeout(80); let n = 0, ret = 0;
    t.lig(await page.evaluate(() => [...document.querySelectorAll('#lodSkema button')].map(e => e.innerText).join('')), '?'.repeat(12), 'skemaet røber ikke noget fra starten');
    t.lig(await page.evaluate(K => K.map(k => { const [i, j] = k.split('-'); return LOD_RX[LOD_SVAR[i][j][3]]; }), Object.keys(SKEMA)), Object.values(SKEMA), 'skemaet handler om det oxid, teksten nævner'); t.sand(/[Kk]ompressorens studse/.test(await page.evaluate(() => LOD_SVAR[2][0][2])), 'kompressorens studse kan være stål med kobber udenpå');
    for(let i = 0; i < 4; i++) for(let j = 0; j < 3; j++){
      const id = i + '-' + j, gaet = (i*3 + j) % 2, hvor = 'felt ' + id + ': '; await A.mus(page, '#lodSkema [data-v="' + id + '"]');
      t.sand(!/✓|✗/.test(await page.evaluate(() => document.getElementById('lodValgUd').innerText + document.querySelector('#lodSkema .on').innerText)), hvor + 'svaret venter på gættet');
      await A.mus(page, '#lodSpg [data-v="' + gaet + '"]'); if(n) await SPOL(page, 'lodValgCv'); else { await page.waitForTimeout(300); t.lig(await page.evaluate(id => document.querySelector('#lodSkema [data-v="' + id + '"]').innerText, id), '?', 'svaret kommer først, når loddet er størknet'); await slut(page, 'lodValgCv'); }
      n++; if(gaet === HOLDER[i][j]) ret++;
      const s = await page.evaluate(id => ({celle:document.querySelector('#lodSkema [data-v="' + id + '"]').innerText, ud:document.getElementById('lodValgUd').innerText, god:document.getElementById('lodValgUd').classList.contains('god'), mrk:document.getElementById('opgmrk-lod').innerText}), id);
      t.lig(s.celle, HOLDER[i][j] ? '✓ holder' : '✗ holder ikke', hvor + 'dommen'); t.lig([s.god, /Du havde ret/.test(s.ud)], [gaet === HOLDER[i][j], gaet === HOLDER[i][j]], hvor + 'gættet bliver bedømt rigtigt');
      const tegn = (await page.evaluate(LAES, 'lodValgCv')).tekst; t.lig(tegn.includes('✓ holder'), !!HOLDER[i][j], hvor + 'tegningen siger det samme'); if(j < 2 && i > 1) t.sand(tegn.some(s => /Fe₃P/.test(s)), hvor + 'det sprøde lag er tegnet');
    }
    t.sand(new RegExp(ret + ' af 12').test(await txt(page, 'lodSkemaTxt')) && /sølvlod med flusmiddel/.test(await txt(page, 'lodSkemaTxt')), 'reglen og antal rigtige (' + ret + ') står der til sidst'); t.sand(/12/.test(await txt(page, 'opgmrk-lod')), 'mærket viser, at alle 12 er løst');
    /* tastatur: fokus bliver ved spørgsmålet */
    await page.evaluate(() => { LOD.proevet = {}; lodValgNy(); }); await page.focus('#lodSpg [data-v="1"]'); await page.keyboard.press('Enter'); t.lig(await page.evaluate(() => document.activeElement.dataset.v), 'igen', 'tastaturet følger med til »Se igen«');
    A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- baggas ---------- */
  const baggas = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 680); await A.vis(page, ['lod', 'nitro']); await page.waitForTimeout(80);
    t.lig(await page.evaluate(() => document.querySelectorAll('#lodNiGas button').length), 4, 'baggassen kan bruges på fire måder');
    for(const [k, h, skal, dom] of [['stille', '✓ rent', 0, /blankt indvendigt/], ['skyl', '✗ glødeskal', 1, /Skyl røret igennem først/], ['tidlig', '✗ glødeskal', 1, /til røret er kølet af/], ['tryk', '✗ utæt', 0, /hold den anden ende åben/]]){
      await A.mus(page, '#lodNiGas [data-v="' + k + '"]'); const foer = await page.evaluate(LAES, 'lodNiCv'); t.lig([foer.oppe, foer.nede], [0, 0], k + ': ingen glødeskal, før der er loddet');
      await A.mus(page, '#lodNiGo'); if(k === 'stille') await slut(page, 'lodNiCv'); else await SPOL(page, 'lodNiCv');
      const m = await page.evaluate(LAES, 'lodNiCv'), u = await txt(page, 'lodNiTxt'); t.sand(m.tekst.includes('✗ stoppet') && m.tekst.includes(h), k + ': dommen på begge rør'); t.sand(dom.test(u) && u.startsWith(h[0]), k + ': forklaringen (' + u.slice(0, 50) + ')');
      t.sand(m.oppe > 10, k + ': der er glødeskal i røret uden baggas (' + m.oppe + ')'); t.lig(m.nede > 0, !!skal, k + ': glødeskal i røret med baggas (' + m.nede + ')');
      /* er luften ude, når flammen bliver tændt efter 3 sekunder? */
      const start = await page.evaluate(RØR, .05), foerild = await page.evaluate(RØR, 2.9), ild = await page.evaluate(RØR, 3.15), koel = await page.evaluate(RØR, 10.8), rent = k !== 'skyl';
      t.lig(start.pct, ['21', '21'], k + ': der er luft i begge rør fra starten'); t.sand(start.o2[0] > 3 && start.o2[1] > 3, k + ': O₂ er tegnet i begge rør fra starten'); t.lig([foerild.flamme, ild.flamme], [[0, 0], [1, 1]], k + ': flammen bliver først tændt efter skylningen');
      t.lig(ild.pct, ['21', rent ? 'under 1' : '21'], k + ': oxygen i rørene, når flammen er tændt'); t.lig(ild.o2[1] === 0, rent, k + ': O₂-molekylerne passer med tallet (' + ild.o2[1] + ')'); t.lig(koel.pct[1], k === 'tidlig' ? '21' : 'under 1', k + ': oxygen i røret, mens det køler');
      t.sand(ild.tekst.includes(k === 'tryk' ? 'for meget' : '1–3 L/min') && (k !== 'tidlig' || koel.tekst.includes('lukket')), k + ': flowmåleren viser det, der er valgt');
    }
    t.lig(await page.evaluate(() => [...document.querySelectorAll('#lodNiTrin button')].map(e => e.textContent.replace(/^\d+\W+/, ''))), ['Skyl', 'Lod', 'Køl af', 'Start anlægget'], 'de fire trin i rækkefølge');
    for(const i of [0, 1, 2, 3]){ await A.mus(page, '#lodNiTrin [data-v="' + i + '"]'); await page.waitForTimeout(60); t.lig(await page.evaluate(() => [...document.querySelectorAll('#lodNiTrin [aria-pressed="true"]')].map(e => e.dataset.v).join()), String(i), 'trin ' + (i + 1) + ' kan vælges'); }
    await page.evaluate(() => gaetVaelg('lodnitro', 0)); t.sand(await page.evaluate(() => { const e = document.querySelector('#ufp-lod-nitro .gaet-forkl').innerText; return /Skyl/.test(e) && /1–3 liter i minuttet/.test(e) && /åben/.test(e) && /kølet af/.test(e); }), 'fremgangsmåden: skyl, svag strøm, åben ende, til røret er kølet af');
    A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- TIG: 12 kombinationer af rør, gas og baggas ved en strøm, der passer (test 30 prøver strømmen) ---------- */
  const svejs = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 680); await A.vis(page, ['lod', 'svejs']); await page.waitForTimeout(80); await skyd(page, 'lodSvA', 75); let n = 0;
    for(const ror of ['sort', 'rustfri']) for(const gas of ['argon', 'blaes', 'ingen']) for(const bag of ['luft', 'argon']){
      await A.mus(page, '#lodSvRor [data-v="' + ror + '"]'); await A.mus(page, '#lodSvGas [data-v="' + gas + '"]'); await A.mus(page, '#lodSvBag [data-v="' + bag + '"]'); await A.mus(page, '#lodSvGo'); if(n++) await SPOL(page, 'lodSvCv'); else await slut(page, 'lodSvCv');
      const u = await txt(page, 'lodSvUd'), hvor = [ror, gas, bag].join('/') + ': ', ok = gas === 'argon' && !(ror === 'rustfri' && bag === 'luft'), T = (await page.evaluate(LAES, 'lodSvCv')).tekst;
      t.lig((await klas(page, 'lodSvUd')).includes('god'), ok, hvor + 'dommen'); t.sand(gas === 'argon' ? /✓ Tæt svejsning/.test(u) : /✗ Porer/.test(u), hvor + 'porer kun uden dækgas'); t.lig(/✗ Roden er sort/.test(u), ror === 'rustfri' && bag === 'luft', hvor + 'sort rod kun i rustfrit uden baggas');
      t.lig([T.includes('tæt'), T.includes('porer'), T.some(s => /sidder i oxidet/.test(s)), T.some(s => /stadig i stålet/.test(s))], [gas === 'argon', gas !== 'argon', ror === 'rustfri' && bag === 'luft', ror === 'rustfri' && bag === 'argon'], hvor + 'tegningen siger det samme');
    }
    A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- før du tænder ---------- */
  /* et klik midt på tingen: den første figur i den */
  const ting = async (page, id) => { const p = await page.evaluate(id => { const r = document.querySelector('.lod-ting[data-id="' + id + '"] :is(rect,circle,path)').getBoundingClientRect(), x = r.left + r.width*(id === 'brille' ? .25 : .5), y = r.top + r.height/2, e = document.elementFromPoint(x, y); return {x, y, ramt:e && e.closest('.lod-ting') ? e.closest('.lod-ting').dataset.id : ''}; }, id);
    t.lig(p.ramt, id, id + ': kan rammes med musen'); await page.mouse.click(p.x, p.y); };
  const rum = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 680); await A.vis(page, ['lod', 'foer']); await page.waitForTimeout(80);
    t.lig((await page.evaluate(() => [...document.querySelectorAll('.lod-ting')].map(e => e.dataset.id))).sort(), FEJL.concat(IORDEN).sort(), 'ni ting kan vælges i maskinrummet'); t.sand(!/fejl|orden/.test(await page.evaluate(() => [...document.querySelectorAll('.lod-ting')].map(e => e.getAttribute('aria-label')).join())), 'navnene røber ikke, hvad der er galt');
    /* hvad kan ses: fejlen (a) eller det rettede (b)? */
    const ser = () => page.evaluate(() => { const v = e => getComputedStyle(e).visibility === 'visible' && +getComputedStyle(e).opacity > .9; return {ting:Object.fromEntries([...document.querySelectorAll('.lod-ting')].filter(g => g.querySelector('.lodr-a')).map(g => [g.dataset.id, (v(g.querySelector('.lodr-a')) ? 'a' : '') + (v(g.querySelector('.lodr-b')) ? 'b' : '')])), ild:v(document.querySelector('.lodr-taendt')), viser:getComputedStyle(document.querySelector('.lodr-viser')).transform === 'none'}; });
    const alle = v => Object.fromEntries(FEJL.map(id => [id, v])), F0 = await ser(); t.lig(Object.entries(F0.ting).sort(), Object.entries(alle('a')).sort(), 'fra starten viser billedet alle syv fejl'); t.lig([F0.ild, F0.viser], [false, true], 'brænderen er slukket, og manometeret viser tryk');
    let n = 0; for(const id of ['oxy'].concat(FEJL, 'brille')){ const er = FEJL.includes(id); if(id === 'kasse' || id === 'stang'){ await page.focus('.lod-ting[data-id="' + id + '"]'); await page.keyboard.press(id === 'kasse' ? 'Enter' : ' '); } else await ting(page, id);
      if(er) n++; const u = await txt(page, 'lodFejlUd'); t.sand(u.startsWith(er ? '✗' : '✓'), id + ': ' + (er ? 'er en fejl' : 'er i orden') + ' (' + u.slice(0, 40) + ')'); t.sand((await txt(page, 'lodFundet')).startsWith(n + ' af 7'), id + ': tælleren viser ' + n); t.lig(/Alle syv/.test(u), n === 7, id + ': alle syv er fundet'); if(n === 6 && er){ await page.waitForTimeout(2300); t.lig((await ser()).ild, false, 'brænderen er slukket, til den sidste fejl er rettet'); } }
    await page.waitForTimeout(2400); const F1 = await ser(); t.lig(Object.entries(F1.ting).sort(), Object.entries(alle('b')).sort(), 'alle syv er rettet på billedet'); t.lig([F1.ild, F1.viser], [true, false], 'brænderen er tændt, og manometeret er gået i nul');
    await A.mus(page, '#lodFundet button'); await page.waitForTimeout(2400); const F2 = await ser(); t.sand((await txt(page, 'lodFundet')).startsWith('0 af 7') && !F2.ild && Object.values(F2.ting).every(q => q === 'a'), '»Forfra« stiller billedet tilbage');
    /* molekylerne: antal, bindinger og atomer på hver side */
    const MOL = () => { const st = [...document.querySelectorAll('#lodKmUd .lod-st')], V = {C:4, O:2, F:1, H:1, Cl:1}, sum = {}; let side = 1, skaeve = '', antal = true;
      document.querySelectorAll('#lodKmUd .lod-molr > *').forEach(e => { if(e.tagName === 'I'){ if(e.textContent === '→') side = -1; return; } const m = lodStof(e.dataset.f), n = +e.dataset.n; if(e.querySelectorAll('canvas').length !== n) antal = false;
        m.at.forEach((a, i) => { sum[a.el] = (sum[a.el] || 0) + side*n; const v = m.b.filter(b => b[0] === i || b[1] === i).reduce((q, b) => q + b[2], 0); if(v !== V[a.el]) skaeve += e.dataset.f + ':' + a.el + v + ' '; }); });
      return {n:st.length, stof:st.map(e => e.dataset.n + e.dataset.f), gift:st.filter(e => e.classList.contains('gift')).map(e => e.dataset.f), sum, skaeve, antal, pil:side < 0}; };
    for(const r in GIFTIG){ await page.evaluate(r => document.querySelector('#lodKm [data-v="' + r + '"]').click(), r); { const m = await page.evaluate(MOL); t.lig([m.n, m.antal, m.skaeve, m.gift.length], [1, true, '', 0], r + ': før gættet er kun kølemidlet tegnet'); } t.sand(!/→|giftig i sig|er giftig\./.test(await txt(page, 'lodKmUd')), r + ': svaret venter på gættet'); await page.evaluate(() => document.querySelector('#lodKmUd [data-v="1"]').click()); const u = await txt(page, 'lodKmUd'); t.sand(GIFTIG[r] ? /✓ Rigtigt\. Røgen er giftig\./.test(u) : /✗ Forkert\. Røgen er ikke giftig i sig selv\./.test(u), r + ': røgen er ' + (GIFTIG[r] ? '' : 'ikke ') + 'giftig'); const m = await page.evaluate(MOL);
      t.lig([m.skaeve, m.antal], ['', true], r + ': bindingerne og antallet af molekyler passer'); t.lig(m.gift.length > 0, !!GIFTIG[r], r + ': de giftige stoffer er markeret (' + m.gift.join() + ')'); if(m.pil) t.sand(Object.values(m.sum).every(v => v === 0) && m.n > 2, r + ': molekylerne går op: ' + m.stof.join(' ')); else t.lig(r, 'R744', 'kun CO₂ reagerer ikke'); }
    A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- skemaerne stemmer, kilderne er der, og forklaringerne venter på gættet ---------- */
  const tekst = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 1366, 680);
    for(const k in ROEBER){ await A.vis(page, ['lod', k]); await page.waitForTimeout(60);
      const foer = await page.evaluate(k => { const p = document.getElementById('ufp-lod-' + k), g = p.querySelector('[id^="gaet-"]'), f = p.querySelector('.gaet-forkl'), s = g.style.display; g.style.display = 'none'; const x = p.innerText; g.style.display = s; return {x, f:f.getClientRects().length, svar:g.querySelectorAll('.gaet-svar button').length}; }, k);
      t.lig([foer.f, foer.svar], [0, 4], k + ': forklaringen venter på gættet'); t.lig(ROEBER[k].exec(foer.x), null, k + ': teksten før gættet røber ikke svaret');
      await page.click('#ufp-lod-' + k + ' .gaet-svar button:nth-child(2)'); t.sand(await page.evaluate(k => document.querySelector('#ufp-lod-' + k + ' .gaet-forkl').getClientRects().length > 0, k), k + ': forklaringen kommer, når der er gættet');
      t.sand(await page.evaluate(k => { const p = document.getElementById('ufp-lod-' + k), q = s => p.querySelector(s).getBoundingClientRect(); return q('.lod-f').right <= q('.lod-h').left && q('.lod-f').top >= q('.lod-v').bottom && q('.lod-f').top - q('.lod-v').bottom < 30; }, k), k + ': forklaringen ligger lige under tegningen, ved siden af svarene'); }
    const R = await page.evaluate(() => { const ud = Object.values(LOD_RX).concat(LOD_KM.map(k => k.f)), re = /(?:[\dA-Z½(][\w₀-₉()½]*(?: [A-Z][\w₀-₉()]*)?(?: \+ )?)+ → [^.;:]+/g; document.querySelectorAll('#view-lod .lod-form').forEach(e => e.textContent.split('\n').forEach(l => ud.push(l)));
      ['argon'].forEach(() => { LOD.ror = 'rustfri'; LOD.bag = 'luft'; LOD.amp = 75; ud.push(lodSvDom().R[2]); }); ud.push(lodFlamType(1.5).t.match(re)[0]); document.querySelectorAll('#view-lod .lod-form > *').forEach(e => ud.push(e.textContent));
      return [...new Set(ud.map(q => { const m = q.replace(/\u00a0/g, ' ').match(/[\d½]*\s?[A-Z][A-Za-z₀-₉()]*(?: \+ [\d½]*\s?[A-Z][A-Za-z₀-₉()]*)* → [\d½]*\s?[A-Z][A-Za-z₀-₉()]*(?: \+ [\d½]*\s?[A-Z][A-Za-z₀-₉()]*)*/); return m && m[0].trim(); }).filter(Boolean))]; });
    t.sand(R.length >= 17, 'reaktionsskemaerne er fundet (' + R.length + ')'); for(const r of R) t.sand(stemmer(r), 'atomerne går op: ' + r); t.sand(!stemmer('2 Cu + O₂ → 2 Cu₂O') && stemmer('CuO + B₂O₃ → Cu(BO₂)₂'), 'testen kan selv se et skema, der ikke stemmer');
    const L = await page.evaluate(() => { const rod = document.getElementById('view-lod'), s = LOD_FEJL.map(f => f.k || '').join(' '), d = document.createElement('div'); d.innerHTML = s; return {h:[...rod.querySelectorAll('a[href^="http"]'), ...d.querySelectorAll('a')].map(a => [a.href, a.target, a.rel]), x:(rod.textContent + ' ' + d.textContent).replace(/\s+/g, ' ')}; });
    t.sand(L.h.length >= 5 && L.h.every(q => /^https:/.test(q[0]) && q[1] === '_blank' && /noopener/.test(q[2])), 'kilderne åbner i et nyt vindue'); t.sand(L.h.every(q => !/copper\.org\/applications/.test(q[0])) && L.h.some(q => /copper\.org\/resource-library/.test(q[0])), 'henvisningerne til copper.org bruger de nye adresser');
    for(const p of [/1907\/2006.{0,12}, bilag XVII, punkt 23, stk\. 8/, /1978 af 27\/10\/2021, § 14, stk\. 1/, /2014\/68\/EU, bilag I, punkt 3\.1\.2/, /2024\/573, artikel 4, stk\. 1 .*artikel 8, stk\. 1/]) t.sand(p.test(L.x), 'henvisningen kan slås op: ' + p.source);
    const K = await page.evaluate(() => Object.fromEntries(LOD_FEJL.filter(f => f.k).map(f => [f.id, f.k.replace(/<[^>]*>/g, '')])));
    t.sand(/2024\/573, artikel 4, stk\. 1 .*artikel 8, stk\. 1/.test(K.mano) && /1907\/2006, bilag XVII, punkt 23, stk\. 8/.test(K.stang), 'i maskinrummet står henvisningen ved selve fejlen');
    A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- det hele kan ses på én skærm ---------- */
  const plads = async ([w, h]) => {
    const {page, ctx, fejl} = await A.aaben(b, w, h);
    for(const k of ['maal', 'fuge', 'valg', 'nitro', 'flamme', 'selv', 'metode', 'svejs', 'lys', 'gas', 'foer']){ await A.vis(page, ['lod', k]); await page.waitForTimeout(100);
      const m = await page.evaluate(k => { const p = document.getElementById('ufp-lod-' + k), r = e => e.getBoundingClientRect(), g = p.querySelector('.lod-kort').querySelector('.gaet-svar button:last-child'), s = p.querySelector('canvas,#lodRumSvg'); return {bund:Math.round(r(s).bottom), svar:g ? Math.round(r(g).bottom) : 0, side:document.documentElement.scrollWidth, b:Math.round(r(s).width), raek:new Set([...document.querySelectorAll('#faneraekke .tab')].filter(e => e.offsetParent).map(e => Math.round(r(e).top))).size}; }, k), hvor = w + '×' + h + ', ' + k + ': ';
      t.sand(m.bund <= h, hvor + 'tegningen er på skærmen (' + m.bund + ')'); t.sand(m.svar <= h, hvor + 'alle fire svar er på skærmen (' + m.svar + ')'); t.sand(m.side <= w && m.b > 300, hvor + 'siden er ikke bredere end skærmen'); t.lig(m.raek, 1, hvor + 'fanerne står på én linje'); }
    A.ingenFejl(t, fejl); await ctx.close();
  };

  /* ---------- telefon og færre bevægelser ---------- */
  const lille = async () => {
    const {page, ctx, fejl} = await A.aaben(b, 390, 844, {ctx:{isMobile:true, hasTouch:true}});
    for(const k of ['maal', 'fuge', 'valg', 'nitro', 'flamme', 'selv', 'metode', 'svejs', 'lys', 'gas', 'foer']){ await A.vis(page, ['lod', k]); await page.waitForTimeout(80); t.sand(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'telefon, ' + k + ': siden kan ikke skubbes sidelæns'); }
    A.ingenFejl(t, fejl); await ctx.close();
    const r = await A.aaben(b, 1366, 680, {ctx:{reducedMotion:'reduce'}});
    for(const [k, go, ud, cv, m] of [['fuge', 'lodFugeGo', 'lodFugeUd', 'lodFugeCv', /^[✓✗]/], ['nitro', 'lodNiGo', 'lodNiTxt', 'lodNiCv', /^✓/], ['metode', 'lodMetGo', 'lodMetUd', 'lodMetCv', /✓ Tæt/], ['svejs', 'lodSvGo', 'lodSvUd', 'lodSvCv', /^[✓✗]/], ['lys', 'lodLyGo', 'lodLyUd', 'lodLyCv', /^✓/]]){ await A.vis(r.page, ['lod', k]); await A.mus(r.page, '#' + go); t.sand(m.test(await txt(r.page, ud)), 'færre bevægelser, ' + k + ': resultatet står der med det samme'); await r.page.waitForTimeout(150); t.lig(await r.page.evaluate(() => LOD.raf), 0, 'færre bevægelser, ' + k + ': intet kører'); }
    A.ingenFejl(t, r.fejl); await r.ctx.close();
  };

  await Promise.all([(async () => { await fane(); await lille(); })(), (async () => { await fuge(); await rum(); })(), (async () => { await valg(); await tekst(); })(), baggas(), svejs(), (async () => { for(const s of SKAERME) await plads(s); })()]);
  await b.close(); t.slut();
})();
