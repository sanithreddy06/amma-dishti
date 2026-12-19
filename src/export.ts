import { draw, type Stage } from './art'
import { duration, chime } from './audio'
import { context, canvas, type Clips } from './media'
export function videoFormat() {
  if (
    !context?.createMediaStreamDestination ||
    !window.MediaRecorder ||
    !HTMLCanvasElement.prototype.captureStream
  )
    return
  return [
    'video/webm;codecs=vp8,opus',
    'video/mp4;codecs=avc1.42E01F,mp4a.40.2',
    'video/webm',
    'video/mp4',
  ].find((t) => MediaRecorder.isTypeSupported(t))
}

// Render again for export so skips and pauses during playback never cut off a line.
// Web Speech has no capture stream. Use the local voice track and custom clips.
export function recordVideo(
  stage: Stage,
  lines: string[],
  clips: Clips,
  update: (v: number) => void,
  signal: AbortSignal,
) {
  return new Promise<Blob>((resolve, reject) => {
    const format = videoFormat(),
      ctx = context
    if (!format || !ctx || !lines.every((key) => clips.has(key))) throw Error('unavailable')
    const sheet = canvas(1000, 750)
    const pen = sheet.getContext('2d')!
    const stream = sheet.captureStream(24)
    const audio = ctx.createMediaStreamDestination()
    stream.addTrack(audio.stream.getAudioTracks()[0])
    const chunks: Blob[] = []
    let id = 0,
      rec: MediaRecorder | undefined,
      ended = false
    const sources: AudioBufferSourceNode[] = []
    function abort() {
      finish(false)
    }
    function visibility() {
      if (document.hidden) abort()
    }
    function finish(ok: boolean) {
      if (ended) return
      ended = true
      signal.removeEventListener('abort', abort)
      document.removeEventListener('visibilitychange', visibility)
      cancelAnimationFrame(id)
      sources.forEach((s) => s.stop())
      if (rec && rec.state !== 'inactive') rec.stop()
      stream.getTracks().forEach((track) => track.stop())
      if (!ok) reject(Error('stopped'))
    }
    try {
      rec = new MediaRecorder(stream, { mimeType: format, videoBitsPerSecond: 2600000 })
      rec.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data)
      }
      rec.onerror = abort
      rec.onstop = () => {
        if (chunks.length) resolve(new Blob(chunks, { type: format.split(';')[0] }))
        else reject(Error('empty'))
      }
      signal.addEventListener('abort', abort)
      document.addEventListener('visibilitychange', visibility)
      const lengths = lines.map((k) => duration(clips.get(k)))
      const total = lengths.reduce((a, b) => a + b, 0)
      draw(pen, stage, lines[0], 0, 0, 0)
      rec.start(1000)
      chime(audio)
      const start = ctx.currentTime + 0.08
      let time = start
      lines.forEach((k, i) => {
        const source = ctx.createBufferSource()
        source.buffer = clips.get(k)!
        source.connect(audio)
        source.start(time)
        sources.push(source)
        time += lengths[i]
      })
      let prev = -1
      function tick() {
        const elapsed = Math.max(0, ctx!.currentTime - start)
        if (elapsed >= total) {
          finish(true)
          return
        }
        if (elapsed - prev >= 1 / 30) {
          let i = 0,
            t = elapsed
          while (i < lines.length - 1 && t >= lengths[i]) t -= lengths[i++]
          draw(pen, stage, lines[i], i, t / lengths[i], t)
          update(Math.floor((elapsed / total) * 100))
          prev = elapsed
        }
        id = requestAnimationFrame(tick)
      }
      tick()
    } catch {
      abort()
    }
  })
}
