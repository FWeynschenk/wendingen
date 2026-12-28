// Pictures of the running game: node tools/shots.cjs out name=tower:beat[:e|h] ...   (e endless, h hard)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '..')
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.jpg': 'image/jpeg' }
exports.serve = () => new Promise(r => { const s = http.createServer((q, a) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; if (!fs.existsSync(f)) { a.writeHead(404); return a.end() } a.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); a.end(fs.readFileSync(f)) }).listen(0, () => r(s)) })
exports.open = () => chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] })
if (require.main === module) (async () => {
  const [out, ...jobs] = process.argv.slice(2), W = +process.env.W || 844, H = +process.env.H || 390, dpr = +process.env.DPR || 1.5; fs.mkdirSync(out, { recursive: true }); const srv = await exports.serve(), b = await exports.open(), by = {}
  for (const j of jobs) { const [n, d] = j.split('='), [t, beat, f = ''] = d.split(':'); (by[t + f] ||= []).push({ n, t: +t, beat: +beat, f }) }
  await Promise.all(Object.values(by).map(async L => {
    const c = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: dpr, hasTouch: true, isMobile: true }), p = await c.newPage(); p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => m.type() === 'error' && console.log('CON', m.text()))
    await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction('window.wendingen')
    for (const { n, t, beat, f } of L) {
      // step the rules by hand up to the wanted beat, then draw one still
      await p.evaluate(async ([t, beat, f, clean]) => { const w = wendingen; w.mode = 'load'; const pl = await w.loadPlates(['amsterdam', 'amsterdam', 'amsterdam', 'amsterdam', 'cubism', 'manueline', 'glass', 'secession'][t]); await new Promise(r => setTimeout(r, 60)); if (w.s.stage.pl !== pl) w.s.stage.use(pl); document.querySelector('#screen').innerHTML = ''
        w.still(t, { endless: f.includes('e'), hard: f.includes('h'), seed: 3 }, beat, clean) }, [t, beat, f, !!process.env.CLEAN]); await p.screenshot({ path: path.join(out, n + '.png') })
    } await c.close() })); await b.close(); srv.close()
})()
