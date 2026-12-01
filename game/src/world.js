// world.js — the game itself: what exists in the night, how it moves,
// what the beam does to it, and what it costs when the storm gets in.
'use strict'

import {
  BEAM_BANISH_SECONDS,
  BEAM_HALF_ANGLE,
  BEAM_LIT_SECONDS,
  BEAM_RANGE,
  COMBO_MAX,
  COMBO_STEP,
  FLASH_ENERGY_COST,
  FLASH_ENERGY_MAX,
  FLASH_RECHARGE_PER_SEC,
  FOE_KINDS,
  LIGHT_X,
  LIGHT_Y,
  MOTES_PER_WAVE,
  MOTE_KINDS,
  POWERS,
  POWER_ORDER,
  SEA_Y,
  START_LAMPS,
  VIEW_H,
  VIEW_W,
  waveTier,
} from './config.js'
import { makeRng, pick, pickWeighted, range } from './random.js'

export function createWorld(seed) {
  return {
    rng: makeRng(seed),
    phase: 'title', // title | playing | over
    score: 0,
    lamps: START_LAMPS,
    wave: 1,
    combo: 0,
    bestCombo: 0,
    energy: FLASH_ENERGY_MAX,
    beamAngle: -Math.PI / 2,
    beamWidth: BEAM_HALF_ANGLE,
    time: 0,
    playTime: 0,
    motes: [],
    foes: [],
    particles: [],
    floaters: [], // floating score text
    stars: [],
    rain: [],
    moteTimer: 0,
    foeTimer: 2.5,
    waveMotes: 0, // motes collected this wave
    collected: 0,
    banished: 0,
    hits: 0,
    deaths: [], // one line per lamp lost, shown on the game-over screen
    power: null, // { kind, left } or null
    shield: false,
    shake: 0,
    flashBurst: 0, // visual flash timer
    message: '', // centre-screen announcement
    messageTimer: 0,
    seed,
  }
}

export function seedScenery(world) {
  world.stars = []
  for (let i = 0; i < 90; i++) {
    world.stars.push({
      x: world.rng() * VIEW_W,
      y: world.rng() * 420,
      r: range(world.rng, 0.6, 1.8),
      tw: range(world.rng, 0.5, 2.2),
      ph: world.rng() * Math.PI * 2,
    })
  }
  world.rain = []
  for (let i = 0; i < 46; i++) {
    world.rain.push({
      x: world.rng() * VIEW_W,
      y: world.rng() * VIEW_H,
      speed: range(world.rng, 240, 420),
      len: range(world.rng, 10, 22),
    })
  }
}

export function startGame(world, seed) {
  const fresh = createWorld(seed)
  fresh.phase = 'playing'
  fresh.rng = world.rng
  seedScenery(fresh)
  fresh.message = 'WAVE 1 — KUMPULKAN CAHAYA'
  fresh.messageTimer = 2.2
  return fresh
}

// ---- spawning ----

function spawnMote(world) {
  const tier = waveTier(world.wave)
  const kind = pickWeighted(world.rng, MOTE_KINDS)
  const def = MOTE_KINDS[kind]
  const fromLeft = world.rng() < 0.5
  const mote = {
    kind,
    x: fromLeft ? -20 : VIEW_W + 20,
    y: range(world.rng, 90, 520),
    vx: (fromLeft ? 1 : -1) * def.speed * tier.moteSpeed * range(world.rng, 0.8, 1.25),
    vy: range(world.rng, -12, 12),
    r: def.radius,
    lit: 0,
    fade: range(world.rng, 9, 14), // seconds before it winks out
    age: 0,
    bob: world.rng() * Math.PI * 2,
    golden: kind === 'golden',
  }
  // Golden motes are the risk: they spawn beside a storm foe.
  if (mote.golden && world.foes.length > 0) {
    const foe = pick(world.rng, world.foes)
    mote.x = Math.max(30, Math.min(VIEW_W - 30, foe.x + range(world.rng, -70, 70)))
    mote.y = Math.max(80, Math.min(520, foe.y + range(world.rng, -60, 60)))
  }
  world.motes.push(mote)
}

function spawnFoe(world) {
  const tier = waveTier(world.wave)
  const kind = pickWeighted(world.rng, FOE_KINDS)
  const def = FOE_KINDS[kind]
  const fromLeft = world.rng() < 0.5
  world.foes.push({
    kind,
    x: fromLeft ? -30 : VIEW_W + 30,
    y: range(world.rng, 90, 480),
    r: def.radius,
    banish: 0,
    need: def.banish,
    speed: def.speed * tier.foeSpeed * range(world.rng, 0.85, 1.2),
    wobble: world.rng() * Math.PI * 2,
    lit: false,
  })
}

function spawnParticles(world, x, y, colour, count, speed) {
  for (let i = 0; i < count; i++) {
    const angle = world.rng() * Math.PI * 2
    const v = range(world.rng, speed * 0.3, speed)
    world.particles.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - 30,
      life: range(world.rng, 0.4, 0.9),
      max: 0.9,
      r: range(world.rng, 1.5, 3.5),
      colour,
    })
  }
}

