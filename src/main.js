import { TOWERS, plan, compose, ready } from './songs.js'
import { chart, NEW } from './chart.js'
import { Run, Bot, rules } from './run.js'
import { Gfx, loadPlates, STOREY } from './gfx.js'
import { Stage } from './stage.js'
import * as A from './audio.js'

const $ = s => document.querySelector(s), app = $('#app'), canvas = $('#c'), screen = $('#screen'), cardEl = $('#card'), pauseEl = $('#pause')
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = x => x * x * (3 - 2 * x)
let save = { offset: 0, music: .8, fx: .9, open: 1, all: false, best: {}, endless: {}, daily: {}, left: false }
try { save = { ...save, ...JSON.parse(localStorage.getItem('wendingen') || '{}') } } catch { }
if ((save.v || 0) < 2) { save.v = 2; if (Object.keys(save.best).length) { save.old = save.best; save.best = {} } } // scores from before the towers were made easier are not comparable
if (save.v < 3) { save.v = 3; save.best = save.best.amsterdam ? { amsterdam: save.best.amsterdam } : {}; if (save.open > 1) save.open = Math.min(TOWERS.length, save.open + 3) } // three more woodcut climbs came in before the second style
const store = () => { try { localStorage.setItem('wendingen', JSON.stringify(save)) } catch { } }
const coarse = matchMedia('(pointer: coarse)').matches

// ---- the page always lies on its side, also when the phone's rotation is locked
let view = { w: 800, h: 400, rot: false }, gfx, stage
function layout() {
  const W = innerWidth, H = innerHeight, rot = coarse && H > W; view = rot ? { w: H, h: W, rot } : { w: W, h: H, rot }
  app.style.width = view.w + 'px'; app.style.height = view.h + 'px'; app.style.transform = rot ? `translateX(${W}px) rotate(90deg)` : ''
  const u = Math.min(view.h / 390, view.w / 700); app.style.setProperty('--u', u + 'px')
  const cs = getComputedStyle(probe), ins = Math.max(...['paddingTop', 'paddingLeft', 'paddingRight'].map(k => parseFloat(cs[k]) || 0)); view.pad = Math.max(16 * u, Math.min(ins, 60) + 4); app.style.setProperty('--pad', view.pad + 'px'); gfx?.size(view.w, view.h, devicePixelRatio || 1)
}
const probe = document.createElement('div'); probe.style.cssText = 'position:absolute;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'; document.body.append(probe)
const local = e => view.rot ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY]
addEventListener('resize', layout); addEventListener('orientationchange', () => setTimeout(layout, 250))

// ---- a climb: everything that follows from the beat
class Climb {
  constructor(ti, o = {}) {
    this.ti = ti; this.tw = TOWERS[ti]; this.o = o; this.parts = plan(this.tw, o); this.c = chart(this.tw, ti, this.parts, o); const s = compose(this.tw, this.parts, this.c.notes); this.events = s.events; this.T = s.tempo; this.end = this.parts[this.parts.length - 1]; this.finish = this.T.at(this.end.b + (o.endless ? this.end.bars * 4 : 0))
    this.first = {}; for (const n of this.c.notes) if (!(n.type in this.first)) this.first[n.type] = n.b; this.calls = this.c.notes.filter(n => n.type === 'fist').map(n => n.b - 4)
  }
  part(b) { let q = this.parts[0]; for (const p of this.parts) if (p.b <= b) q = p; else break; return q }
  state(b, S) {
    const p = this.part(b), last = p.b + p.bars * 4, up = p.kind === 'rise' ? cl((b - p.b - .5) / (p.bars * 4 - ready(p) - .7)) : 1; S.climb = (this.parts.filter(q => q.kind === 'rise' && q.b < p.b).length + (p.kind === 'rise' ? ease(up) : 0)) * STOREY * 2
    S.rising = p.kind === 'rise' && b > p.b + .3 && b < last - ready(p); S.all = this.c.doors[0]?.all || false; for (const d of this.c.doors) if (d.b <= b) S.all = d.all; else break
    const nx = this.parts[this.parts.indexOf(p) + 1]; S.boss = p.kind === 'boss' || (nx?.kind === 'boss' && b > last - 4) || (p.kind === 'end' && !this.o.endless) ? 1 : 0; S.bossDown = p.kind === 'end' ? cl((b - p.b) / 5) ** 2 : 0; S.win = p.kind === 'end'
    S.call = false; S.word = null; if (p.kind === 'boss') { const bar = Math.floor((b - p.b) / 4); S.call = this.calls.some(c => b > c - .08 && b < c + .32); if (bar < 4) S.word = bar % 2 ? 'answer' : 'listen' } else if (p.kind === 'rise' && b > last - 1) S.word = 'go'
    S.len = this.T.len(b); S.part = p; S.storeys = this.o.endless ? 0 : 4; S.floor = this.o.endless ? p.storey + 1 : 0; S.progress = p.storey + (p.kind === 'rise' ? 0 : p.kind === 'end' ? 0 : (b - p.b) / (p.bars * 4)); return S
  }
}

