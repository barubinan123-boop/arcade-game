// audio.js — every sound is synthesized with WebAudio: no audio files,
// no network, and silence until the keeper first interacts.
'use strict'

export function createAudio() {
  let ctx = null
  let master = null
  let musicTimer = null
  let musicStep = 0

  // A soft music-box loop in A minor, one quiet note per beat.
  const MELODY = [440, 523.25, 659.25, 523.25, 440, 392, 329.63, 392]

  function ensure() {
    if (ctx) return true
    try {
      const AC = window.AudioContext || window.webkitAudioContext
      if (!AC) return false
      ctx = new AC()
      master = ctx.createGain()
      master.gain.value = 0.35
      master.connect(ctx.destination)
      return true
    } catch {
      return false
    }
  }

  function tone(freq, seconds, type, volume, slideTo) {
    if (!ensure() || ctx.state === 'suspended') return
    try {
      const now = ctx.currentTime
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = type
      osc.frequency.setValueAtTime(freq, now)
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + seconds)
      gain.gain.setValueAtTime(volume, now)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds)
      osc.connect(gain)
      gain.connect(master)
      osc.start(now)
      osc.stop(now + seconds + 0.02)
    } catch {
      // Sound is garnish: a failure here must never break the game.
    }
  }

  const audio = {
    unlock() {
      if (ensure() && ctx.state === 'suspended') ctx.resume().catch(() => {})
    },
    collect(combo) {
      const base = 620 + Math.min(combo, 12) * 28
      tone(base, 0.14, 'sine', 0.5)
      tone(base * 1.5, 0.18, 'sine', 0.3)
    },
    golden() {
      tone(880, 0.12, 'triangle', 0.5)
      tone(1318, 0.2, 'triangle', 0.4)
      tone(1760, 0.28, 'sine', 0.3)
    },
    banish() {
      tone(300, 0.25, 'sawtooth', 0.25, 90)
    },
    flash() {
      tone(1200, 0.1, 'square', 0.18, 300)
    },
    hurt() {
      tone(180, 0.4, 'sawtooth', 0.5, 60)
      tone(90, 0.5, 'square', 0.3, 45)
    },
    wave() {
      tone(523.25, 0.12, 'triangle', 0.4)
      tone(659.25, 0.12, 'triangle', 0.4)
      tone(783.99, 0.22, 'triangle', 0.45)
    },
    power() {
      tone(392, 0.1, 'sine', 0.45)
      tone(523.25, 0.1, 'sine', 0.45)
      tone(659.25, 0.2, 'sine', 0.45)
    },
    gameOver() {
      tone(392, 0.3, 'triangle', 0.4)
      tone(329.63, 0.3, 'triangle', 0.4)
      tone(261.63, 0.6, 'triangle', 0.45)
    },
    startMusic() {
      if (!ensure() || musicTimer) return
      musicTimer = window.setInterval(() => {
        if (ctx.state !== 'running') return
        const note = MELODY[musicStep % MELODY.length]
        musicStep += 1
        tone(note, 0.5, 'sine', 0.07)
      }, 420)
    },
    stopMusic() {
      if (musicTimer) {
        window.clearInterval(musicTimer)
        musicTimer = null
      }
    },
  }
  return audio
}