function addFloater(world, x, y, text, colour) {
  world.floaters.push({ x, y, text, colour, life: 1.1, max: 1.1 })
}

function announce(world, text) {
  world.message = text
  world.messageTimer = 2.0
}

// ---- the beam ----

function angleTo(x, y) {
  return Math.atan2(y - LIGHT_Y, x - LIGHT_X)
}

function angleDiff(a, b) {
  let d = a - b
  while (d > Math.PI) d -= Math.PI * 2
  while (d < -Math.PI) d += Math.PI * 2
  return d
}

function inBeam(world, x, y, margin) {
  const dx = x - LIGHT_X
  const dy = y - LIGHT_Y
  const dist = Math.hypot(dx, dy)
  if (dist > BEAM_RANGE) return false
  const diff = Math.abs(angleDiff(angleTo(x, y), world.beamAngle))
  return diff < world.beamWidth + (margin || 0)
}

function beamBlockedByCloud(world, x, y) {
  // A storm cloud between the lamp and a mote swallows the light.
  for (const foe of world.foes) {
    if (foe.kind !== 'cloud') continue
    const dLamp = Math.hypot(foe.x - LIGHT_X, foe.y - LIGHT_Y)
    const dTarget = Math.hypot(x - LIGHT_X, y - LIGHT_Y)
    if (dLamp >= dTarget) continue
    const diff = Math.abs(angleDiff(angleTo(foe.x, foe.y), angleTo(x, y)))
    if (diff < Math.atan2(foe.r, dLamp) + 0.05) return true
  }
  return false
}

// ---- scoring ----

function collectMote(world, mote, audio, silent) {
  const def = MOTE_KINDS[mote.kind]
  let points = def.points
  if (world.power && world.power.kind === 'double') points *= 2
  const mult = 1 + Math.floor(world.combo / COMBO_STEP)
  points *= Math.min(mult, COMBO_MAX)
  world.score += points
  world.combo += 1
  world.bestCombo = Math.max(world.bestCombo, world.combo)
  world.collected += 1
  world.waveMotes += 1
  spawnParticles(world, mote.x, mote.y, def.glow, mote.kind === 'golden' ? 22 : 12, 130)
  addFloater(world, mote.x, mote.y - 14, `+${points}`, def.colour)
  if (!silent) {
    if (mote.kind === 'golden') audio.golden()
    else audio.collect(world.combo)
  }
  if (mote.kind === 'lantern') grantPower(world, audio)
  if (world.waveMotes >= MOTES_PER_WAVE) nextWave(world, audio)
}

function grantPower(world, audio) {
  const kind = POWER_ORDER[world.collected % POWER_ORDER.length]
  const def = POWERS[kind]
  if (kind === 'shield') {
    world.shield = true
    announce(world, 'PERISAI — SATU HANTAMAN DITAHAN')
  } else {
    world.power = { kind, left: def.seconds }
    announce(world, `${def.label} — ${def.seconds} DETIK`)
  }
  audio.power()
}

function nextWave(world, audio) {
  world.wave += 1
  world.waveMotes = 0
  announce(world, `WAVE ${world.wave} — BADAI MENGENCANG`)
  audio.wave()
}

function loseLamp(world, foe, audio) {
  if (world.shield) {
    world.shield = false
    world.foes = world.foes.filter((f) => f !== foe)
    spawnParticles(world, foe.x, foe.y, '#7dff9a', 24, 160)
    announce(world, 'PERISAI MENAHAN HANTAMAN!')
    audio.banish()
    return
  }
  world.lamps -= 1
  world.hits += 1
  world.combo = 0
  world.shake = 0.5
  world.deaths.push(`Wave ${world.wave}: bayang badai menabrak mercusuar`)
  spawnParticles(world, LIGHT_X, LIGHT_Y - 20, '#ff5a5a', 30, 200)
  audio.hurt()
  if (world.lamps <= 0) {
    world.phase = 'over'
    audio.gameOver()
    audio.stopMusic()
  } else {
    announce(world, `LAMPU PADAM — TERSISA ${world.lamps}`)
  }
}

// ---- update ----

