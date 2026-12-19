import { useState, useRef, useEffect } from 'react'
import { Mic, Upload, Play, Trash2, Square, ChevronLeft, ChevronRight } from 'lucide-react'
import { words, type Translate } from './dialogue'
import { decodeClip, playClip, unlock, type Clips } from './media'

type State = 'idle' | 'pending' | 'recording' | 'saving' | 'playing'
export function Voice({
  t,
  lines,
  clips,
  save,
}: {
  t: Translate
  lines: string[]
  clips: Clips
  save: (c: Clips) => void
}) {
  const [consent, agree] = useState(clips.size > 0)
  const [index, select] = useState(0)
  const [status, set] = useState<State>('idle')
  const [error, warn] = useState('')
  const [seconds, tick] = useState(0)
  const [deleting, confirmDelete] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const recorder = useRef<MediaRecorder | null>(null)
  const mic = useRef<MediaStream | null>(null)
  const playing = useRef<AudioBufferSourceNode | null>(null)
  const closed = useRef(false)
  const key = lines[index]
  const clip = clips.get(key)
  const count = lines.filter((k) => clips.has(k)).length
  const busy = status !== 'idle'
  const supported = !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined'
  function stopMic() {
    mic.current?.getTracks().forEach((track) => track.stop())
    mic.current = null
  }
  useEffect(() => {
    closed.current = false
    return () => {
      closed.current = true
      if (recorder.current?.state === 'recording') recorder.current.stop()
      playing.current?.stop()
      stopMic()
    }
  }, [])
  useEffect(() => {
    if (status !== 'recording') return
    const start = performance.now()
    const id = setInterval(() => {
      const elapsed = Math.floor((performance.now() - start) / 1000)
      tick(elapsed)
      if (elapsed >= 20 && recorder.current?.state === 'recording') recorder.current.stop()
    }, 200)
    return () => clearInterval(id)
  }, [status])
  async function add(blob: Blob) {
    if (closed.current || !consent) return
    set('saving')
    warn('')
    try {
      const audio = await decodeClip(blob)
      if (!closed.current) save(new Map(clips).set(key, audio))
    } catch {
      warn(
        t(
          'గొంతు స్పష్టంగా ఉన్న ఆడియో ఎంచుకోండి (20 సెకన్లు, 8 MB లోపు).',
          'Try a clear audio clip up to 20 seconds and 8 MB.',
        ),
      )
    } finally {
      set('idle')
    }
  }
  async function record() {
    if (!consent || busy) return
    unlock()
    set('pending')
    warn('')
    tick(0)
    try {
      mic.current = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (closed.current) {
        stopMic()
        return
      }
      const rec = (recorder.current = new MediaRecorder(mic.current))
      const parts: Blob[] = []
      rec.ondataavailable = (e) => parts.push(e.data)
      rec.onstop = () => {
        stopMic()
        void add(new Blob(parts, { type: rec.mimeType }))
      }
      rec.start()
      set('recording')
    } catch {
      stopMic()
      set('idle')
      warn(t('మైక్ అనుమతి ఇవ్వండి లేదా ఆడియో ఎంచుకోండి.', 'Allow microphone access or upload a recording.'))
    }
  }
  function go(next: number) {
    warn('')
    select(next)
    confirmDelete(false)
  }
  return (
    <div className="voice">
      <p>
        {t('నచ్చిన మాటలు రికార్డ్ చేయండి. మిగతావి అమ్మ చెబుతుంది.', 'Record any lines you like. Amma will say the rest.')}
      </p>
      <label className="consent">
        <input
          type="checkbox"
          checked={consent}
          disabled={busy || clips.size > 0}
          onChange={(e) => agree(e.target.checked)}
        />
        {t('అమ్మ గొంతు వాడటానికి ఆమె అనుమతి తీసుకున్నాను.', 'I have my mother’s permission to use her voice.')}
      </label>
      <strong>
        {count}/15 {t('సిద్ధం', 'recorded')}
      </strong>
      <div className="line-list">
        {lines.map((k, i) => (
          <button
            disabled={busy}
            key={k}
            aria-current={i === index}
            aria-label={String(i + 1)}
            className={clips.has(k) ? 'saved' : ''}
            onClick={() => go(i)}
          >
            {i + 1}
          </button>
        ))}
      </div>
      <div className="quote" lang="te">
        {words[key][0]}
        <small>{words[key][1]}</small>
      </div>
      <div className="row">
        {status === 'recording' ? (
          <button className="primary" onClick={() => recorder.current?.stop()}>
            <Square />
            {t('ఆపు', 'Stop')} · {seconds}s
          </button>
        ) : (
          <>
            {supported && (
              <button className="primary" onClick={record} disabled={!consent || busy}>
                <Mic />
                {status === 'pending' ? '…' : clip ? t('మళ్లీ', 'Re-record') : t('రికార్డ్', 'Record')}
              </button>
            )}
            <input
              hidden
              ref={input}
              type="file"
              accept="audio/*"
              aria-label="Audio"
              disabled={!consent || busy}
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) void add(f)
                e.target.value = ''
              }}
            />
            <button
              className="secondary"
              disabled={!consent || busy}
              onClick={() => {
                unlock()
                input.current?.click()
              }}
            >
              <Upload />
              {t('ఆడియో', 'Upload')}
            </button>
          </>
        )}
      </div>
      {clip && (
        <div className="row">
          <button
            disabled={busy && status !== 'playing'}
            onClick={() => {
              if (status === 'playing') {
                playing.current?.stop()
                return
              }
              unlock()
              const source = (playing.current = playClip(clip))
              source.onended = () => set('idle')
              set('playing')
            }}
          >
            {status === 'playing' ? <Square /> : <Play />}
            {clip.duration.toFixed(1)} s
          </button>
          <button
            className="danger"
            disabled={busy}
            onClick={() => {
              const next = new Map(clips)
              next.delete(key)
              save(next)
            }}
          >
            <Trash2 />
            {t('తొలగించు', 'Delete')}
          </button>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="row between">
        <button disabled={busy || !index} onClick={() => go(index - 1)}>
          <ChevronLeft />
          {t('వెనక్కి', 'Back')}
        </button>
        <button disabled={busy || index === 14} onClick={() => go(index + 1)}>
          {clip ? t('తర్వాత', 'Next') : t('దాటవేయి', 'Skip')}
          <ChevronRight />
        </button>
      </div>
      <small>
        {t(
          'నిశ్శబ్దాన్ని కత్తిరించి, శబ్దం సరిచేస్తాం. రికార్డింగులు ఈ ట్యాబ్‌లో మాత్రమే ఉంటాయి.',
          'Silence is trimmed and volume balanced. Clips last until you reload or close this tab.',
        )}
      </small>
      {clips.size > 0 && (
        <button
          className="danger"
          disabled={busy}
          onClick={() => {
            if (!deleting) confirmDelete(true)
            else {
              save(new Map())
              agree(false)
              go(0)
            }
          }}
        >
          <Trash2 />
          {deleting
            ? t('తొలగించడానికి మళ్లీ నొక్కండి', 'Tap again to confirm')
            : t('అన్నీ తొలగించు', 'Delete all recordings')}
        </button>
      )}
    </div>
  )
}
