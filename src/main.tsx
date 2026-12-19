import { Analytics } from '@vercel/analytics/react'
import { createRoot } from 'react-dom/client'
import { useState, useEffect, lazy, Suspense } from 'react'
import { Volume2, VolumeX, Mic, ChevronRight, SlidersHorizontal, LoaderCircle, Heart } from 'lucide-react'
import { characters, styles, script, type Translate } from './dialogue'
import { Photo } from './Photo'
import { Decor, Flourish, Modal } from './decor'
import { Voice } from './Voice'
import { unlock, type Clips } from './media'
import '@fontsource-variable/noto-sans-telugu'
import '@fontsource-variable/noto-serif-telugu'
import '@fontsource-variable/dm-sans'
import '@fontsource-variable/fraunces'
import './style.css'

const Ritual = lazy(() => import('./Ritual'))
function App() {
  const [en, language] = useState(false)
  const t: Translate = (te, english) => (en ? english : te)
  const [muted, mute] = useState(false)
  const [panel, open] = useState('')
  const [photo, setPhoto] = useState<HTMLCanvasElement | null>(null)
  const [frame, show] = useState<HTMLCanvasElement | null>(null)
  const [crop, setCrop] = useState({ x: 0, y: 0, z: 1 })
  const [clips, save] = useState<Clips>(new Map())
  const [character, persona] = useState(0)
  const [style, kind] = useState(0)
  const [round, setRound] = useState(0)
  const [lines, change] = useState(() => script(0, 0))
  const count = lines.filter((k) => clips.has(k)).length
  useEffect(() => {
    document.documentElement.lang = en ? 'en' : 'te'
  }, [en])
  function start(p: HTMLCanvasElement | null) {
    unlock()
    show(p)
    window.scrollTo({ top: 0 })
  }
  const titles: Record<string, string> = {
    voice: t('అమ్మ గొంతు', 'Mother’s voice'),
    options: t('దిష్టి పద్ధతి', 'Ritual settings'),
    privacy: t('గోప్యత', 'Privacy'),
    help: t('ఎలా వాడాలి?', 'How it works'),
  }
  return (
    <div className={'page' + (frame ? ' watching' : '')}>
      <Decor />
      <header>
        <div className="brand">
          <img src="/lotus.svg" width="46" height="44" alt="" />
          <span>
            Amma<b>Dishti</b>
          </span>
        </div>
        <nav>
          <button
            className="icon"
            aria-label={muted ? t('శబ్దం ఆన్ చేయి', 'Unmute') : t('శబ్దం ఆపు', 'Mute')}
            onClick={() => {
              if (!frame) unlock()
              mute(!muted)
            }}
          >
            {muted ? <VolumeX /> : <Volume2 />}
          </button>
          <div className="languages">
            <button aria-pressed={!en} onClick={() => language(false)}>
              తెలుగు
            </button>
            <button aria-pressed={en} onClick={() => language(true)}>
              EN
            </button>
          </div>
        </nav>
      </header>
      {frame ? (
        <Suspense
          fallback={
            <main className="loading">
              <LoaderCircle className="spin" />
              {t('అమ్మ వస్తోంది…', 'Amma is on her way…')}
            </main>
          }
        >
          <Ritual
            key={round}
            {...{ t, muted, lines, clips, frame, style, character }}
            back={() => start(null)}
            remove={() => {
              start(null)
              setPhoto(null)
            }}
            restart={() => {
              setRound((r) => r + 1)
              change(script(character, style).map((k, i) => (clips.has(lines[i]) ? lines[i] : k)))
            }}
          />
        </Suspense>
      ) : (
        <>
          <main className="home">
            <div className="illustration">
              <img
                className="amma"
                src="/art/amma.webp"
                width="1254"
                height="1254"
                fetchPriority="high"
                alt={t(
                  'దిష్టి పళ్ళెంతో నవ్వుతూ పలకరిస్తున్న అమ్మ',
                  'A smiling Amma welcomes you with a traditional brass plate',
                )}
              />
              <span className="flame" />
            </div>
            <div className="welcome">
              <h1 lang="te">
                <i />
                అమ్మ <em>దిష్టి</em>
                <i />
              </h1>
              <p className="tagline">
                {t('నీ ఫోటో పెట్టు కన్నా, దిష్టి తీస్తాను!', 'Add your photo, dear. Amma will take the evil eye away!')}
              </p>
              <Photo {...{ t, photo, setPhoto, crop, setCrop, start }} />
              <div className="extras">
                <button onClick={() => open('voice')}>
                  <Mic />
                  {count ? titles.voice + ' · ' + count + '/15' : t('అమ్మ గొంతు జోడించు', 'Add mother’s voice')}
                  <ChevronRight size={16} />
                </button>
                <span />
                <button onClick={() => open('options')}>
                  <SlidersHorizontal />
                  {titles.options}
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </main>
          <footer>
            <Flourish />
            <div className="footer-row">
              <span>
                Made with <Heart size={14} fill="currentColor" /> for Amma
              </span>
              <button onClick={() => open('help')}>{titles.help}</button>
              <button onClick={() => open('privacy')}>{titles.privacy}</button>
            </div>
          </footer>
        </>
      )}
      {panel && (
        <Modal title={titles[panel]} t={t} close={() => open('')}>
          {panel === 'voice' && <Voice {...{ t, lines, clips, save }} />}
          {panel === 'options' && (
            <>
              <h3>{t('అమ్మ మాట తీరు', 'Amma’s personality')}</h3>
              <div className="options">
                {characters.map((pair, i) => (
                  <button
                    key={i}
                    aria-pressed={character === i}
                    onClick={() => {
                      persona(i)
                      change(script(i, style))
                    }}
                  >
                    {t(...pair)}
                  </button>
                ))}
              </div>
              <h3>{t('ఎలా దిష్టి తీయాలి?', 'Ritual style')}</h3>
              <div className="options">
                {styles.map((pair, i) => (
                  <button
                    key={i}
                    aria-pressed={style === i}
                    onClick={() => {
                      kind(i)
                      change(script(character, i))
                    }}
                  >
                    {t(...pair)}
                  </button>
                ))}
              </div>
              {clips.size > 0 && (
                <small>
                  {t(
                    'సరిపోలిన మాటలకు మాత్రమే మీ రికార్డింగులు వాడతాం.',
                    'Only recordings matching the selected lines will play.',
                  )}
                </small>
              )}
              <button className="primary" onClick={() => open('')}>
                {t('సరే', 'Done')}
              </button>
            </>
          )}
          {panel === 'privacy' && (
            <>
              <p lang="te">
                నీ ఫోటో, రికార్డింగులు ఈ ట్యాబ్‌లోనే ఉంటాయి. మేము వాటిని ఏ సర్వర్‌కీ పంపము. ఫోటోను, రికార్డింగులను విడిగా తొలగించవచ్చు. ట్యాబ్
                మూసినా, రీలోడ్ చేసినా అవి పోతాయి.
              </p>
              <p>
                Your photo and recordings stay in this tab. We never upload them. Remove them individually or
                reload to clear both. Only share with permission. Downloads stay on your device.
              </p>
              <p>
                {import.meta.env.VERCEL_ANALYTICS &&
                  t(
                    'సైట్ సందర్శనలను లెక్కించడానికి Vercel Web Analytics వాడతాం. ',
                    'We use Vercel Web Analytics to count page views. ',
                  )}
                {t(
                  'ఫోన్‌లోని వాయిస్ సేవకు అమ్మ మాటల వచనం మాత్రమే అందుతుంది.',
                  'Device speech services receive only the scripted Telugu text.',
                )}
              </p>
            </>
          )}
          {panel === 'help' && (
            <>
              <ol>
                <li>{t('ఫోటో ఎంచుకో లేదా కెమెరాతో తీయి.', 'Choose a photo or take one with your camera.')}</li>
                <li>{t('ఫోటో సరిచేసి “దిష్టి తీయించుకుందాం” నొక్కు.', 'Adjust the crop and press “Start my dishti”.')}</li>
                <li>
                  {t('అమ్మ దీవెనలు అందుకో. కావాలంటే జ్ఞాపిక దాచుకో.', 'Enjoy Amma’s blessing and save a keepsake.')}
                </li>
              </ol>
              <p>
                {t(
                  'అమ్మ తెలుగు గొంతు సిద్ధంగా ఉంది. నీకు కావాలంటే అమ్మ అనుమతితో ఆమె గొంతు జోడించవచ్చు.',
                  'A Telugu voice is included. With your mother’s consent, you can use her recordings too.',
                )}
              </p>
              <small>
                {t('ఇది సరదా కోసం చేసిన సాంప్రదాయ దృశ్యం మాత్రమే.', 'This symbolic tradition is for entertainment only.')}
              </small>
            </>
          )}
        </Modal>
      )}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(
  <>
    <App />
    {import.meta.env.VERCEL_ANALYTICS && <Analytics mode="production" />}
  </>,
)
