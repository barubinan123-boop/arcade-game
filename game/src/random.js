// random.js — a tiny seeded generator (mulberry32) so screenshot scenes
// and the autoplay demo can be reproduced exactly from one seed.
'use strict'

export function makeRng(seed) {
  let a = seed >>> 0
  return function next() {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function pickWeighted(rng, table) {
  let total = 0
  for (const key of Object.keys(table)) total += table[key].weight
  let roll = rng() * total
  for (const key of Object.keys(table)) {
    roll -= table[key].weight
    if (roll <= 0) return key
  }
  return Object.keys(table)[0]
}

export function range(rng, low, high) {
  return low + rng() * (high - low)
}

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)]
}
