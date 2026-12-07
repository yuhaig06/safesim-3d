let audioContext: AudioContext | null = null
let masterGain: GainNode | null = null
let noiseBuffer: AudioBuffer | null = null
let blindSpotInterval: number | null = null
let sirenNodes: { osc: OscillatorNode; gain: GainNode; lfo: OscillatorNode } | null = null
let skidNodes: { source: AudioBufferSourceNode; gain: GainNode } | null = null

export function spatialVolume(distance: number, maxDistance = 42) {
  return Math.max(0, Math.min(1, 1 - distance / maxDistance))
}

export function spatialPan(lateral: number, distance: number) {
  if (distance < 0.5) return 0
  return Math.max(-0.85, Math.min(0.85, lateral / distance))
}

function getContext() {
  if (audioContext) return audioContext
  const AudioContextClass = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioContextClass) return null
  audioContext = new AudioContextClass()
  masterGain = audioContext.createGain()
  masterGain.gain.value = 0.45
  masterGain.connect(audioContext.destination)
  return audioContext
}

export function unlockAudio() {
  const ctx = getContext()
  if (ctx && ctx.state === 'suspended') void ctx.resume()
}

function getNoiseBuffer(ctx: AudioContext) {
  if (noiseBuffer) return noiseBuffer
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.6, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1
  noiseBuffer = buffer
  return buffer
}

function tone(options: {
  frequency: number
  endFrequency?: number
  duration: number
  type?: OscillatorType
  gain?: number
  delay?: number
  pan?: number
}) {
  const ctx = getContext()
  if (!ctx || !masterGain) return
  const { frequency, endFrequency = frequency, duration, type = 'sine', gain = 0.16, delay = 0, pan = 0 } = options
  const start = ctx.currentTime + delay
  const oscillator = ctx.createOscillator()
  const envelope = ctx.createGain()
  oscillator.type = type
  oscillator.frequency.setValueAtTime(frequency, start)
  oscillator.frequency.exponentialRampToValueAtTime(Math.max(30, endFrequency), start + duration)
  envelope.gain.setValueAtTime(0.0001, start)
  envelope.gain.exponentialRampToValueAtTime(gain, start + 0.015)
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  oscillator.connect(envelope)
  if (pan !== 0 && typeof ctx.createStereoPanner === 'function') {
    const panner = ctx.createStereoPanner()
    panner.pan.value = pan
    envelope.connect(panner)
    panner.connect(masterGain)
  } else {
    envelope.connect(masterGain)
  }
  oscillator.start(start)
  oscillator.stop(start + duration + 0.05)
}

function noise(options: { duration: number; gain?: number; frequency?: number; endFrequency?: number; type?: BiquadFilterType; delay?: number; pan?: number }) {
  const ctx = getContext()
  if (!ctx || !masterGain) return
  const { duration, gain = 0.18, frequency = 1200, endFrequency = frequency, type = 'bandpass', delay = 0, pan = 0 } = options
  const start = ctx.currentTime + delay
  const source = ctx.createBufferSource()
  source.buffer = getNoiseBuffer(ctx)
  source.loop = true
  const filter = ctx.createBiquadFilter()
  filter.type = type
  filter.frequency.setValueAtTime(frequency, start)
  filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFrequency), start + duration)
  const envelope = ctx.createGain()
  envelope.gain.setValueAtTime(0.0001, start)
  envelope.gain.exponentialRampToValueAtTime(gain, start + 0.02)
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  source.connect(filter)
  filter.connect(envelope)
  if (pan !== 0 && typeof ctx.createStereoPanner === 'function') {
    const panner = ctx.createStereoPanner()
    panner.pan.value = pan
    envelope.connect(panner)
    panner.connect(masterGain)
  } else {
    envelope.connect(masterGain)
  }
  source.start(start)
  source.stop(start + duration + 0.05)
}

export function playCorrect() {
  tone({ frequency: 659, duration: 0.16, type: 'triangle', gain: 0.18 })
  tone({ frequency: 880, duration: 0.22, type: 'triangle', gain: 0.18, delay: 0.12 })
}

