/* Kører alle testene og samler resultatet. Se README.md i denne mappe.
     node alle.cjs            alle
     node alle.cjs quiz       kun filer med »quiz« i navnet
   Flere filer kører samtidig. Fejler én, slutter kørslen med kode 1, og siden bliver ikke udgivet. */
const cp = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');

const FILTER = process.argv[2] || '';
const MAKS = 4 * 60 * 1000;                                       // en fil, der hænger, stoppes
const SAMTIDIG = Math.max(1, Math.min(3, os.cpus().length - 1));
/* de langsomste først, så de ikke venter til sidst */
const TUNGE = ['06-mobil.cjs', '03-betjening.cjs', '02-faner.cjs'];

const filer = ['app', 'atomspil'].flatMap(m => fs.readdirSync(path.join(__dirname, m)).filter(f => /^\d\d-.*\.cjs$/.test(f)).map(f => path.join(m, f)))
  .filter(f => f.includes(FILTER))
  .sort((a, b) => (TUNGE.indexOf(path.basename(b)) >= 0) - (TUNGE.indexOf(path.basename(a)) >= 0) || a.localeCompare(b));
if(!filer.length){ console.log('Ingen testfiler passer til »' + FILTER + '«'); process.exit(1); }

const koe = filer.slice(), svar = [], start = Date.now();
function naeste(){
  const f = koe.shift();
  if(!f) return Promise.resolve();
  return new Promise(faerdig => {
    const t0 = Date.now(), p = cp.spawn(process.execPath, [path.join(__dirname, f)], {env:process.env});
    let ud = '', stoppet = false;
    const ur = setTimeout(() => { stoppet = true; p.kill('SIGKILL'); }, MAKS);
    p.stdout.on('data', d => ud += d); p.stderr.on('data', d => ud += d);
    p.on('close', kode => {
      clearTimeout(ur);
      if(stoppet) ud += `FEJL ${f}: stoppet efter ${MAKS / 60000} minutter\n`;
      svar.push({f, ok:kode === 0, ud:ud.trimEnd()});
      console.log(`${ud.trimEnd()}\n   (${f}, ${((Date.now() - t0) / 1000).toFixed(0)} s)`);
      faerdig(naeste());
    });
  });
}

Promise.all(Array.from({length:SAMTIDIG}, naeste)).then(() => {
  const fejl = svar.filter(s => !s.ok).sort((a, b) => a.f.localeCompare(b.f));
  const slut = fejl.length ? `${fejl.length} af ${svar.length} testfiler fejlede: ${fejl.map(s => s.f).join(', ')}` : `Alle ${svar.length} testfiler bestod`;
  console.log(`\n${slut} (${((Date.now() - start) / 1000).toFixed(0)} s)`);
  /* den samme besked øverst på kørslens side på GitHub */
  if(process.env.GITHUB_STEP_SUMMARY){
    const s = fejl.length
      ? `## ❌ Siden blev ikke udgivet\n\n${slut}. Den gamle udgave ligger der stadig.\n\n` + fejl.map(x => `**${x.f}**\n\n\`\`\`\n${x.ud.slice(0, 4000)}\n\`\`\`\n`).join('\n')
      : `## ✅ Testen er bestået\n\n${slut}.\n`;
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, s);
  }
  process.exit(fejl.length ? 1 : 0);
});
