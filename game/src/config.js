// config.js — every number that tunes MERCUSUAR lives here, so the wave
// table and the mote kinds can be read (and rebalanced) in one place.
'use strict'

export const VIEW_W = 1280
export const VIEW_H = 800

// The lighthouse stands on its rock at the bottom centre of the screen.
export const LIGHT_X = 640
export const LIGHT_Y = 596 // beam origin: the lamp room
export const SEA_Y = 648 // where the water starts

// Beam: a cone of light the keeper sweeps across the night sky.
export const BEAM_HALF_ANGLE = 0.16 // radians each side of the aim
export const BEAM_RANGE = 900
export const BEAM_LIT_SECONDS = 0.35 // exposure that collects a mote
export const BEAM_BANISH_SECONDS = 1.0 // exposure that banishes a wraith

// Flash burst: collects every lit mote at once, costs energy.
export const FLASH_ENERGY_COST = 34
export const FLASH_ENERGY_MAX = 100
export const FLASH_RECHARGE_PER_SEC = 9

// Lives: three oil lamps. One wraith reaching the lamp room costs one.
export const START_LAMPS = 3

// Combo: every 4 collects without a mote fading raises the multiplier.
export const COMBO_STEP = 4
export const COMBO_MAX = 8

// A wave ends after this many motes are collected; the next wave is harder.
export const MOTES_PER_WAVE = 20

// Mote kinds: name, points, radius, drift speed, colour, weight.
export const MOTE_KINDS = {
  ember: { points: 10, radius: 9, speed: 26, colour: '#ffb347', glow: '#ff8c1a', weight: 46 },
  pearl: { points: 25, radius: 8, speed: 42, colour: '#bfefff', glow: '#5fd4ff', weight: 26 },
  comet: { points: 50, radius: 7, speed: 95, colour: '#ffffff', glow: '#cfe8ff', weight: 14 },
  golden: { points: 100, radius: 10, speed: 34, colour: '#ffd700', glow: '#ffae00', weight: 8 },
  lantern: { points: 0, radius: 12, speed: 22, colour: '#7dff9a', glow: '#2fd45f', weight: 6 },
}

// Storm foes: name, beam seconds to banish, speed toward the lamp, radius.
export const FOE_KINDS = {
  wraith: { banish: 1.0, speed: 34, radius: 22, colour: '#8a7fd6', weight: 55 },
  bat: { banish: 0.55, speed: 72, colour: '#c65f7a', radius: 14, weight: 30 },
  cloud: { banish: 2.0, speed: 18, colour: '#5a5f7a', radius: 38, weight: 15 },
}

// Lantern powers, granted when a green lantern mote is collected.
export const POWERS = {
  wide: { seconds: 12, label: 'SOROT LEBAR' },
  slow: { seconds: 10, label: 'BADAI LAMBAT' },
  double: { seconds: 12, label: 'SKOR GANDA' },
  shield: { seconds: 0, label: 'PERISAI' },
}
export const POWER_ORDER = ['wide', 'slow', 'double', 'shield']

// Wave tiers: 12 designed steps, then the last tier keeps scaling.
export function waveTier(wave) {
  const step = Math.min(wave, 12)
  return {
    moteEvery: Math.max(0.55, 1.5 - step * 0.075), // seconds between mote spawns
    foeEvery: Math.max(1.4, 3.4 - step * 0.17), // seconds between foe spawns
    moteSpeed: 1 + (step - 1) * 0.07,
    foeSpeed: 1 + (step - 1) * 0.06,
    maxMotes: Math.min(16, 6 + step),
    maxFoes: Math.min(7, 1 + Math.floor(step / 2)),
    goldenChance: Math.min(0.22, 0.05 + step * 0.012),
  }
}

// Colours of the night: deep sea, warm lamp light, cold storm.
export const PALETTE = {
  skyTop: '#0b1030',
  skyMid: '#16204d',
  skyLow: '#2a2a55',
  seaTop: '#12283e',
  seaDeep: '#0a1826',
  rock: '#3a3348',
  rockEdge: '#574d6b',
  tower: '#f4ead2',
  towerStripe: '#c8452c',
  lampGlass: '#ffe9a8',
  beamCore: 'rgba(255, 236, 160, 0.55)',
  beamEdge: 'rgba(255, 236, 160, 0.10)',
  hudPanel: 'rgba(8, 12, 32, 0.72)',
  hudBorder: 'rgba(255, 233, 168, 0.35)',
  hudText: '#ffe9a8',
  hudDim: '#9fb4d8',
  danger: '#ff5a5a',
}