export function playWrong() {
  tone({ frequency: 220, endFrequency: 140, duration: 0.28, type: 'sawtooth', gain: 0.14 })
  tone({ frequency: 160, endFrequency: 90, duration: 0.3, type: 'square', gain: 0.08, delay: 0.08 })
}

export function playCollision() {
  noise({ duration: 0.28, gain: 0.28, frequency: 900, endFrequency: 180, type: 'lowpass' })
  tone({ frequency: 90, endFrequency: 38, duration: 0.34, type: 'sine', gain: 0.3 })
}

export function playScreech() {
  noise({ duration: 0.42, gain: 0.14, frequency: 1400, endFrequency: 3600, type: 'bandpass' })
  tone({ frequency: 1150, endFrequency: 1900, duration: 0.36, type: 'sawtooth', gain: 0.05 })
}

export function playHorn(options: { volume?: number; pan?: number } = {}) {
  const volume = options.volume ?? 0.11
  const pan = options.pan ?? 0
  tone({ frequency: 349, duration: 0.38, type: 'sawtooth', gain: volume, pan })
  tone({ frequency: 440, duration: 0.38, type: 'sawtooth', gain: volume, pan })
}

export function setSkidScreech(on: boolean) {
  const ctx = getContext()
  if (!ctx || !masterGain) return
  if (on && !skidNodes) {
    const source = ctx.createBufferSource()
    source.buffer = getNoiseBuffer(ctx)
    source.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 2400
    filter.Q.value = 2.2
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.075, ctx.currentTime + 0.08)
    source.connect(filter)
    filter.connect(gain)
    gain.connect(masterGain)
    source.start()
    skidNodes = { source, gain }
  }
  if (!on && skidNodes) {
    const { source, gain } = skidNodes
    const now = ctx.currentTime
    gain.gain.cancelScheduledValues(now)
    gain.gain.setValueAtTime(gain.gain.value, now)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12)
    window.setTimeout(() => {
      try {
        source.stop()
      } catch {
        /* already stopped */
      }
    }, 180)
    skidNodes = null
  }
}

export function playBlindBeep() {
  tone({ frequency: 980, duration: 0.08, type: 'square', gain: 0.1 })
}

export function setBlindSpotAlarm(on: boolean) {
  if (on && blindSpotInterval === null) {
    playBlindBeep()
    blindSpotInterval = window.setInterval(playBlindBeep, 340)
  }
  if (!on && blindSpotInterval !== null) {
    window.clearInterval(blindSpotInterval)
    blindSpotInterval = null
  }
}

export function setSiren(on: boolean, volume = 0.14) {
  const ctx = getContext()
  if (!ctx || !masterGain) return
  if (on && !sirenNodes) {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    const lfo = ctx.createOscillator()
    const lfoGain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = 700
    gain.gain.value = 0.0001
    lfo.type = 'sine'
    lfo.frequency.value = 0.9
    lfoGain.gain.value = 160
    lfo.connect(lfoGain)
    lfoGain.connect(osc.frequency)
    gain.gain.setValueAtTime(0.0001, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + 0.15)
    osc.connect(gain)
    gain.connect(masterGain)
    osc.start()
    lfo.start()
    sirenNodes = { osc, gain, lfo }
  }
  if (on && sirenNodes) {
    sirenNodes.gain.gain.setTargetAtTime(volume, ctx.currentTime, 0.1)
  }
  if (!on && sirenNodes) {
    const { osc, gain, lfo } = sirenNodes
    const now = ctx.currentTime
    gain.gain.cancelScheduledValues(now)
    gain.gain.setValueAtTime(gain.gain.value, now)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2)
    window.setTimeout(() => {
      try {
        osc.stop()
        lfo.stop()
      } catch {
        /* already stopped */
      }
    }, 260)
    sirenNodes = null
  }
}

export function speakVietnamese(text: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = 'vi-VN'
  utterance.rate = 0.95
  utterance.pitch = 1.05
  const vietnameseVoice = window.speechSynthesis.getVoices().find((voice) => voice.lang.toLowerCase().startsWith('vi'))
  if (vietnameseVoice) utterance.voice = vietnameseVoice
  window.speechSynthesis.speak(utterance)
}
