// input.js — keyboard and mouse, reduced to what the keeper does:
// aim the beam, flash the burst, start and restart the game.
'use strict'

import { LIGHT_X, LIGHT_Y } from './config.js'

export function createInput(canvas) {
  const keys = new Set()
  const input = {
    mouseX: LIGHT_X,
    mouseY: 200,
    mouseDown: false,
    flashPressed: false, // edge-triggered: true for one update after a press
    startPressed: false,
    restartPressed: false,
    anyKey: false,
    aimAngle: -Math.PI / 2, // straight up
  }

  function aimFromMouse() {
    const dx = input.mouseX - LIGHT_X
    const dy = input.mouseY - LIGHT_Y
    let angle = Math.atan2(dy, dx)
    // The beam only sweeps the sky: clamp it above the horizon.
    if (angle > -0.12) angle = -0.12
    if (angle < -Math.PI + 0.12) angle = -Math.PI + 0.12
    input.aimAngle = angle
  }

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect()
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    }
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPoint(event)
    input.mouseX = p.x
    input.mouseY = p.y
    aimFromMouse()
  })
  canvas.addEventListener('mousedown', (event) => {
    const p = canvasPoint(event)
    input.mouseX = p.x
    input.mouseY = p.y
    input.mouseDown = true
    input.flashPressed = true
    aimFromMouse()
  })
  window.addEventListener('mouseup', () => {
    input.mouseDown = false
  })

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return
    input.anyKey = true
    keys.add(event.code)
    if (event.code === 'Space') {
      input.flashPressed = true
      event.preventDefault()
    }
    if (event.code === 'Enter') input.startPressed = true
    if (event.code === 'KeyR') input.restartPressed = true
  })
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code)
  })

  // Arrow / A-D keys nudge the aim; the mouse takes over when it moves.
  input.updateAim = (dt) => {
    const speed = 2.6
    if (keys.has('ArrowLeft') || keys.has('KeyA')) {
      input.aimAngle = Math.max(-Math.PI + 0.12, input.aimAngle - speed * dt)
    }
    if (keys.has('ArrowRight') || keys.has('KeyD')) {
      input.aimAngle = Math.min(-0.12, input.aimAngle + speed * dt)
    }
  }

  input.consumeFlash = () => {
    const pressed = input.flashPressed
    input.flashPressed = false
    return pressed
  }
  input.consumeStart = () => {
    const pressed = input.startPressed
    input.startPressed = false
    return pressed
  }
  input.consumeRestart = () => {
    const pressed = input.restartPressed
    input.restartPressed = false
    return pressed
  }
  return input
}

// Autoplay driver: aims at the nearest unlit mote and flashes when three
// or more motes are lit. Used by the attract mode and the screenshots.
export function autoplayAim(state, dt) {
  const target = nearestMote(state)
  if (!target) return { flash: false }
  const want = Math.atan2(target.y - LIGHT_Y, target.x - LIGHT_X)
  let diff = want - state.beamAngle
  while (diff > Math.PI) diff -= Math.PI * 2
  while (diff < -Math.PI) diff += Math.PI * 2
  const step = 3.2 * dt
  state.beamAngle += Math.max(-step, Math.min(step, diff))
  const lit = state.motes.filter((m) => m.lit > 0.15).length
  return { flash: lit >= 3 && state.energy >= 34 }
}

function nearestMote(state) {
  let best = null
  let bestScore = Infinity
  for (const mote of state.motes) {
    if (mote.kind === 'lantern') continue
    const dx = mote.x - LIGHT_X
    const dy = mote.y - LIGHT_Y
    const dist = Math.hypot(dx, dy)
    const score = dist + mote.lit * -40
    if (score < bestScore) {
      bestScore = score
      best = mote
    }
  }
  return best
}