// ---- play
let mode = 'title', climb, run, player, bot, S = { hud: true, turn: 0 }, est = 0, lastTs = 0, checkpoint, falls = 0, attract, token = 0, deadAt = 0, saved
const heard = () => player.time - A.latency() - save.offset
const songAt = ts => est + cl((ts - lastTs) / 1000, -.06, .06)
const vibe = ms => { try { navigator.vibrate?.(ms) } catch { } }

async function startAttract() {
  const me = ++token; mode = 'title'; player?.stop(); hideCard(); pauseEl.hidden = true; const pl = await loadPlates('amsterdam'); if (me !== token) return; if (stage.pl !== pl) stage.use(pl)
  climb = new Climb(0, { hard: true }); const p = climb.parts[3], from = p.b; run = new Run({ notes: climb.c.notes, tempo: climb.T, from }); run.max = run.hp = 99; bot = new Bot(run, .02); stage.reset(); stage.fell = null; est = climb.T.at(from); attract = true
}
async function begin(ti, o = {}) {
  A.wake(); const me = ++token; attract = false; mode = 'load'; player?.stop(); hideCard(); full()
  screen.innerHTML = '<div class="load b">Cutting the blocks<i></i></div>'; const bar = screen.querySelector('i'), [pl] = await Promise.all([loadPlates(TOWERS[ti].art || TOWERS[ti].key), new Promise(r => setTimeout(r, 30))]).catch(() => []); if (me !== token) return
  if (!pl) { screen.innerHTML = '<div class="panel"><h2>The tower did not load</h2><p>Check your connection and try again.</p><div class="acts"><button class="go" data-a="retry">Try again</button><button data-a="title">Back</button></div></div>'; acts({ retry: () => begin(ti, o), title }); return }
  const c = new Climb(ti, o); bar.style.setProperty('--p', .1); await A.prepare(c.events, k => bar.style.setProperty('--p', .1 + k * .9)); if (me !== token) return
  if (stage.pl !== pl) stage.use(pl); climb = c; player = new A.Player(c.events); falls = stuck = 0; saved = null; bot = location.hash === '#bot' ? new Bot({}, 0) : null; enter(0)
}
function enter(b) { // from the foot of a storey
  screen.innerHTML = ''; pauseEl.hidden = false; checkpoint = b; const old = saved; run = new Run({ notes: climb.c.notes, tempo: climb.T, from: b, rule: rules(climb.ti, climb.o) }); if (run.kind && !climb.o.endless) run.hp = run.max += Math.min(3, stuck); if (old) Object.assign(run, { score: old.score, n: { ...old.n }, best: old.best, err: [...old.err] }); if (bot) bot = new Bot(run, 0)
  saved = { score: run.score, n: { ...run.n }, best: run.best, err: [...run.err] }; run.face = lastFace & (climb.state(b + .1, {}).all ? 7 : 6); stage.reset(); stage.fell = null; mode = 'play'; hideCard(); aimId = null; A.leadOn(true); const at = climb.T.at(b); player.start(at, .1, climb.T.len(b) * .75); est = at - .1; keys.clear()
}
let shown = null, lastFace = 0, stuck = 0 // falls on this storey: each one gives a heart more
const TEXT = { mason: ['Mason', 'Turn to his door. Strike as he lands.'], twins: ['Twins', 'Strike twice: on the beat, then straight after.'], owl: ['Iron owl', 'Do not strike. Turn away before it lands.'], bell: ['Bellringer', 'Press and hold. Let go when the ring closes.'], skip: ['Skipper', 'Sidesteps one door over on the last beat. Arrow and curl show which way.'], ring: ['Ring wall', 'Turn to the doorway. Do not strike.'], fist: ['The master', 'He shows you the rhythm. Strike it back.'] }
function card(b, p) {
  let k = null; if (p.kind === 'rise' && !climb.o.endless && b < p.b + p.bars * 4 - 4) { const e = p.b + p.bars * 4, fresh = Object.keys(climb.first).filter(t => climb.first[t] >= e && climb.first[t] < e + 64 && (t === 'fist' || NEW[climb.ti].includes(t))); k = fresh[0] || null }
  if (k === shown) return; shown = k; if (!k) return hideCard(); const h = TEXT[k][0], t = k === 'mason' && !coarse && !touched ? 'Face his door with the arrow keys or mouse. Press space or click as he lands.' : TEXT[k][1], m = k === 'fist' ? stage.pl.boss.boss_0 : stage.pl.foes[k + '_0']; cardEl.innerHTML = `<canvas width="200" height="200"></canvas><div><b>${h}</b><p>${t}</p></div>`
  if (k !== 'ring') { const x = cardEl.firstChild.getContext('2d'), s = Math.min(200 / m[2], 200 / m[3]); x.drawImage(stage.pl.img[k === 'fist' ? 'boss' : 'foes'], m[0], m[1], m[2], m[3], 100 - m[2] * s / 2, 100 - m[3] * s / 2, m[2] * s, m[3] * s) } else { const x = cardEl.firstChild.getContext('2d'); x.lineWidth = 26; x.strokeStyle = '#d8461f'; x.beginPath(); for (let i = 0; i < 8; i++) { const a = (i + .5) * Math.PI / 4; x.lineTo(100 + Math.sin(a) * 76, 100 - Math.cos(a) * 76) } x.stroke(); x.fillStyle = '#efae34'; x.fillRect(66, 12, 68, 34) }
  cardEl.hidden = false
}
const hideCard = () => { cardEl.hidden = true; shown = null }

