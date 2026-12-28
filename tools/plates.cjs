// Prints the plates of every tower to a folder: node tools/plates.cjs out [tower ...]; then tools/pack.py packs them.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path')
const root = path.join(__dirname, 'print'), out = process.argv[2], only = process.argv.slice(3)
const SS = 2 // printed at twice the size, scaled down when packed
;(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(root, q.url.split('?')[0]); if (!fs.existsSync(f)) { r.writeHead(404); return r.end() } r.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript' }[path.extname(f)] }); r.end(fs.readFileSync(f)) }).listen(0)
  const port = srv.address().port, b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  await Promise.all((only.length ? only : ['amsterdam', 'cubism', 'manueline', 'glass', 'secession']).map(async k => {
    const d = path.join(out, k); fs.mkdirSync(d, { recursive: true }); const save = (n, u) => fs.writeFileSync(path.join(d, n + '.png'), Buffer.from(u.split(',')[1], 'base64'))
    const page = async () => { const p = await b.newPage(); p.on('pageerror', e => console.log(k, 'ERR', e.message)); p.on('console', m => m.type() === 'error' && console.log(k, m.text().slice(0, 600))); await p.goto(`http://localhost:${port}/plates.html`); await p.waitForFunction('window.ready'); p.meta = await p.evaluate(k => open_(k), k); return p }
    const p = await page(); fs.writeFileSync(path.join(d, 'meta.json'), JSON.stringify(p.meta))
    if (!process.env.FIGS) { save('wall', await p.evaluate(s => wall(136 * s, false), SS)); save('depth', await p.evaluate(() => wall(136, true))); save('floor', await p.evaluate(s => floor_(100 * s), 1.5)) }
    const A = +process.env.ANGLES || 16, jobs = [['mason', 0], ['twins', 0], ['twins', 1, 'twin'], ['bell', 0], ['owl', 0], ['skip', 1], ['skip', -1, 'piks'], ...['idle', 'hit', 'hit2', 'hold', 'hurt', 'win'].map(q => ['hero', q, 'hero-' + q])]
    for (const [f, a, n] of jobs) (await p.evaluate(([f, a, A, s]) => fig(f, a, A, f === 'hero' ? 5.2 : 4.2, 1.0, 94 * s), [f, a, A, SS])).forEach((u, i) => save(`${n || f}_${i}`, u))
    for (const [f, a, n] of [['boss', false, 'boss'], ['boss', true, 'bossopen'], ['fist', 0, 'fist']]) save(n + '_0', (await p.evaluate(([f, a, s]) => fig(f, a, 1, 5.2, 1.4, 120 * s, 60), [f, a, SS]))[0])
    await p.close(); console.log(k, 'done')
  })); await b.close(); srv.close()
})()
