/* Koden: filen er hel, alle scripts kan læses, ingen funktion findes i to udgaver,
   knapperne kalder funktioner, der findes, og siden henter ikke noget fra nettet. */
const A = require('./app.cjs');
const vm = require('vm');

const t = A.test('01 kode');
const {html, liste, linje} = A.scripts();

t.sand(/^\s*<!doctype html>/i.test(html), 'index.html begynder ikke med <!DOCTYPE html>');
t.sand(/<\/html>\s*$/i.test(html), 'index.html slutter ikke med </html> — filen er måske klippet over');
t.lig(liste.map(s => s.navn), ['script 1', 'script 2', 'script 3', 'h log p'], 'de fire scripts: skriften, appen, det sidste og h log p');

liste.forEach(s => {
  try{ new vm.Script(s.kode, {filename:'index.html', lineOffset:s.linje - 1}); t.sand(true, ''); }
  catch(e){ t.sand(false, `${s.navn} kan ikke læses: ${e.message} (${(e.stack.match(/index\.html:\d+/) || [''])[0]})`); }
});

/* To funktioner med samme navn: den sidste vinder, så en rettelse i den første gør ingenting. */
const set = {};
liste.forEach(s => {
  const side = s.navn === 'h log p' ? 'h log p: ' : '';
  s.kode.split('\n').forEach((l, i) => {
    const m = /^(?:async )?function\*? ([\w$]+)\s*\(/.exec(l);
    if(m) (set[side + m[1]] = set[side + m[1]] || []).push(s.linje + i);
  });
});
t.sand(Object.keys(set).length > 900, 'fandt kun ' + Object.keys(set).length + ' funktioner — kontrollen virker ikke');
t.lig(Object.entries(set).filter(([, l]) => l.length > 1).map(([n, l]) => `${n} (linje ${l.join(' og ')})`), [], 'funktioner i to udgaver');

const ude = [...html.matchAll(/<(?:script|img|iframe|source|audio|video|embed)\b[^>]*\bsrc\s*=\s*["'](?:https?:)?\/\/[^"']*|<link\b[^>]*\bhref\s*=\s*["'](?:https?:)?\/\/[^"']*|@import\s[^;]*|url\(\s*["']?(?:https?:)?\/\/[^)]*/gi)]
  .map(m => 'linje ' + linje(m.index) + ': ' + m[0].slice(0, 90));
t.lig(ude, [], 'filer, der hentes fra nettet');

/* on…="navn(" i siden og i de skabeloner, koden skriver ud fra */
const kald = s => [...new Set([...s.matchAll(/\son(?:click|input|change|keydown|keyup|submit|toggle)=\\?["']\s*([A-Za-z_$][\w$]*(?:\.[\w$]+)?)\(/g)].map(m => m[1]))];

(async () => {
  const b = await A.browser();
  const {page, fejl} = await A.aaben(b, 1366, 768);
  const ph = html.indexOf('id="phlogpSrc"');
  const mangler = n => { try{ return typeof (0, eval)(n) !== 'function'; }catch(e){ return true; } };
  const tjek = async (ramme, tekst, hvor, mindst) => {
    const n = kald(tekst).filter(x => x !== 'if' && !x.startsWith('event.'));
    t.sand(n.length >= mindst, hvor + ': fandt kun ' + n.length + ' knap-funktioner — kontrollen virker ikke');
    const r = await ramme.evaluate(([n, f]) => n.filter((0, eval)('(' + f + ')')), [n, mangler.toString()]);
    t.lig(r, [], hvor + ': knapper, der kalder en funktion, som ikke findes');
  };
  await tjek(page, html.slice(0, ph), 'appen', 100);
  await tjek(await A.hlogp(page), html.slice(ph), 'h log p', 1);
  t.lig(await page.evaluate(() => { const c = {}; document.querySelectorAll('[id]').forEach(e => c[e.id] = (c[e.id] || 0) + 1);
    return Object.keys(c).filter(k => c[k] > 1); }), [], 'samme id brugt to gange');
  A.ingenFejl(t, fejl);
  await b.close();
  t.slut();
})();
