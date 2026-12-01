// render.js — everything the keeper sees: the night sky, the sea, the
// lighthouse and its beam, the motes and the storm, and the eight HUD
// panels that make the game read as a complete arcade cabinet.
'use strict'

import { LIGHT_X, LIGHT_Y, PALETTE, SEA_Y, VIEW_H, VIEW_W } from './config.js'
import { FOE_KINDS, MOTE_KINDS } from './config.js'

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.hudPanel
  ctx.strokeStyle = PALETTE.hudBorder
  ctx.lineWidth = 1.5
  roundRect(ctx, x, y, w, h, 8)
  ctx.fill()
  ctx.stroke()
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function text(ctx, str, x, y, size, colour, align, weight) {
  ctx.fillStyle = colour
  ctx.font = `${weight || 700} ${size}px "Trebuchet MS", Verdana, sans-serif`
  ctx.textAlign = align || 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText(str, x, y)
}

function fmt(n) {
  return n.toLocaleString('en-US')
}

function drawSky(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, SEA_Y)
  g.addColorStop(0, PALETTE.skyTop)
  g.addColorStop(0.55, PALETTE.skyMid)
  g.addColorStop(1, PALETTE.skyLow)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, VIEW_W, SEA_Y)
  // Moon, top right, behind the HUD.
  ctx.fillStyle = '#f5eeda'
  ctx.beginPath()
  ctx.arc(1130, 92, 34, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#d8cfae'
  ctx.beginPath()
  ctx.arc(1118, 84, 7, 0, Math.PI * 2)
  ctx.arc(1140, 102, 5, 0, Math.PI * 2)
  ctx.fill()
  // Stars twinkle.
  for (const s of world.stars) {
    const a = 0.35 + 0.65 * Math.abs(Math.sin(world.time * s.tw + s.ph))
    ctx.globalAlpha = a
    ctx.fillStyle = '#dfe8ff'
    ctx.beginPath()
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1
}

function drawSea(ctx, world) {
  const g = ctx.createLinearGradient(0, SEA_Y, 0, VIEW_H)
  g.addColorStop(0, PALETTE.seaTop)
  g.addColorStop(1, PALETTE.seaDeep)
  ctx.fillStyle = g
  ctx.fillRect(0, SEA_Y, VIEW_W, VIEW_H - SEA_Y)
  // Moonlight path on the water.
  ctx.fillStyle = 'rgba(245, 238, 218, 0.10)'
  for (let i = 0; i < 7; i++) {
    const y = SEA_Y + 14 + i * 18
    const w = 60 + i * 26 + Math.sin(world.time * 1.4 + i) * 10
    ctx.fillRect(LIGHT_X - w / 2 + (i % 2 ? 8 : -8), y, w, 5)
  }
  // Rain streaks.
  ctx.strokeStyle = 'rgba(180, 200, 255, 0.25)'
  ctx.lineWidth = 1
  ctx.beginPath()
  for (const drop of world.rain) {
    ctx.moveTo(drop.x, drop.y)
    ctx.lineTo(drop.x - drop.len * 0.22, drop.y + drop.len)
  }
  ctx.stroke()
}

function drawRockAndTower(ctx, world) {
  // The rock the lighthouse stands on.
  ctx.fillStyle = PALETTE.rock
  ctx.beginPath()
  ctx.ellipse(LIGHT_X, 742, 210, 62, 0, Math.PI, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = PALETTE.rockEdge
  ctx.beginPath()
  ctx.ellipse(LIGHT_X, 742, 210, 62, 0, Math.PI * 1.15, Math.PI * 1.85)
  ctx.fill()
  // Tower: warm white with two red stripes.
  ctx.fillStyle = PALETTE.tower
  ctx.beginPath()
  ctx.moveTo(LIGHT_X - 34, 742)
  ctx.lineTo(LIGHT_X - 20, LIGHT_Y - 6)
  ctx.lineTo(LIGHT_X + 20, LIGHT_Y - 6)
  ctx.lineTo(LIGHT_X + 34, 742)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = PALETTE.towerStripe
  ctx.fillRect(LIGHT_X - 29, 690, 58, 16)
  ctx.fillRect(LIGHT_X - 24, 640, 48, 14)
  // Gallery railing and lamp room.
  ctx.fillStyle = '#2c2438'
  ctx.fillRect(LIGHT_X - 26, LIGHT_Y - 18, 52, 14)
  const glow = 0.75 + 0.25 * Math.sin(world.time * 2.4)
  ctx.fillStyle = PALETTE.lampGlass
  ctx.globalAlpha = glow
  ctx.fillRect(LIGHT_X - 17, LIGHT_Y - 38, 34, 22)
  ctx.globalAlpha = 1
  ctx.fillStyle = '#2c2438'
  ctx.beginPath()
  ctx.moveTo(LIGHT_X - 22, LIGHT_Y - 38)
  ctx.lineTo(LIGHT_X, LIGHT_Y - 54)
  ctx.lineTo(LIGHT_X + 22, LIGHT_Y - 38)
  ctx.closePath()
  ctx.fill()
}

function drawBeam(ctx, world) {
  const width = world.beamWidth
  const a0 = world.beamAngle - width
  const a1 = world.beamAngle + width
  const range = 900
  const x0 = LIGHT_X + Math.cos(a0) * range
  const y0 = LIGHT_Y + Math.sin(a0) * range
  const x1 = LIGHT_X + Math.cos(a1) * range
  const y1 = LIGHT_Y + Math.sin(a1) * range
  const g = ctx.createRadialGradient(LIGHT_X, LIGHT_Y, 20, LIGHT_X, LIGHT_Y, range)
  g.addColorStop(0, PALETTE.beamCore)
  g.addColorStop(0.5, 'rgba(255, 236, 160, 0.22)')
  g.addColorStop(1, PALETTE.beamEdge)
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.moveTo(LIGHT_X, LIGHT_Y)
  ctx.lineTo(x0, y0)
  ctx.lineTo(x1, y1)
  ctx.closePath()
  ctx.fill()
  // Bright core line down the middle of the beam.
  ctx.strokeStyle = 'rgba(255, 246, 200, 0.75)'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(LIGHT_X, LIGHT_Y)
  ctx.lineTo(LIGHT_X + Math.cos(world.beamAngle) * range, LIGHT_Y + Math.sin(world.beamAngle) * range)
  ctx.stroke()
  // Flash burst washes the whole sky white for a beat.
  if (world.flashBurst > 0) {
    ctx.fillStyle = `rgba(255, 244, 190, ${world.flashBurst * 0.22})`
    ctx.fillRect(0, 0, VIEW_W, VIEW_H)
  }
}

function drawMote(ctx, world, mote) {
  const def = MOTE_KINDS[mote.kind]
  const charge = mote.lit / 0.35
  const pulse = 1 + 0.25 * Math.sin(world.time * 5 + mote.bob)
  const r = mote.r * pulse * (1 + charge * 0.5)
  // Glow halo.
  const g = ctx.createRadialGradient(mote.x, mote.y, 1, mote.x, mote.y, r * 3.2)
  g.addColorStop(0, def.glow)
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.globalAlpha = 0.45 + charge * 0.5
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(mote.x, mote.y, r * 3.2, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = 1
  // Body.
  ctx.fillStyle = def.colour
  ctx.beginPath()
  ctx.arc(mote.x, mote.y, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,0.85)'
  ctx.beginPath()
  ctx.arc(mote.x - r * 0.3, mote.y - r * 0.3, r * 0.35, 0, Math.PI * 2)
  ctx.fill()
  // Charge ring: fills while the beam holds the mote.
  if (charge > 0.05) {
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.arc(mote.x, mote.y, r + 7, -Math.PI / 2, -Math.PI / 2 + charge * Math.PI * 2)
    ctx.stroke()
  }
  // A comet leaves a tail; a lantern carries its little handle.
  if (mote.kind === 'comet') {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(mote.x, mote.y)
    ctx.lineTo(mote.x - mote.vx * 0.35, mote.y - mote.vy * 0.35)
    ctx.stroke()
  }
  if (mote.kind === 'lantern') {
    ctx.strokeStyle = '#2fd45f'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(mote.x, mote.y - r - 3, 4, Math.PI, 0)
    ctx.stroke()
  }
  // A mote about to wink out blinks its warning.
  const left = mote.fade - mote.age
  if (left < 2 && Math.sin(world.time * 10) > 0) {
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(mote.x, mote.y, r + 11, 0, Math.PI * 2)
    ctx.stroke()
  }
}

function drawFoe(ctx, world, foe) {
  const def = FOE_KINDS[foe.kind]
  const x = foe.x
  const y = foe.y
  // Dark aura.
  const g = ctx.createRadialGradient(x, y, 2, x, y, foe.r * 2.4)
  g.addColorStop(0, def.colour)
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.globalAlpha = 0.5
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(x, y, foe.r * 2.4, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = 1
  if (foe.kind === 'cloud') {
    ctx.fillStyle = '#454a63'
    ctx.beginPath()
    ctx.arc(x - 18, y + 4, 16, 0, Math.PI * 2)
    ctx.arc(x, y - 8, 20, 0, Math.PI * 2)
    ctx.arc(x + 18, y + 4, 16, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#7a5f9e'
    ctx.beginPath()
    ctx.arc(x - 8, y - 2, 3, 0, Math.PI * 2)
    ctx.arc(x + 9, y - 2, 3, 0, Math.PI * 2)
    ctx.fill()
  } else if (foe.kind === 'bat') {
    ctx.fillStyle = '#3a2030'
    ctx.beginPath()
    const flap = Math.sin(world.time * 14 + foe.wobble) * 10
    ctx.moveTo(x - 16, y)
    ctx.quadraticCurveTo(x - 8, y - 12 - flap, x, y - 2)
    ctx.quadraticCurveTo(x + 8, y - 12 - flap, x + 16, y)
    ctx.quadraticCurveTo(x + 8, y + 8, x, y + 2)
    ctx.quadraticCurveTo(x - 8, y + 8, x - 16, y)
    ctx.fill()
    ctx.fillStyle = '#ff5a7a'
    ctx.beginPath()
    ctx.arc(x - 4, y - 1, 2.2, 0, Math.PI * 2)
    ctx.arc(x + 4, y - 1, 2.2, 0, Math.PI * 2)
    ctx.fill()
  } else {
    // Wraith: a hooded smudge with two cold eyes.
    ctx.fillStyle = '#241d3d'
    ctx.beginPath()
    ctx.moveTo(x, y - foe.r)
    ctx.quadraticCurveTo(x + foe.r, y - foe.r * 0.4, x + foe.r * 0.8, y + foe.r * 0.6)
    ctx.quadraticCurveTo(x + foe.r * 0.4, y + foe.r * 0.9, x, y + foe.r * 0.7)
    ctx.quadraticCurveTo(x - foe.r * 0.4, y + foe.r * 0.9, x - foe.r * 0.8, y + foe.r * 0.6)
    ctx.quadraticCurveTo(x - foe.r, y - foe.r * 0.4, x, y - foe.r)
    ctx.fill()
    ctx.fillStyle = '#bfe9ff'
    ctx.beginPath()
    ctx.arc(x - 7, y - 4, 3.4, 0, Math.PI * 2)
    ctx.arc(x + 7, y - 4, 3.4, 0, Math.PI * 2)
    ctx.fill()
  }
  // Banish ring: fills while the beam holds the foe.
  const prog = foe.banish / foe.need
  if (prog > 0.03) {
    ctx.strokeStyle = '#ffe9a8'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(x, y, foe.r + 9, -Math.PI / 2, -Math.PI / 2 + prog * Math.PI * 2)
    ctx.stroke()
  }
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max)
    ctx.fillStyle = p.colour
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / f.max)
    text(ctx, f.text, f.x, f.y, 18, f.colour, 'center', 800)
  }
  ctx.globalAlpha = 1
}

// ---- HUD: eight panels on one screen ----

function drawHud(ctx, world) {
  // 1. Lives — oil lamps, top left.
  panel(ctx, 16, 12, 190, 56)
  text(ctx, 'LAMPU', 30, 30, 12, PALETTE.hudDim, 'left', 700)
  for (let i = 0; i < 3; i++) {
    const x = 34 + i * 34
    const y = 48
    ctx.fillStyle = i < world.lamps ? '#ffe9a8' : '#3a3348'
    ctx.beginPath()
    ctx.arc(x, y, 9, 0, Math.PI * 2)
    ctx.fill()
    if (i < world.lamps) {
      ctx.fillStyle = '#ff8c1a'
      ctx.beginPath()
      ctx.arc(x, y - 4, 4, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  if (world.shield) {
    text(ctx, 'PERISAI', 150, 48, 12, '#7dff9a', 'left', 800)
  }

  // 2. Score — big, top centre.
  panel(ctx, 490, 12, 300, 56)
  text(ctx, 'SKOR', 640, 28, 12, PALETTE.hudDim, 'center', 700)
  text(ctx, fmt(world.score), 640, 52, 26, PALETTE.hudText, 'center', 800)

  // 3. Wave + clock — top right.
  panel(ctx, 1074, 12, 190, 56)
  text(ctx, `WAVE ${world.wave}`, 1169, 30, 18, PALETTE.hudText, 'center', 800)
  const mins = Math.floor(world.playTime / 60)
  const secs = Math.floor(world.playTime % 60)
  text(ctx, `${mins}:${String(secs).padStart(2, '0')}`, 1169, 52, 13, PALETTE.hudDim, 'center', 700)

  // 4. Combo meter — left edge, vertical.
  panel(ctx, 16, 300, 54, 190)
  text(ctx, 'KOMBO', 43, 318, 11, PALETTE.hudDim, 'center', 700)
  const comboFrac = Math.min(1, world.combo / 16)
  ctx.fillStyle = '#2c2438'
  ctx.fillRect(28, 332, 30, 120)
  const ch = 120 * comboFrac
  const cg = ctx.createLinearGradient(0, 452, 0, 332)
  cg.addColorStop(0, '#ff8c1a')
  cg.addColorStop(1, '#ffd700')
  ctx.fillStyle = cg
  ctx.fillRect(28, 452 - ch, 30, ch)
  const mult = 1 + Math.floor(world.combo / 4)
  text(ctx, `x${Math.min(mult, 8)}`, 43, 470, 16, PALETTE.hudText, 'center', 800)

  // 5. Energy gauge (flash) — right edge, vertical.
  panel(ctx, 1210, 300, 54, 190)
  text(ctx, 'FLASH', 1237, 318, 11, PALETTE.hudDim, 'center', 700)
  ctx.fillStyle = '#2c2438'
  ctx.fillRect(1222, 332, 30, 120)
  const eh = 120 * (world.energy / 100)
  ctx.fillStyle = world.energy >= 34 ? '#5fd4ff' : '#5a5f7a'
  ctx.fillRect(1222, 452 - eh, 30, eh)
  text(ctx, `${Math.floor(world.energy)}`, 1237, 470, 14, PALETTE.hudText, 'center', 800)

  // 6. Objective tracker — bottom left.
  panel(ctx, 16, 716, 260, 56)
  text(ctx, 'TUJUAN', 30, 734, 12, PALETTE.hudDim, 'left', 700)
  const need = 20
  text(ctx, `Kumpulkan ${world.waveMotes}/${need} cahaya → Wave ${world.wave + 1}`, 30, 756, 15, PALETTE.hudText, 'left', 700)
  ctx.fillStyle = '#2c2438'
  ctx.fillRect(30, 764, 232, 5)
  ctx.fillStyle = '#ffd700'
  ctx.fillRect(30, 764, 232 * (world.waveMotes / need), 5)

  // 7. Storm meter — bottom right: how many foes press the lighthouse.
  panel(ctx, 1004, 716, 260, 56)
  const threat = Math.min(1, (world.foes.length + world.foeTimer / 3) / 7)
  text(ctx, 'BADAI', 1018, 734, 12, PALETTE.hudDim, 'left', 700)
  text(ctx, world.foes.length === 0 ? 'LAUT TENANG' : `${world.foes.length} BAYANG MENDEKAT`, 1018, 756, 15, threat > 0.6 ? PALETTE.danger : PALETTE.hudText, 'left', 700)
  ctx.fillStyle = '#2c2438'
  ctx.fillRect(1018, 764, 232, 5)
  ctx.fillStyle = threat > 0.6 ? PALETTE.danger : '#8a7fd6'
  ctx.fillRect(1018, 764, 232 * threat, 5)

  // 8. Active power — centre bottom, only while one runs.
  if (world.power) {
    const label = { wide: 'SOROT LEBAR', slow: 'BADAI LAMBAT', double: 'SKOR GANDA' }[world.power.kind]
    panel(ctx, 540, 716, 200, 56)
    text(ctx, label, 640, 740, 15, '#7dff9a', 'center', 800)
    text(ctx, `${world.power.left.toFixed(1)} dtk`, 640, 760, 13, PALETTE.hudDim, 'center', 700)
  }

  // Centre announcement (wave changes, power granted, lamp lost).
  if (world.messageTimer > 0) {
    ctx.globalAlpha = Math.min(1, world.messageTimer)
    text(ctx, world.message, 640, 110, 24, PALETTE.hudText, 'center', 800)
    ctx.globalAlpha = 1
  }
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(6, 8, 24, 0.62)'
  ctx.fillRect(0, 0, VIEW_W, VIEW_H)
  panel(ctx, 340, 150, 600, 330)
  text(ctx, 'MERCUSUAR', 640, 205, 58, PALETTE.hudText, 'center', 800)
  text(ctx, 'Penjaga Cahaya Terakhir', 640, 252, 22, '#c9b8ff', 'center', 700)
  text(ctx, 'Arahkan sorotan dengan mouse atau ← →', 640, 305, 18, '#e8ecff', 'center', 400)
  text(ctx, 'Tahan cahaya pada kunang untuk mengumpulkannya.', 640, 332, 18, '#e8ecff', 'center', 400)
  text(ctx, 'Klik / Spasi: FLASH — kumpulkan semua yang tersorot.', 640, 359, 18, '#e8ecff', 'center', 400)
  text(ctx, 'Usir bayang badai sebelum menyentuh mercusuar.', 640, 386, 18, '#ffb0b0', 'center', 700)
  text(ctx, 'Mote emas = 100 poin, tapi muncul di dekat badai.', 640, 413, 16, '#ffd700', 'center', 700)
  const blink = Math.sin(world.time * 4) > -0.2
  if (blink) text(ctx, 'TEKAN ENTER / KLIK UNTUK MULAI', 640, 452, 20, '#7dff9a', 'center', 800)
}

function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(6, 8, 24, 0.72)'
  ctx.fillRect(0, 0, VIEW_W, VIEW_H)
  panel(ctx, 340, 130, 600, 420)
  text(ctx, 'CAHAYA PADAM', 640, 185, 46, '#ff8a7a', 'center', 800)
  text(ctx, 'SKOR AKHIR', 640, 245, 14, PALETTE.hudDim, 'center', 700)
  text(ctx, fmt(world.score), 640, 285, 52, PALETTE.hudText, 'center', 800)
  text(ctx, `Wave ${world.wave}  •  ${world.collected} cahaya dikumpulkan  •  ${world.banished} bayang diusir`, 640, 335, 17, '#e8ecff', 'center', 700)
  text(ctx, `Kombo terbaik x${Math.min(1 + Math.floor(world.bestCombo / 4), 8)} (${world.bestCombo} beruntun)`, 640, 362, 17, '#e8ecff', 'center', 700)
  text(ctx, 'Yang memadamkan lampu:', 640, 400, 14, PALETTE.hudDim, 'center', 700)
  world.deaths.slice(-3).forEach((line, i) => {
    text(ctx, line, 640, 426 + i * 24, 15, '#ffb0b0', 'center', 400)
  })
  const blink = Math.sin(world.time * 4) > -0.2
  if (blink) text(ctx, 'TEKAN R UNTUK MAIN LAGI', 640, 512, 20, '#7dff9a', 'center', 800)
}

export function renderWorld(ctx, world) {
  ctx.save()
  if (world.shake > 0) {
    const s = world.shake * 14
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s)
  }
  drawSky(ctx, world)
  drawSea(ctx, world)
  drawBeam(ctx, world)
  for (const mote of world.motes) drawMote(ctx, world, mote)
  for (const foe of world.foes) drawFoe(ctx, world, foe)
  drawRockAndTower(ctx, world)
  drawParticles(ctx, world)
  ctx.restore()
  drawHud(ctx, world)
  if (world.phase === 'title') drawTitle(ctx, world)
  if (world.phase === 'over') drawGameOver(ctx, world)
}
