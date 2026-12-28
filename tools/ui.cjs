// Walks through the screens like a player would, with taps: node tools/ui.cjs out
const { serve, open } = require('./shots.cjs'), path = require('path'), fs = require('fs'), out = process.argv[2]; fs.mkdirSync(out, { recursive: true })
;(async () => {
  const srv = await serve(), b = await open(), url = `http://localhost:${srv.address().port}/`
  const phone = async (W, H, name, steps, o = {}) => { const c = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true, ...o }), p = await c.newPage(); p.on('pageerror', e => console.log(name, 'ERR', e.message)); p.on('console', m => m.type() === 'error' && console.log(name, 'CON', m.text())); await p.goto(url); await p.waitForSelector('[data-a=play]'); await p.waitForFunction('wendingen.s.stage.pl'); let i = 0; const shot = n => p.screenshot({ path: path.join(out, `${name}-${n}.png`) }); await steps(p, shot); await c.close() }
  await Promise.all([
    phone(844, 390, 'wide', async (p, shot) => { await p.waitForTimeout(2500); await shot('title'); await p.tap('[data-a=towers]'); await p.waitForTimeout(500); await shot('towers'); await p.tap('[data-a=title]'); await p.tap('[data-a=settings]'); await shot('settings') }),
    phone(390, 844, 'tall', async (p, shot) => { await p.waitForTimeout(1500); await shot('title'); await p.tap('[data-a=play]'); await p.waitForFunction("wendingen.s.mode==='play'", null, { timeout: 40000 }); await p.waitForTimeout(2500); await shot('play') }),
    phone(667, 331, 'small', async (p, shot) => { await shot('title'); await p.evaluate(() => { const w = wendingen; w.still(0, {}, 296); w.result() }); await shot('result'); await p.tap('[data-a=title]'); await p.tap('[data-a=settings]'); await p.tap('[data-a=tap]'); for (let i = 0; i < 5; i++) { await p.tap('.pad'); await p.waitForTimeout(300) } await shot('measure') }),
    phone(740, 360, 'fall', async (p, shot) => { await p.tap('[data-a=play]'); await p.waitForFunction("wendingen.s.mode==='play'", null, { timeout: 40000 }); await p.evaluate(() => wendingen.seek(80)); await p.waitForTimeout(1500); await shot('card'); await p.waitForSelector('.again', { timeout: 30000 }); await shot('dead'); await p.tap('.again'); await p.waitForTimeout(300); await p.tap('#pause'); await shot('pause') }),
    phone(1024, 768, 'tablet', async (p, shot) => { await p.waitForTimeout(500); await shot('title'); await p.evaluate(() => wendingen.still(0, {}, 170)); await shot('play') })
  ]); await b.close(); srv.close()
})()