function events(t) {
  for (const o of run.out) {
    stage.event(o, t); if (attract) continue
    if (o.k === 'hit') { A.fx('chop', o.q === 'perfect' ? .85 : .65, o.part === 2 ? 1.25 : 1); if (o.q === 'perfect') A.fx('perfect', .8); if (o.n.type === 'bell') A.fx('ring', .8); A.leadOn(true); vibe(o.q === 'perfect' ? 14 : 8) }
    if (o.k === 'grab') { A.fx('ring', .5, 1.5); A.leadOn(true); vibe(8) } if (o.k === 'swing') A.fx('swish'); if (o.k === 'turn') A.fx('step', .5); if (o.k === 'dodge') A.fx('swish', .8, .6); if (o.k === 'pass') A.fx('slam', .5)
    if (o.k === 'hurt') { A.fx('hurt'); A.leadOn(false); vibe([40, 30, 40]) } if (o.k === 'slip') { A.leadOn(false); if (o.n || o.streak > 3) A.fx('hurt', .3, 1.4) }
    if (o.k === 'dead') { player.stop(); A.fx('fall'); deadAt = performance.now(); mode = 'dead'; hideCard(); climb.o.endless ? setTimeout(() => mode === 'dead' && result(), 1100) : fell() }
  }
  run.out.length = 0
}
function fell() { falls++; stuck++; setTimeout(() => { if (mode !== 'dead') return; screen.innerHTML = `<button class="again" data-a="again"><b>You fell</b><span>Tap to climb storey ${climb.part(checkpoint + 1).storey + 1} again${run.kind && stuck < 4 ? ' with an extra heart' : ''}</span></button>`; acts({ again: () => enter(checkpoint) }) }, 380) }

