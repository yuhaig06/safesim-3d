const COOLDOWN_MS = 3500
const STORAGE_KEY = 'safesim-voice'

let enabled = true
try {
  enabled = window.localStorage.getItem(STORAGE_KEY) !== 'off'
} catch {
  /* storage unavailable */
}
const lastSpokenAt = new Map<string, number>()

export function isVoiceEnabled() {
  return enabled
}

export function setVoiceEnabled(value: boolean) {
  enabled = value
  try {
    window.localStorage.setItem(STORAGE_KEY, value ? 'on' : 'off')
  } catch {
    /* storage unavailable */
  }
  if (!value && typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel()
  }
}

export function speak(text: string, key = text, force = false) {
  if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return
  const now = Date.now()
  if (!force && now - (lastSpokenAt.get(key) ?? 0) < COOLDOWN_MS) return
  lastSpokenAt.set(key, now)
  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = 'vi-VN'
  utterance.rate = 0.95
  utterance.pitch = 1.05
  const vietnameseVoice = window.speechSynthesis.getVoices().find((voice) => voice.lang.toLowerCase().startsWith('vi'))
  if (vietnameseVoice) utterance.voice = vietnameseVoice
  window.speechSynthesis.speak(utterance)
}
