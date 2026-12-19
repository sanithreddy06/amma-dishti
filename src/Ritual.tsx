import { useRef, useEffect, useState } from 'react'
import {
  Pause,
  Play,
  SkipForward,
  RotateCcw,
  ChevronLeft,
  LoaderCircle,
  Download,
  Share2,
  Video,
  Trash2,
} from 'lucide-react'
import { type Translate, words, blessing, phase, phases } from './dialogue'
import { unlock, download, type Clips } from './media'
import { artwork, draw, certificate, type Stage } from './art'
import { loadClips, narration, duration } from './audio'
import { recordVideo, videoFormat } from './export'
import './ritual.css'

type Props = {
  t: Translate
  muted: boolean
  lines: string[]
  clips: Clips
  frame: HTMLCanvasElement
  style: number
  character: number
  back: () => void
  remove: () => void
  restart: () => void
}
type Resources = { stage: Stage; audio: Clips }
export default function Ritual(props: Props) {
  const { t, lines, clips, frame, back, character, style } = props
  const [ready, load] = useState<Resources>()
  const [error, fail] = useState(false)
  useEffect(() => {
    let open = true
    const synth = window.speechSynthesis
    const refresh = () => synth?.getVoices()
    synth?.addEventListener('voiceschanged', refresh)
    refresh()
    Promise.all([artwork(), loadClips(lines, clips)])
      .then(([art, audio]) => {
        if (open)
          load({
            stage: {
              ...art,
              photo: frame,
              style,
              character,
              reduce: matchMedia('(prefers-reduced-motion: reduce)').matches,
            },
            audio,
          })
      })
      .catch(() => fail(true))
    return () => {
      open = false
      synth?.removeEventListener('voiceschanged', refresh)
    }
  }, [lines, clips, frame, character, style])
  if (error)
    return (
      <main className="loading">
        <p role="alert">{t('చిత్రాలు రాలేదు. మళ్లీ ప్రయత్నించండి.', 'Couldn’t load the artwork. Please try again.')}</p>
        <button onClick={back}>{t('వెనక్కి', 'Back')}</button>
      </main>
    )
  if (!ready)
    return (
      <main className="loading">
        <LoaderCircle className="spin" />
        {t('అమ్మ వస్తోంది…', 'Amma is on her way…')}
      </main>
    )
  return <Player {...props} {...ready} />
}

function Player(props: Props & Resources) {
  const { t, muted, lines, clips, back, stage, audio } = props
  const [index, go] = useState(0)
  const [take, replay] = useState(0)
  const [paused, freeze] = useState(false)
  const [unavailable, warn] = useState(false)
  const sheet = useRef<HTMLCanvasElement>(null)
  const sound = useRef<ReturnType<typeof narration> | null>(null)
  const stopped = useRef(false)
  const silent = useRef(muted)
  useEffect(() => {
    silent.current = muted
    sound.current?.setMuted(muted)
  }, [muted])
  const key = lines[index]
  useEffect(() => {
    if (!key || !sheet.current) return
    const pen = sheet.current.getContext('2d')!
    const clip = audio.get(key)
    warn(false)
    sound.current = narration(key, clip, clips.has(key), silent.current, warn)
    if (stopped.current) sound.current?.pause(true)
    let elapsed = 0,
      last = performance.now(),
      id = 0,
      painted = -1
    function tick(now: number) {
      if (!stopped.current) elapsed += Math.max(0, now - last) / 1000
      last = now
      if (elapsed - painted >= 1 / 30) {
        const progress = sound.current?.progress(elapsed) ?? elapsed / duration(clip)
        draw(pen, stage, key, index, progress, elapsed)
        painted = elapsed
        if (progress >= 1) {
          go(index + 1)
          return
        }
      }
      id = requestAnimationFrame(tick)
    }
    tick(last)
    return () => {
      cancelAnimationFrame(id)
      sound.current?.stop()
      sound.current = null
    }
  }, [audio, clips, index, key, stage, take])
  function pause(value: boolean) {
    stopped.current = value
    freeze(value)
    sound.current?.pause(value)
  }
  useEffect(() => {
    function hide() {
      if (document.hidden && key) pause(true)
    }
    document.addEventListener('visibilitychange', hide)
    return () => document.removeEventListener('visibilitychange', hide)
  }, [key])
  function play(at: number) {
    unlock()
    pause(false)
    go(at)
    replay((v) => v + 1)
  }
  if (!key)
    return (
      <Finale
        {...props}
        again={() => {
          props.restart()
        }}
      />
    )
  return (
    <main className="theatre">
      <div className="between row">
        <button onClick={back}>
          <ChevronLeft />
          {t('ఫోటో', 'Photo')}
        </button>
        <strong>{t(...phases[phase(index)])}</strong>
        <span>{index + 1} / 15</span>
      </div>
      <div
        className="track"
        role="progressbar"
        aria-label={t('దిష్టి', 'Ritual')}
        aria-valuemin={1}
        aria-valuemax={15}
        aria-valuenow={index + 1}
      >
        {lines.map((k, i) => (
          <i key={k} className={i <= index ? 'filled' : ''} />
        ))}
      </div>
      <div className="scene">
        <canvas ref={sheet} width="1000" height="750" aria-label={words[key].join(' ')} />
        <div className="captions" aria-live="polite" lang="te">
          {words[key][0]}
          <small>{words[key][1]}</small>
        </div>
      </div>
      {unavailable && !muted && (
        <p role="status">
          {t('తెలుగు గొంతు అందుబాటులో లేదు. మాటలు చదవండి.', 'Telugu voice unavailable. Follow the subtitles.')}
        </p>
      )}
      <div className="controls row">
        <button onClick={() => play(index)}>
          <RotateCcw />
          {t('మళ్లీ విను', 'Replay')}
        </button>
        <button className="primary" onClick={() => pause(!paused)}>
          {paused ? <Play /> : <Pause />}
          {paused ? t('కొనసాగించు', 'Resume') : t('ఆపు', 'Pause')}
        </button>
        <button onClick={() => play(index + 1)}>
          {t('తర్వాత', 'Skip')}
          <SkipForward />
        </button>
      </div>
      <button className="restart" onClick={() => play(0)}>
        {t('మొదటి నుంచి', 'Restart ritual')}
      </button>
    </main>
  )
}

