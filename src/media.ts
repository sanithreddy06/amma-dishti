export function canvas(width: number, height = width) {
  const el = document.createElement('canvas')
  el.width = width
  el.height = height
  return el
}
export function blobOf(source: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) =>
    source.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG')))),
  )
}
export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 30000)
}

// Read intrinsic size before decoding compressed photos.
export function dimensions(data: DataView) {
  const u32 = (at: number) => data.getUint32(at)
  const u16 = (at: number) => data.getUint16(at)
  if (u32(0) === 0x89504e47 && u32(4) === 0x0d0a1a0a) return [u32(16), u32(20)]
  if (u32(0) === 0x52494646 && u32(8) === 0x57454250) {
    const type = u32(12)
    if (type === 0x56503858)
      return [1 + (data.getUint32(24, true) & 0xffffff), 1 + (data.getUint32(27, true) & 0xffffff)]
    if (type === 0x5650384c) {
      const bits = data.getUint32(21, true)
      return [1 + (bits & 16383), 1 + ((bits >> 14) & 16383)]
    }
    if (type === 0x56503820) return [data.getUint16(26, true) & 16383, data.getUint16(28, true) & 16383]
  }
  if (u16(0) === 0xffd8) {
    let i = 2
    while (data.getUint8(i) === 255) {
      if (data.getUint8(i + 1) === 255) {
        i++
        continue
      }
      const marker = data.getUint8(i + 1)
      if ([192, 193, 194, 195, 197, 198, 199, 201, 202, 203, 205, 206, 207].includes(marker))
        return [u16(i + 7), u16(i + 5)]
      if (marker === 218 || marker === 217) break
      i += 2 + u16(i + 2)
    }
  }
  throw Error('format')
}
export function snapshot(image: CanvasImageSource, w: number, h: number) {
  const scale = Math.min(1, 2560 / Math.max(w, h))
  const out = canvas(Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale)))
  const ctx = out.getContext('2d')!
  ctx.fillStyle = '#fff9ea'
  ctx.fillRect(0, 0, out.width, out.height)
  ctx.drawImage(image, 0, 0, out.width, out.height)
  return out
}
export async function readPhoto(file: File) {
  if (file.size > 20 * 1024 * 1024) throw Error('large')
  const [w, h] = dimensions(new DataView(await file.slice(0, 2097152).arrayBuffer()))
  if (!w || !h || w * h > 50000000 || Math.max(w, h) > 16000) throw Error('large')
  const img = new Image()
  const url = URL.createObjectURL(file)
  try {
    img.src = url
    await img.decode()
    return snapshot(img, img.naturalWidth, img.naturalHeight)
  } finally {
    URL.revokeObjectURL(url)
  }
}
export const clamp = (n: number, bound: number) => Math.max(-bound, Math.min(n, bound))
export type Crop = { x: number; y: number; z: number }
export function cropBox(w: number, h: number, { x, y, z }: Crop) {
  const s = Math.min(w, h) / z
  return [(w - s) / 2 - clamp(x * s, (w - s) / 2), (h - s) / 2 - clamp(y * s, (h - s) / 2), s] as const
}
export function cropped(photo: HTMLCanvasElement, crop: Crop) {
  const out = canvas(900)
  const [x, y, s] = cropBox(photo.width, photo.height, crop)
  out.getContext('2d')!.drawImage(photo, x, y, s, s, 0, 0, 900, 900)
  return out
}

export let context: AudioContext | undefined
export function unlock() {
  try {
    context ??= new AudioContext()
    if (context.state !== 'running') void context.resume().catch(() => {})
    window.speechSynthesis?.getVoices()
  } catch {
    /* Subtitles stay available without an audio device. */
  }
  return context
}
export type Clips = Map<string, AudioBuffer>
export function trimmed(samples: Float32Array, rate: number) {
  let peak = 0
  for (const v of samples) peak = Math.max(peak, Math.abs(v))
  if (peak < 0.002) throw Error('silent')
  const threshold = peak * 0.035
  let i = 0,
    j = samples.length - 1
  while (Math.abs(samples[i]) < threshold) i++
  while (Math.abs(samples[j]) < threshold) j--
  const pad = Math.floor(rate * 0.08)
  const output = samples.slice(Math.max(i - pad, 0), j + 1 + pad)
  if (output.length < rate * 0.2) throw Error('silent')
  for (let k = 0; k < output.length; k++) output[k] *= 0.88 / peak
  return output
}
export async function decodeClip(blob: Blob) {
  if (!context || !blob.size || blob.size > 8 * 1024 * 1024) throw Error('audio')
  const input = await context.decodeAudioData(await blob.arrayBuffer())
  if (input.duration > 21) throw Error('length')
  const samples = trimmed(input.getChannelData(0), input.sampleRate)
  const clip = context.createBuffer(1, samples.length, input.sampleRate)
  clip.copyToChannel(samples, 0)
  return clip
}
export function playClip(buffer: AudioBuffer, destination?: AudioNode) {
  const source = context!.createBufferSource()
  source.buffer = buffer
  source.connect(destination ?? context!.destination)
  source.start()
  return source
}