function frame(ts) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (ts - lastTs) / 1000 || .016); lastTs = ts; if (!run || !stage.pl || gfx.lost) return
  if (mode === 'still') return; if (mode === 'pause' || mode === 'load') { if (mode === 'load') return; return draw(0) }
  if (attract) { est += dt; if (climb.part(climb.T.beat(est)).kind === 'end') { startAttract(); return } bot.update(est, dt); run.update(est); run.hp = 99 }
  else if (mode === 'play') {
    player.pump(); const raw = heard(); est += dt; const e = raw - est; est += Math.abs(e) > .06 ? e : e * .08
    if (bot) bot.update(est, dt); run.update(est); const b = climb.T.beat(est), p = climb.part(b); A.moreOn(cl((run.combo - 8) / 24))
    if (p.kind === 'rise' && p.b > checkpoint) { checkpoint = p.b; stuck = 0; saved = { score: run.score, n: { ...run.n }, best: run.best, err: [...run.err] }; if (!climb.o.endless) run.hp = run.kind ? run.max : Math.min(run.max, run.hp + 1) } card(b, p); if (!climb.o.endless && est > climb.finish + climb.T.len(b) * 5) { player.on = true; result() }
    lastFace = run.face
  } else if (mode === 'dead') est += dt
  events(est); draw(dt); if (mode === 'play' || attract) gfx.adapt(dt * 1000)
}
function draw(dt) {
  const b = climb.T.beat(est), k = view.h / 400; S.t = est; S.b = b; S.run = run; climb.state(b, S); S.hud = !attract && mode !== 'done'; S.pad = view.pad / k; const W = 200 * gfx.asp, touch = coarse || touched, sd = save.left ? -1 : 1
  if (touch && S.hud) {
    // the dial rests in the corner and jumps to the thumb; drawn a little aside where it would leave the screen
    const R = 74, hx = -sd * (W - S.pad - R - 8), hy = 200 - R - 14, on = aimId !== null, tx = on ? cl(org[0], -W + 62, W - 62) : hx, ty = on ? cl(org[1], -138, 138) : hy, q = on ? 1 : Math.min(1, dt * 9); spot[0] = spot[0] === null ? tx : spot[0] + (tx - spot[0]) * q; spot[1] += (ty - spot[1]) * q
    S.dial = { x: spot[0], y: spot[1], R: on ? 56 : R, knob: on ? knob : null }; S.button = { x: sd * (W - S.pad - 62), y: 200 - 76, R: 54 }
  } else S.dial = S.button = null
  S.keys = !touch; S.teach = S.hud && climb.ti === 0 && !climb.o.endless && !climb.o.hard && b < 32
  if (climb.o.endless || attract) S.word = S.word === 'go' && !attract ? 'go' : null; gfx.shift = attract && mode === 'title' ? .42 : 0; stage.draw(S, dt)
}