function Finale({ t, stage, audio, lines, again, back, remove }: Props & Resources & { again: () => void }) {
  const [message] = useState(blessing)
  const [picture, setPicture] = useState<File>()
  const [src, url] = useState('')
  const [movie, setMovie] = useState<Blob>()
  const [progress, setProgress] = useState<number>()
  const [error, notify] = useState('')
  const abort = useRef<AbortController | null>(null)
  const canRecord = videoFormat() && lines.every((k) => audio.has(k))
  const canShare = picture && navigator.canShare?.({ files: [picture] })
  const recording = progress !== undefined
  useEffect(() => {
    let open = true,
      objectUrl = ''
    certificate(stage, message)
      .then((blob) => {
        if (!open) return
        objectUrl = URL.createObjectURL(blob)
        url(objectUrl)
        setPicture(new File([blob], 'AmmaDishti.png', { type: 'image/png' }))
      })
      .catch(() => notify('PNG'))
    return () => {
      open = false
      URL.revokeObjectURL(objectUrl)
      abort.current?.abort()
    }
  }, [stage, message])
  async function exportMovie() {
    const controller = (abort.current = new AbortController())
    const ctx = unlock()
    setProgress(0)
    notify('')
    try {
      if (!ctx) throw Error()
      await ctx.resume()
      if (!controller.signal.aborted)
        setMovie(await recordVideo(stage, lines, audio, setProgress, controller.signal))
    } catch {
      if (!controller.signal.aborted) notify('video')
    } finally {
      setProgress(undefined)
    }
  }
  return (
    <main className="final">
      {src && <img className="cert" src={src} alt={message.join(' ')} />}
      <div>
        <h2 lang="te">దిష్టి పోయింది!</h2>
        <p lang="te">{message[0]}</p>
        <small>{message[1]}</small>
        {picture && (
          <div className="row">
            <button className="primary" onClick={() => download(picture, picture.name)}>
              <Download />
              {t('జ్ఞాపిక', 'Certificate')} · PNG
            </button>
            {canShare && (
              <button
                className="secondary"
                onClick={() =>
                  navigator.share({ files: [picture], title: 'AmmaDishti' }).catch((e) => {
                    if (e.name !== 'AbortError') notify('share')
                  })
                }
              >
                <Share2 />
                {t('పంచుకో', 'Share')}
              </button>
            )}
          </div>
        )}
        {movie ? (
          <button
            className="secondary"
            onClick={() => download(movie, 'AmmaDishti.' + movie.type.split('/')[1])}
          >
            <Download />
            {t('వీడియో దాచుకో', 'Download video')}
          </button>
        ) : recording ? (
          <div role="status">
            <progress value={progress} max="100" />
            <p>
              {progress}% · {t('ఈ ట్యాబ్ తెరిచి ఉంచండి', 'Keep this tab visible')}
            </p>
            <button onClick={() => abort.current?.abort()}>{t('రద్దు', 'Cancel')}</button>
          </div>
        ) : canRecord ? (
          <>
            <button className="secondary" onClick={exportMovie}>
              <Video />
              {t('వీడియో తయారు చేయి', 'Create video')}
            </button>
            <small>
              {t(
                'పూర్తి వీడియోలో తెలుగు ఆడియో, ఎంచుకున్న రికార్డింగులు ఉంటాయి.',
                'Full ritual with built-in Telugu audio and your selected recordings.',
              )}
            </small>
          </>
        ) : null}
        {error && (
          <p role="alert">
            {error} · {t('వీలు కాలేదు, మళ్లీ ప్రయత్నించండి.', 'Couldn’t finish. Please retry.')}
          </p>
        )}
        <div className="row">
          <button disabled={recording} onClick={again}>
            <RotateCcw />
            {t('మళ్లీ చూడు', 'Replay ritual')}
          </button>
          <button disabled={recording} onClick={back}>
            {t('ఫోటో మార్చు', 'Change photo')}
          </button>
          <button disabled={recording} className="danger" onClick={remove}>
            <Trash2 />
            {t('తొలగించు', 'Remove')}
          </button>
        </div>
      </div>
    </main>
  )
}
