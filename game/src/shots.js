// shots.js — deterministic scenes for the entry screenshots. Each one is
// the real game, driven by its own update loop: a seeded world, autoplay
// at the helm, and (for the game-over shot) a fast-forwarded collapse.
'use strict'

import { createWorld, seedScenery, updateWorld } from './world.js'
import { autoplayAim } from './input.js'
import { LIGHT_X, LIGHT_Y } from './config.js'

function fakeAudio() {
  return {
    collect() {}, golden() {}, banish() {}, flash() {}, hurt() {},
    wave() {}, power() {}, gameOver() {}, startMusic() {}, stopMusic() {},
  }
}

function autoInput() {
  return {
    auto: true,
    drive: (world, dt) => autoplayAim(world, dt),
    updateAim() {},
    consumeFlash: () => false,
  }
}

function seedMotes(world, count, wave) {
  // Drop motes straight into the sky so the frame is full from the start.
  for (let i = 0; i < count; i++) {
    const kinds = ['ember', 'pearl', 'comet', 'golden', 'ember', 'pearl', 'lantern']
    const kind = kinds[i % kinds.length]
    world.motes.push({
      kind,
      x: 120 + world.rng() * 1040,
      y: 110 + world.rng() * 400,
      vx: (world.rng() < 0.5 ? -1 : 1) * 30,
      vy: 0,
      r: kind === 'golden' ? 10 : 9,
      lit: world.rng() * 0.3,
      fade: 12,
      age: world.rng() * 4,
      bob: world.rng() * 6,
      golden: kind === 'golden',
    })
  }
  void wave
}

function seedFoes(world, count) {
  const kinds = ['wraith', 'bat', 'cloud', 'wraith', 'bat']
  for (let i = 0; i < count; i++) {
    const kind = kinds[i % kinds.length]
    world.foes.push({
      kind,
      x: 140 + world.rng() * 1000,
      y: 120 + world.rng() * 340,
      r: kind === 'cloud' ? 38 : kind === 'bat' ? 14 : 22,
      banish: world.rng() * 0.5,
      need: kind === 'cloud' ? 2 : kind === 'bat' ? 0.55 : 1,
      speed: 30,
      wobble: world.rng() * 6,
      lit: world.rng() < 0.5,
    })
  }
}

// Run the world forward by `seconds` at 60 steps a second.
function fastForward(world, seconds) {
  const input = autoInput()
  const audio = fakeAudio()
  const steps = Math.round(seconds * 60)
  for (let i = 0; i < steps; i++) {
    updateWorld(world, input, audio, 1 / 60)
    if (world.phase === 'over') break
  }
}

export function applyShot(world, name) {
  const audio = fakeAudio()
  if (name === 'play' || name === 'action') {
    const wave = name === 'action' ? 5 : 3
    world.phase = 'playing'
    world.wave = wave
    world.score = name === 'action' ? 4820 : 2450
    world.combo = name === 'action' ? 14 : 9
    world.bestCombo = world.combo
    world.energy = name === 'action' ? 61 : 78
    world.playTime = name === 'action' ? 214 : 128
    world.waveMotes = name === 'action' ? 14 : 11
    world.collected = name === 'action' ? 94 : 51
    world.banished = name === 'action' ? 11 : 6
    world.beamAngle = -Math.PI / 2 + (name === 'action' ? 0.5 : -0.35)
    seedMotes(world, name === 'action' ? 18 : 16, wave)
    seedFoes(world, name === 'action' ? 4 : 2)
    // A couple of seconds of real autoplay, so the beam is mid-sweep and
    // the score is genuinely moving when the screenshot lands.
    fastForward(world, 1.2)
    world.message = `WAVE ${world.wave} — BADAI MENGENCANG`
    world.messageTimer = 1.6
    return { auto: true }
  }
  if (name === 'end') {
    world.phase = 'playing'
    world.wave = 4
    world.lamps = 3
    world.score = 3120
    world.combo = 0
    world.playTime = 187
    world.collected = 63
    world.waveMotes = 3
    world.banished = 8
    world.bestCombo = 17
    seedMotes(world, 6, 4)
    seedFoes(world, 4)
    // Park the beam and let the storm in: the collapse is the real
    // simulation, not a painted game-over screen.
    const parked = {
      auto: false,
      updateAim() {},
      consumeFlash: () => false,
    }
    const steps = 60 * 25
    for (let i = 0; i < steps; i++) {
      updateWorld(world, parked, audio, 1 / 60)
      if (world.phase === 'over') break
    }
    // If the storm somehow missed, force the last lamp out honestly:
    // one more wraith walks straight into the lamp room.
    if (world.phase !== 'over') {
      world.foes.push({
        kind: 'wraith', x: LIGHT_X + 60, y: LIGHT_Y - 120, r: 22,
        banish: 0, need: 1, speed: 40, wobble: 0, lit: false,
      })
      for (let i = 0; i < 60 * 10; i++) {
        updateWorld(world, parked, audio, 1 / 60)
        if (world.phase === 'over') break
      }
    }
    return { auto: false }
  }
  return { auto: false }
}

export { seedScenery, createWorld }