// ---- input
const DEAD = 13, LEASH = 46, org = [0, 0], knob = [0, 0], spot = [null, 0] // in units of 1/400 of the screen height
let aimId = null, armed = false, hitId = null, touched = false, keys = new Set()
const turnTo = (ang, ts, force) => { // an angle on the screen, 0 is up
  const st = climb.state(climb.T.beat(est), {}), a = ang / (Math.PI / 4), step = st.all ? 1 : 2; const off = l => Math.abs(((a - l + 4) % 8 + 8) % 8 - 4), t = songAt(ts)
  // lean towards the door of the next enemy, so a thumb that is a little off still faces it
  if (run.kind) for (const n of run.live(t, S.len * 1.7)) if (n.s < 2 && n.type !== 'owl' && n.t > t - run.L) { if (off(n.lane) < step * .5 + .36) return run.turn(n.lane, t); break }
  if (!force && off(run.face) < step * .68) return; run.turn(((Math.round(a / step) * step) % 8 + 8) % 8, t)
}
app.addEventListener('pointerdown', e => {
  if (mode !== 'play' || e.target.closest('button')) return; e.preventDefault(); const [x, y] = local(e); if (e.pointerType !== 'mouse') touched = true
  if (e.pointerType === 'mouse') { mouse(e); hitId = e.pointerId; strike(e.timeStamp); return }
  const left = x < view.w / 2 !== save.left; if (left) { if (aimId !== null) return; aimId = e.pointerId; armed = false; const k = view.h / 400; org[0] = (x - view.w / 2) / k; org[1] = (y - view.h / 2) / k; knob[0] = knob[1] = 0 } else { hitId = e.pointerId; strike(e.timeStamp) }
})
// Like the stick in a shooter: where the thumb lands is the middle, only dragging turns, and the middle trails a thumb that goes far
const aim = (x, y, ts) => {
  const k = view.h / 400, X = (x - view.w / 2) / k, Y = (y - view.h / 2) / k; let dx = X - org[0], dy = Y - org[1]; const d = Math.hypot(dx, dy); if (d > LEASH) { const q = LEASH / d; org[0] = X - dx * q; org[1] = Y - dy * q; dx *= q; dy *= q }
  knob[0] = dx; knob[1] = dy; if (d < DEAD) return; turnTo(Math.atan2(dx, -dy), ts, !armed); armed = true
}
const mouse = e => { const [x, y] = local(e), dx = x - view.w / 2, dy = (y - view.h * .5) * 1.35; if (Math.hypot(dx, dy) > 24) turnTo(Math.atan2(dx, -dy), e.timeStamp) }
const strike = ts => { stage.press = 1; run.press(songAt(ts)) }
app.addEventListener('pointermove', e => { if (mode !== 'play') return; if (e.pointerType === 'mouse') { if (!touched) mouse(e) } else if (e.pointerId === aimId) aim(...local(e), e.timeStamp) })
const up = e => { if (e.pointerId === aimId) aimId = null; if (e.pointerId === hitId) { hitId = null; if (mode === 'play') run.release(songAt(e.timeStamp)) } }
addEventListener('pointerup', up); addEventListener('pointercancel', up); for (const k of ['contextmenu', 'gesturestart', 'dblclick']) addEventListener(k, e => e.preventDefault())
document.addEventListener('touchmove', e => { if (!e.target.closest?.('.row, input')) e.preventDefault() }, { passive: false })
const DIR = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] }, HITK = ['Space', 'Enter', 'KeyJ', 'KeyK']
const steer = ts => { let x = 0, y = 0; for (const k of keys) { x += DIR[k][0]; y += DIR[k][1] } if (x || y) turnTo(Math.atan2(x, -y), ts, true) }
addEventListener('keydown', e => {
  if (e.code === 'Escape' || e.code === 'KeyP') { if (mode === 'play') return pause(); if (mode === 'pause') return resume() }
  if (mode === 'dead' && HITK.includes(e.code) && !e.repeat) { e.preventDefault(); if (performance.now() - deadAt > 400 && !climb.o.endless) enter(checkpoint); return }
  if (mode !== 'play') { // arrow keys walk through the menus
    if (e.code.startsWith('Arrow') && e.target.type !== 'range') { const B = [...screen.querySelectorAll('button:not([aria-disabled])')], i = B.indexOf(document.activeElement); if (B.length) { e.preventDefault(); const n = B[i < 0 ? 0 : (i + (/Down|Right/.test(e.code) ? 1 : -1) + B.length) % B.length]; n.focus(); n.scrollIntoView({ block: 'nearest', inline: 'nearest' }) } } else if (e.code === 'Escape' || e.code === 'Backspace') screen.querySelector('[data-a=title]')?.click()
    return
  }
  if (DIR[e.code]) { e.preventDefault(); if (!e.repeat) { keys.add(e.code); steer(e.timeStamp) } } else if (HITK.includes(e.code)) { e.preventDefault(); if (!e.repeat) strike(e.timeStamp) }
})
addEventListener('keyup', e => { if (DIR[e.code]) { keys.delete(e.code); setTimeout(() => mode === 'play' && keys.size && steer(performance.now()), 70) } else if (HITK.includes(e.code) && mode === 'play') run.release(songAt(e.timeStamp)) })
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') pause() })
const full = () => { if (!coarse || document.fullscreenElement) return; try { document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).then(() => window.screen.orientation?.lock?.('landscape').catch(() => { })).catch(() => { }) } catch { } }

