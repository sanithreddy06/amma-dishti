import { context, playClip, type Clips } from './media'
import { words } from './dialogue'
export function teluguVoice(voices: SpeechSynthesisVoice[]) {
  const list = voices.filter((v) => /^te([-_]|$)/i.test(v.lang))
  return (
    list.find((v) => /shruti|siri|female|lakshmi|mohana/i.test(v.name)) ??
    list.find((v) => v.localService) ??
    list[0]
  )
}
export async function loadClips(keys: string[], custom: Clips) {
  const clips = new Map(custom)
  if (context) {
    await Promise.all(
      keys.map(async (key) => {
        if (clips.has(key)) return
        try {
          const file = await fetch('/voice/' + key + '.mp3')
          if (file.ok) clips.set(key, await context!.decodeAudioData(await file.arrayBuffer()))
        } catch {
          /* Device Telugu speech can still be used. */
        }
      }),
    )
  }
  return clips
}
export const duration = (clip?: AudioBuffer) => Math.max(2.8, (clip?.duration ?? 4) + 0.4)
export function chime(destination: AudioNode) {
  const ctx = destination.context
  for (const [i, hz] of [784, 1175, 1568, 2348].entries()) {
    const tone = ctx.createOscillator(),
      volume = ctx.createGain()
    tone.type = 'sine'
    tone.frequency.value = hz
    const at = ctx.currentTime + i * 0.014
    volume.gain.setValueAtTime(0.001, at)
    volume.gain.exponentialRampToValueAtTime(0.095 / (i + 1), at + 0.021)
    volume.gain.exponentialRampToValueAtTime(0.0001, at + 1.55)
    tone.connect(volume).connect(destination)
    tone.start(at)
    tone.stop(at + 1.6)
  }
}

// One cancellable voice at a time. Use device speech only when the selected recording cannot play.
export function narration(
  key: string,
  clip: AudioBuffer | undefined,
  custom: boolean,
  muted: boolean,
  notify: (failed: boolean) => void,
) {
  const synth = window.speechSynthesis
  let active = true,
    spoken = false,
    paused = false,
    pending = false,
    finished = false,
    failed = false
  let source: AudioBufferSourceNode | undefined
  let age = 0,
    startedAt = 0
  const output = context?.createGain()
  if (output) {
    output.gain.value = muted ? 0 : 1
    output.connect(context!.destination)
  }
  const voice =
    !muted && !custom && (!clip || context?.state !== 'running') && synth && teluguVoice(synth.getVoices())
  function fallback() {
    if (!active || failed) return
    failed = true
    pending = false
    if (spoken) {
      spoken = false
      synth.cancel()
    }
    if (clip && output && (paused || context?.state === 'running')) {
      source = playClip(clip, output)
      startedAt = age
      notify(false)
    } else {
      notify(true)
    }
  }
  if (output && (key === 'hello' || key === 'bye' || key === 'light')) chime(output)
  if (voice && window.SpeechSynthesisUtterance) {
    const utterance = new SpeechSynthesisUtterance(words[key][0])
    utterance.lang = 'te-IN'
    utterance.voice = voice
    utterance.rate = 0.91
    utterance.pitch = 1
    pending = true
    utterance.onstart = () => {
      if (active && !failed) {
        pending = false
        notify(false)
      }
    }
    utterance.onend = () => {
      if (active && !failed) {
        finished = true
        spoken = false
        pending = false
      }
    }
    utterance.onerror = fallback
    spoken = true
    try {
      synth.resume()
      synth.speak(utterance)
    } catch {
      fallback()
    }
  } else fallback()
  return {
    progress(seconds: number) {
      age = seconds
      if ((pending && age > 1.4) || (spoken && age > 12)) fallback()
      if (finished) return Math.min(1, age / 2.8)
      return Math.min(spoken ? 0.96 : 1, (age - startedAt) / duration(clip))
    },
    setMuted(value: boolean) {
      if (output) output.gain.value = value ? 0 : 1
      if (value && spoken) {
        spoken = false
        pending = false
        failed = true
        synth.cancel()
        if (clip && output && context && age < clip.duration) {
          source = context.createBufferSource()
          source.buffer = clip
          source.connect(output)
          source.start(0, age)
        }
      }
    },
    pause(value: boolean) {
      if (paused === value) return
      paused = value
      if (spoken) {
        if (value) synth.pause()
        else synth.resume()
      }
      if (value) void context?.suspend().catch(() => {})
      else void context?.resume().catch(() => {})
    },
    stop() {
      active = false
      if (spoken) synth.cancel()
      source?.stop()
      output?.disconnect()
      if (paused) void context?.resume().catch(() => {})
    },
  }
}
