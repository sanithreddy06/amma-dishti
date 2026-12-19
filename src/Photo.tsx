import { useState, useEffect, useRef, useMemo } from 'react'
import {
  Camera,
  ArrowRight,
  Upload,
  Trash2,
  RefreshCw,
  Move,
  ZoomIn,
  LockKeyhole,
  LoaderCircle,
} from 'lucide-react'
import type { Translate } from './dialogue'
import { readPhoto, cropped, clamp, snapshot, type Crop } from './media'
import { Modal } from './decor'

export function Photo({
  t,
  photo,
  setPhoto,
  crop,
  setCrop,
  start,
}: {
  t: Translate
  photo: HTMLCanvasElement | null
  setPhoto: (p: HTMLCanvasElement | null) => void
  crop: Crop
  setCrop: (c: Crop) => void
  start: (p: HTMLCanvasElement) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const capture = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [camera, setCamera] = useState(false)
  const [over, setOver] = useState(false)
  const drag = useRef<Crop | null>(null)
  const preview = useRef<HTMLCanvasElement>(null)
  const frame = useMemo(() => photo && cropped(photo, crop), [photo, crop])
  useEffect(() => {
    if (frame) preview.current?.getContext('2d')?.drawImage(frame, 0, 0, 600, 600)
  }, [frame, loading])
  function change(p: HTMLCanvasElement | null) {
    setError('')
    setPhoto(p)
    setCrop({ x: 0, y: 0, z: 1 })
    setCamera(false)
  }
  async function read(f?: File) {
    if (!f || loading) return
    setLoading(true)
    try {
      change(await readPhoto(f))
    } catch (e) {
      setError(
        e instanceof Error && e.message === 'large'
          ? t('చిన్న ఫోటో ఎంచుకోండి (20 MB, 50 MP లోపు).', 'Choose a smaller photo, up to 20 MB and 50 MP.')
          : t(
              'ఈ ఫోటో తెరవలేకపోయాం. JPG, PNG లేదా WebP ఎంచుకోండి.',
              'Couldn’t read that photo. Try a JPG, PNG or WebP.',
            ),
      )
    } finally {
      setLoading(false)
    }
  }
  function move(x: number, y: number, z = crop.z) {
    if (photo) {
      const s = Math.min(photo.width, photo.height) / z
      setCrop({ x: clamp(x, (photo.width / s - 1) / 2), y: clamp(y, (photo.height / s - 1) / 2), z })
    }
  }
  function openCamera() {
    if (/iPhone|iPad|Android/i.test(navigator.userAgent)) capture.current?.click()
    else setCamera(true)
  }
  return (
    <>
      <input
        hidden
        ref={input}
        aria-label="Photo"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => {
          void read(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      <input
        hidden
        ref={capture}
        aria-label="Camera"
        type="file"
        accept="image/*"
        capture="user"
        onChange={(e) => {
          void read(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      <div
        className={'photo-box' + (over ? ' over' : '') + (photo ? ' editing' : '')}
        onDragOver={(e) => {
          e.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setOver(false)
          void read(e.dataTransfer.files?.[0])
        }}
      >
        {loading ? (
          <div className="loading">
            <LoaderCircle className="spin" />
            {t('ఫోటో సిద్ధమవుతోంది…', 'Preparing your photo…')}
          </div>
        ) : frame ? (
          <div className="crop">
            <canvas
              width="600"
              height="600"
              tabIndex={0}
              aria-label={t('ఫోటో జరపండి', 'Reposition photo')}
              ref={preview}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId)
                drag.current = { x: e.clientX, y: e.clientY, z: crop.z }
              }}
              onPointerMove={(e) => {
                if (drag.current) {
                  const width = e.currentTarget.clientWidth
                  move(
                    crop.x + (e.clientX - drag.current.x) / width,
                    crop.y + (e.clientY - drag.current.y) / width,
                  )
                  drag.current = { x: e.clientX, y: e.clientY, z: crop.z }
                }
              }}
              onLostPointerCapture={() => (drag.current = null)}
              onKeyDown={(e) => {
                if (e.key.startsWith('Arrow')) {
                  e.preventDefault()
                  move(
                    crop.x + (e.key === 'ArrowRight' ? 0.03 : e.key === 'ArrowLeft' ? -0.03 : 0),
                    crop.y + (e.key === 'ArrowDown' ? 0.03 : e.key === 'ArrowUp' ? -0.03 : 0),
                  )
                }
              }}
            />
            <div className="tools">
              <small>
                <Move size={16} />
                {t('ఫోటో జరపండి', 'Drag to move')}
              </small>
              <label>
                <ZoomIn size={18} />
                <input
                  type="range"
                  aria-label={t('జూమ్', 'Zoom')}
                  min={1}
                  max={3}
                  step=".01"
                  value={crop.z}
                  onChange={(e) => {
                    const z = Number(e.target.value)
                    move((crop.x * z) / crop.z, (crop.y * z) / crop.z, z)
                  }}
                />
              </label>
              <button onClick={() => input.current?.click()}>
                <RefreshCw />
                {t('మార్చు', 'Replace')}
              </button>
              <button className="danger" onClick={() => change(null)}>
                <Trash2 />
                {t('తొలగించు', 'Remove')}
              </button>
            </div>
            <button className="primary wide" onClick={() => start(frame)}>
              {t('దిష్టి తీయించుకుందాం', 'Start my dishti')}
              <ArrowRight />
            </button>
          </div>
        ) : (
          <>
            <button
              className="picture"
              aria-label={t('ఫోటో జోడించు', 'Add photo')}
              onClick={() => input.current?.click()}
            >
              <img src="/picture.svg" alt="" />
            </button>
            <button className="primary" onClick={() => input.current?.click()}>
              <Upload />
              {t('ఫోటో ఎంచుకో', 'Choose photo')}
            </button>
            <button className="camera" onClick={openCamera}>
              <Camera />
              {t('కెమెరాతో తీయి', 'Take a photo')}
            </button>
            <small className="formats">
              JPG, PNG, WebP <span>•</span> {t('20 MB వరకు', 'Up to 20 MB')}
            </small>
          </>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      <p className="private">
        <LockKeyhole />
        {t('నీ ఫోటో నీ దగ్గరే ఉంటుంది', 'Your photo stays on your device')}
      </p>
      {camera && (
        <Modal title={t('కెమెరా', 'Camera')} close={() => setCamera(false)} t={t}>
          <CameraView t={t} take={change} />
        </Modal>
      )}
    </>
  )
}

function CameraView({ t, take }: { t: Translate; take: (p: HTMLCanvasElement) => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const [state, set] = useState('loading')
  useEffect(() => {
    let closed = false,
      stream: MediaStream | undefined
    async function init() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false })
        if (closed) {
          stream.getTracks().forEach((track) => track.stop())
          return
        }
        video.current!.srcObject = stream
        await video.current!.play()
        set('ready')
      } catch {
        set('error')
      }
    }
    void init()
    return () => {
      closed = true
      stream?.getTracks().forEach((track) => track.stop())
    }
  }, [])
  if (state === 'error')
    return (
      <p role="alert">
        {t(
          'కెమెరా అందుబాటులో లేదు. అనుమతి ఇవ్వండి లేదా ఫోటో ఎంచుకోండి.',
          'Camera unavailable. Allow camera access or choose a photo instead.',
        )}
      </p>
    )
  return (
    <>
      <video muted playsInline ref={video} />
      <button
        className="primary"
        disabled={state !== 'ready'}
        onClick={() => {
          const v = video.current!
          take(snapshot(v, v.videoWidth, v.videoHeight))
        }}
      >
        <Camera />
        {t('ఫోటో తీయి', 'Capture')}
      </button>
    </>
  )
}