// ---- screens
const acts = m => { for (const el of screen.querySelectorAll('[data-a]')) el.addEventListener('click', () => { A.wake(); A.fx('tick'); m[el.dataset.a](el) }); if (!coarse) screen.querySelector('.go, .again')?.focus({ preventScroll: true }) }
const day = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate() }, dayTower = () => day() % TOWERS.length, unlocked = i => save.all || i < save.open
// the climb to go on with: the first one you have not finished
const nextUp = () => { const i = TOWERS.findIndex((t, i) => i < save.open && !save.best[t.key] && !save.best[t.key + '+']); return i < 0 ? Math.min(save.open, TOWERS.length) - 1 : i }
function title() {
  if (!attract) startAttract(); mode = 'title'; const next = nextUp(), tw = TOWERS[next], d = save.daily.day === day() ? save.daily.score : 0
  screen.innerHTML = `<div class="title"><div class="cover"><h1 aria-label="Wendingen"><span>WEN</span><span>DIN</span><span>GEN</span></h1><p>Eight towers full of doors. Face the right one, strike on the beat, climb.${coarse ? '' : ' Play with the arrow keys and space, or with the mouse.'}</p></div><div class="menu"><button class="go" data-a="play">Climb<small>${tw.name}, ${tw.style}</small></button><button data-a="towers">Towers</button><button data-a="endless">Endless</button><button data-a="daily">Daily climb${d ? `<small>Today’s best: ${d}</small>` : ''}</button><button class="line" data-a="settings">Settings</button></div></div>`
  acts({ play: () => begin(next), towers: () => towers(false), endless: () => towers(true), daily: () => begin(dayTower(), { endless: true, seed: day(), daily: true }), settings })
}
const RANK = a => a >= .93 ? 'Master' : a >= .8 ? 'Journeyman' : 'Apprentice'
let hard = false
function towers(endless) {
  const any = save.open > 1 || Object.keys(save.best).length > 0; screen.innerHTML = `<div class="sheet"><div class="head"><h2>${endless ? 'Endless: pick a tower' : 'Eight towers'}</h2><div>${!endless && any ? `<button class="${hard ? 'go' : 'line'}" data-a="hard" aria-pressed="${hard}">Hard: ${hard ? 'on' : 'off'}</button>` : ''}<button class="line" data-a="title">Back</button></div></div><div class="row">${TOWERS.map((t, i) => { const ok = unlocked(i), b = endless ? save.endless[t.key] : save.best[t.key + (hard ? '+' : '')]; return `<button class="tower ${ok ? '' : 'shut'}" data-a="t${i}" ${ok ? '' : 'aria-disabled="true"'}><img src="assets/${t.art || t.key}/${t.art ? t.key : 'cover'}.webp" alt="" draggable="false">${b ? `<em>${endless ? 'Storey ' + b.floor : RANK(b.acc)}</em>` : ok ? '' : '<em>Shut</em>'}<div><b>${t.name}</b><span>${ok ? `${t.style}. ${t.music}.` : `Climb ${TOWERS[i - 1].name} to open.`}</span></div></button>` }).join('')}</div></div>`
  const row = screen.querySelector('.row'); let drag = null, moved = 0; row.addEventListener('pointerdown', e => { drag = [local(e)[0], row.scrollLeft]; moved = 0 }); row.addEventListener('pointermove', e => { if (!drag) return; const dx = local(e)[0] - drag[0]; moved = Math.max(moved, Math.abs(dx)); row.scrollLeft = drag[1] - dx }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) row.addEventListener(k, () => drag = null)
  acts({ title, hard: () => { hard = !hard; towers(endless) }, ...Object.fromEntries(TOWERS.map((t, i) => ['t' + i, () => { if (moved > 9 || !unlocked(i)) return; begin(i, endless ? { endless: true, seed: 1 + Math.floor(Math.random() * 1e6) } : { hard }) }])) }); const cur = screen.querySelectorAll('.tower')[nextUp()]; if (cur && !save.all) row.scrollLeft = Math.max(0, cur.offsetLeft - row.clientWidth / 2)
}
function pause() { mode = 'pause'; hideCard(); A.audio().suspend(); pauseEl.hidden = true; screen.innerHTML = '<div class="panel" style="width:auto"><h2>Paused</h2><div class="acts"><button class="go" data-a="on">Carry on</button><button data-a="again">Storey again</button><button class="line" data-a="title">Leave</button></div></div>'; acts({ on: resume, again: () => { player.stop(); A.wake(); enter(checkpoint) }, title: () => { player.stop(); A.wake(); title() } }) }
// carry on two beats earlier, so your hands are back in time
function resume() { screen.innerHTML = ''; pauseEl.hidden = false; const at = Math.max(0, est - climb.T.len(climb.T.beat(est)) * 2); player.stop(); A.wake(); keys.clear(); run.held = null; for (const n of run.notes) if (n.s === 1) n.s = 2; A.audio().resume().then(() => { player.start(at, .1, climb.T.len(0) * .75); est = at - .1; mode = 'play' })}
pauseEl.addEventListener('click', () => mode === 'play' && pause())
function result() {
  mode = 'done'; hideCard(); pauseEl.hidden = true; const { ti, o, tw } = climb, acc = run.accuracy, floor = climb.part(climb.T.beat(est)).storey + 1, err = run.err.length > 20 ? [...run.err].sort((a, b) => a - b)[run.err.length >> 1] : 0; let news = '', fresh = false
  if (o.daily) { if (save.daily.day !== day() || run.score > save.daily.score) { fresh = save.daily.day === day(); save.daily = { day: day(), score: run.score } } }
  else if (o.endless) { const b = save.endless[tw.key]; if (!b || run.score > b.score) { save.endless[tw.key] = { score: run.score, floor }; fresh = !!b } }
  else { const k = tw.key + (o.hard ? '+' : ''), b = save.best[k]; if (!b || run.score > b.score) { save.best[k] = { score: run.score, acc }; fresh = !!b } if (ti + 2 > save.open && ti < TOWERS.length - 1) { save.open = ti + 2; news = `${TOWERS[ti + 1].name} is open.${tw.art && !TOWERS[ti + 1].art ? ' From here on it gets fast.' : ''}` } else if (ti === TOWERS.length - 1 && !b) news = 'Every tower is yours. Try them on hard.' } store()
  const ms = Math.round(err * 1000), next = !o.endless && ti < TOWERS.length - 1; screen.innerHTML = `<div class="panel"><h2>${o.endless ? `You fell on storey ${floor}` : `${RANK(acc)} of ${tw.name}`}</h2><div class="sums"><div><b>${run.score}</b>${fresh ? 'New best' : 'Points'}</div><div><b>${Math.round(acc * 100)}%</b>On the beat</div><div><b>${run.best}</b>Longest streak</div>${o.endless ? '' : `<div><b>${falls}</b>${falls === 1 ? 'Fall' : 'Falls'}</div>`}</div>${news ? `<p>${news}</p>` : ''}${Math.abs(ms) > 22 ? `<div class="step"><p>You strike about ${Math.abs(ms)} ms ${ms > 0 ? 'late' : 'early'}. That may be your headphones.</p><button data-a="fit">Adjust</button></div>` : ''}<div class="acts">${next ? '<button class="go" data-a="next">Next tower</button>' : ''}<button class="${next ? '' : 'go'}" data-a="again">Again</button><button class="line" data-a="title">Menu</button></div></div>`
  acts({ next: () => begin(ti + 1, { hard: o.hard }), again: () => begin(ti, o.endless && !o.daily ? { ...o, seed: 1 + Math.floor(Math.random() * 1e6) } : o), title: () => { player?.stop(); title() }, fit: el => { save.offset = cl(save.offset + err, -.3, .5); store(); el.parentNode.innerHTML = '<p>Adjusted. You can change it in Settings.</p>' } })
}
function settings() {
  screen.innerHTML = `<div class="panel"><h2>Settings</h2><div class="set"><label for="m">Music</label><input id="m" type="range" min="0" max="1" step=".05" value="${save.music}"><label for="f">Strikes</label><input id="f" type="range" min="0" max="1" step=".05" value="${save.fx}"><span>Sound delay</span><div class="step"><button data-a="less" aria-label="Less delay">-</button><output>${Math.round(save.offset * 1000)} ms</output><button data-a="more" aria-label="More delay">+</button><button data-a="tap">Tap to measure</button></div><span>Turn with</span><div class="step"><button data-a="hand">${save.left ? 'Right thumb' : 'Left thumb'}</button></div><span>Towers</span><div class="step"><button data-a="all">${save.all ? 'All open' : 'Open one by one'}</button></div></div><div class="acts"><button class="go" data-a="title">Done</button></div></div>`
  const s = () => A.setVolume(save.music, save.fx); $('#m').oninput = e => { save.music = +e.target.value; s(); store() }; $('#f').oninput = e => { save.fx = +e.target.value; s(); store(); A.fx('chop', .6) }
  const mv = d => () => { save.offset = cl(Math.round((save.offset + d) * 200) / 200, -.3, .5); store(); settings() }; acts({ less: mv(-.005), more: mv(.005), tap: measure, hand: () => { save.left = !save.left; store(); settings() }, all: () => { save.all = !save.all; store(); settings() }, title })
}
function measure() {
  const ctx = A.wake(), beat = .6, t0 = ctx.currentTime + .7, got = []; screen.innerHTML = '<div class="panel"><h2>Tap with the click</h2><button class="pad" data-x>Tap here</button><div class="acts"><button class="line" data-a="settings">Cancel</button></div></div>'; const pad = screen.querySelector('[data-x]'); let live = true; const evs = [...Array(40)].map((_, i) => ({ t: i * beat, i: i % 4 ? 'low' : 'block', g: 1, b: 'drums' })), pl = new A.Player(evs); pl.start(0, .7); const pump = setInterval(() => pl.pump(), 80), stop = () => { live = false; clearInterval(pump); pl.stop() }
  pad.addEventListener('pointerdown', e => { if (!live) return; e.preventDefault(); const t = pl.time - A.latency() + cl((e.timeStamp - performance.now()) / 1000, -.1, 0), k = Math.round((t - .1) / beat); got.push(t - k * beat); pad.textContent = got.length < 12 ? `${12 - got.length} more` : 'Done'; if (got.length === 12) { stop(); const v = got.slice(3).sort((a, b) => a - b), spread = v[7] - v[1]; if (spread > .14) { pad.textContent = 'Too uneven. Try again.'; setTimeout(measure, 1200); return } save.offset = cl(Math.round(v[4] * 200) / 200, -.3, .5); store(); setTimeout(settings, 500) } })
  acts({ settings: () => { stop(); settings() } })
}