export function updateWorld(world, input, audio, dt) {
  world.time += dt
  if (world.phase === 'playing') world.playTime += dt
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt)
  if (world.flashBurst > 0) world.flashBurst = Math.max(0, world.flashBurst - dt * 2.2)
  if (world.messageTimer > 0) world.messageTimer -= dt

  // Rain and stars drift whatever the phase.
  for (const drop of world.rain) {
    drop.y += drop.speed * dt
    drop.x -= drop.speed * 0.22 * dt
    if (drop.y > VIEW_H) {
      drop.y = -20
      drop.x = world.rng() * (VIEW_W + 100)
    }
  }

  for (const p of world.particles) {
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.vy += 60 * dt
    p.life -= dt
  }
  world.particles = world.particles.filter((p) => p.life > 0)
  for (const f of world.floaters) {
    f.y -= 34 * dt
    f.life -= dt
  }
  world.floaters = world.floaters.filter((f) => f.life > 0)

  if (world.phase !== 'playing') return

  // Power timers tick down.
  if (world.power) {
    world.power.left -= dt
    if (world.power.left <= 0) world.power = null
  }
  world.beamWidth = BEAM_HALF_ANGLE * (world.power && world.power.kind === 'wide' ? 1.9 : 1)

  // Energy recharges; the flash burst spends it.
  world.energy = Math.min(FLASH_ENERGY_MAX, world.energy + FLASH_RECHARGE_PER_SEC * dt)

  // Aim: the keeper's own input, or the autoplay driver.
  if (input.auto) {
    const drive = input.drive(world, dt)
    if (drive.flash) tryFlash(world, audio)
  } else {
    input.updateAim(dt)
    world.beamAngle = input.aimAngle
    if (input.consumeFlash()) tryFlash(world, audio)
  }

  const tier = waveTier(world.wave)
  const slow = world.power && world.power.kind === 'slow' ? 0.55 : 1

  // Spawning.
  world.moteTimer -= dt
  if (world.moteTimer <= 0 && world.motes.length < tier.maxMotes) {
    spawnMote(world)
    world.moteTimer = tier.moteEvery * range(world.rng, 0.7, 1.3)
  }
  world.foeTimer -= dt
  if (world.foeTimer <= 0 && world.foes.length < tier.maxFoes) {
    spawnFoe(world)
    world.foeTimer = tier.foeEvery * range(world.rng, 0.8, 1.4)
  }

  // Motes drift, charge in the beam, and wink out when their time is up.
  for (const mote of world.motes) {
    mote.age += dt
    mote.bob += dt * 2
    mote.x += mote.vx * dt
    mote.y += mote.vy * dt + Math.sin(mote.bob) * 8 * dt
    const litNow = inBeam(world, mote.x, mote.y) && !beamBlockedByCloud(world, mote.x, mote.y)
    if (litNow) mote.lit += dt
    else mote.lit = Math.max(0, mote.lit - dt * 1.5)
    if (mote.lit >= BEAM_LIT_SECONDS) mote.dead = true
  }
  for (const mote of world.motes.filter((m) => m.dead)) {
    collectMote(world, mote, audio, false)
  }
  world.motes = world.motes.filter((m) => !m.dead)

  // A mote that winks out unseen breaks the combo.
  for (const mote of world.motes) {
    if (mote.age > mote.fade || mote.x < -60 || mote.x > VIEW_W + 60) {
      mote.gone = true
      if (mote.lit < BEAM_LIT_SECONDS && world.combo > 0) {
        world.combo = 0
        addFloater(world, mote.x, mote.y, 'KOMBO PUTUS', '#9fb4d8')
      }
    }
  }
  world.motes = world.motes.filter((m) => !m.gone)

  // Foes crawl toward the lamp room; the beam banishes them.
  for (const foe of world.foes) {
    const dx = LIGHT_X - foe.x
    const dy = LIGHT_Y - 10 - foe.y
    const dist = Math.hypot(dx, dy)
    foe.wobble += dt * 1.6
    const wob = Math.sin(foe.wobble) * 14
    foe.x += ((dx / dist) * foe.speed * slow + wob * 0.4) * dt
    foe.y += (dy / dist) * foe.speed * slow * dt
    const litNow = inBeam(world, foe.x, foe.y)
    foe.lit = litNow
    if (litNow) foe.banish += dt
    else foe.banish = Math.max(0, foe.banish - dt * 2)
    if (foe.banish >= foe.need) foe.dead = true
    if (dist < foe.r + 26) foe.hit = true
  }
  for (const foe of world.foes.filter((f) => f.dead)) {
    world.banished += 1
    world.score += 15
    spawnParticles(world, foe.x, foe.y, FOE_KINDS[foe.kind].colour, 18, 150)
    addFloater(world, foe.x, foe.y - 16, '+15', '#c9b8ff')
    audio.banish()
  }
  world.foes = world.foes.filter((f) => !f.dead)
  for (const foe of world.foes.filter((f) => f.hit)) {
    loseLamp(world, foe, audio)
  }
  world.foes = world.foes.filter((f) => !f.hit)
}

function tryFlash(world, audio) {
  if (world.energy < FLASH_ENERGY_COST) return
  const lit = world.motes.filter((m) => m.lit > 0.05)
  if (lit.length === 0) return
  world.energy -= FLASH_ENERGY_COST
  world.flashBurst = 1
  audio.flash()
  // Collect them here and take them out of the world at once, so the
  // update loop below cannot collect the same mote a second time.
  world.motes = world.motes.filter((m) => m.lit <= 0.05)
  for (const mote of lit) collectMote(world, mote, audio, true)
  audio.collect(world.combo)
}

export { SEA_Y }
