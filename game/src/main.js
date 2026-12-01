// main.js — boots MERCUSUAR: wires the canvas, the input, the sound and
// the world together, runs the frame loop, and owns the title / playing /
// game-over state machine. Shot mode (?shot=play|action|end) stages a
// deterministic scene for screenshots.
'use strict'

import { VIEW_H, VIEW_W } from './config.js'
import { createAudio } from './audio.js'
import { autoplayAim, createInput } from './input.js'
import { renderWorld } from './render.js'
import { applyShot } from './shots.js'
import { createWorld, seedScenery, startGame, updateWorld } from './world.js'

const canvas = document.getElementById('game')
const ctx = canvas.getContext('2d')
canvas.width = VIEW_W
canvas.height = VIEW_H

const params = new URLSearchParams(window.location.search)
const shotName = params.get('shot')
const seed = Number(params.get('seed') || 20261201)

const audio = createAudio()
const input = createInput(canvas)

let world = createWorld(seed)
seedScenery(world)

let shotAuto = false
if (shotName) {
  const staged = applyShot(world, shotName)
  shotAuto = staged.auto
  // In shot mode the world is already mid-game; keep the loop running so
  // rain, stars and the beam keep moving under the screenshot.
}

function autoDriver() {
  return {
    auto: true,
    drive: (w, dt) => autoplayAim(w, dt),
    updateAim() {},
    consumeFlash: () => false,
  }
}

let last = performance.now()

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000)
  last = now

  if (world.phase === 'title') {
    // Attract mode: the game plays itself behind the title card.
    if (world.motes.length === 0 && world.foes.length === 0) {
      world.phase = 'playing'
      updateWorld(world, autoDriver(), audio, dt)
      world.phase = 'title'
    } else {
      updateWorld(world, autoDriver(), audio, dt)
      world.phase = 'title'
    }
    if (input.consumeStart() || input.mouseDown) {
      audio.unlock()
      audio.startMusic()
      world = startGame(world, seed + Math.floor(Math.random() * 100000))
      input.mouseDown = false
    }
  } else if (world.phase === 'playing') {
    if (shotAuto) {
      updateWorld(world, autoDriver(), audio, dt)
    } else {
      if (input.anyKey || input.mouseDown) audio.unlock()
      updateWorld(world, input, audio, dt)
    }
  } else if (world.phase === 'over') {
    updateWorld(world, input, audio, dt)
    if (input.consumeRestart() || input.consumeStart()) {
      audio.unlock()
      audio.startMusic()
      world = startGame(world, seed + Math.floor(Math.random() * 100000))
    }
  }

  renderWorld(ctx, world)
  requestAnimationFrame(frame)
}

requestAnimationFrame(frame)

// A tiny handle for headless play-tests: window.__mercusuar exposes the
// live world so a test script can read score, wave and phase.
window.__mercusuar = {
  world: () => world,
  beamAngle: () => world.beamAngle,
  canvasRect: () => {
    const r = canvas.getBoundingClientRect()
    return { x: r.x, y: r.y, w: r.width, h: r.height }
  },
  start: () => {
    world = startGame(world, seed)
  },
}