// ---- go
try {
  A.setVolume(save.music, save.fx); gfx = new Gfx(canvas); stage = new Stage(gfx); layout(); await Promise.race([document.fonts.load('40px "Wendingen Block"', 'WENDIG'), new Promise(r => setTimeout(r, 2500))]).catch(() => { }); title(); requestAnimationFrame(frame)
  window.wendingen = { begin, get s() { return { mode, est, run, climb, gfx, stage, S, falls } }, enter, plan, seek: b => { player.stop(); checkpoint = b; enter(b) }, title, towers, settings, result, draw, set est(v) { est = v }, set mode(v) { mode = v }, Bot, Run, Climb, loadPlates,
    // one picture of a perfect climb at a given beat, for tools/shots.cjs
    still(ti, o, beat, clean) { token++; attract = false; mode = 'still'; pauseEl.hidden = !!clean; climb = new Climb(ti, o); run = new Run({ notes: climb.c.notes, tempo: climb.T, from: climb.T.beat(Math.max(0, climb.T.at(beat) - 8.5)) }); const B = new Bot(run, 0); stage.reset(); stage.fell = null; const end = climb.T.at(beat); for (est = Math.max(0, end - 9); est < end; est += 1 / 60) { B.update(est, 1 / 60); run.update(est); if (est > end - 1.2) { for (const q of run.out) stage.event(q, est); draw(1 / 60) } run.out.length = 0 } card(beat, climb.part(beat)); if (clean) { stage.pops = []; attract = true; draw(0) } } }
} catch (e) { screen.innerHTML = `<div class="panel"><h2>It will not run here</h2><p>${e.message}</p></div>`; console.error(e) }
