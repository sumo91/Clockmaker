// All tones share a clock and a master bus. The high tick and pitched parts
// have separate envelopes so a same-beat block stays audible after collection.
let audio, master, noise
let on = true
export function unlock() {
  if (!audio) {
    audio = new AudioContext()
    master = audio.createGain()
    master.gain.value = 0.55
    master.connect(audio.destination)
    noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate)
    const samples = noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = 2 * Math.random() - 1
  }
  if (audio.state === 'suspended') audio.resume()
}
export function toggleAudio() {
  on = !on
  master.gain.setTargetAtTime(on ? 0.55 : 0, audio.currentTime, 0.008)
  return on
}
function hit(freq, volume, duration, offset = 0, type = 'sine', end = freq) {
  if (!audio || !on) return
  const start = audio.currentTime + offset
  const env = audio.createGain()
  const src = type === 'noise' ? audio.createBufferSource() : audio.createOscillator()
  if (type === 'noise') {
    src.buffer = noise
    const filter = audio.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = freq
    src.connect(filter).connect(env)
  } else {
    src.type = type
    src.frequency.setValueAtTime(freq, start)
    src.frequency.exponentialRampToValueAtTime(end, start + duration)
    src.connect(env)
  }
  env.gain.setValueAtTime(0.0001, start)
  env.gain.linearRampToValueAtTime(volume, start + 0.005)
  env.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  env.connect(master)
  src.start(start)
  src.stop(start + duration + 0.01)
}
function chime(f, delay = 0) {
  hit(f, 0.2, 1.15, delay)
  hit(f * 2.004, 0.09, 0.52, delay)
  hit(f * 3.01, 0.055, 0.24, delay)
}
export function click() {
  hit(3200, 0.5, 0.06, 0, 'noise')
  hit(1140, 0.16, 0.095, 0.024, 'triangle', 720)
  hit(2450, 0.12, 0.23, 0.032)
}
export function wind() {
  for (let i = 0; i < 6; i++) hit(1500 + 110 * i, 0.21, 0.08, i * 0.046, 'noise')
}
export function beat(frame) {
  hit(frame.tick % 2 ? 960 : 700, 0.095, 0.07, 0, 'triangle', 370)
  hit(3600, 0.13, 0.04, 0, 'noise')
  const notes = { cloud: 392, seed: 493.88, sun: 587.33, gear: 783.99, echo: 987.76, glass: 1174.66 }
  if (frame.ok) chime(notes[frame.part])
  if (frame.part === 'cloud') hit(4600, 0.07, 0.96, 0, 'noise')
  if (frame.events.length) hit(130, 0.25, 0.45, 0.1, 'triangle', 45)
  if (frame.defended) {
    chime(1174.66, 0.14)
    chime(1567.98, 0.23)
  }
  if (frame.failed) {
    hit(184, 0.28, 0.99, 0.09, 'triangle', 55)
    hit(400, 0.35, 0.62, 0.12, 'noise')
  } else if (frame.tick === 11) [392, 493.88, 587.33, 784].forEach((f, i) => chime(f, 0.2 + i * 0.13))
}
