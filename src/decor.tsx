import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import type { Translate } from './dialogue'
export function Modal({
  t,
  title,
  close,
  children,
}: {
  t: Translate
  title: string
  close: () => void
  children: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = dialog.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={dialog}
      onCancel={close}
      aria-label={title}
      onClick={(e) => {
        if (e.target === dialog.current) close()
      }}
    >
      <section>
        <div className="between row">
          <h2>{title}</h2>
          <button className="icon" aria-label={t('మూసివేయి', 'Close')} onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </section>
    </dialog>
  )
}
function Mandala() {
  return (
    <svg viewBox="-200 -200 400 400" className="mandala" fill="none" stroke="currentColor">
      {[44, 56, 65, 90, 98, 130, 138, 160].map((r) => (
        <circle key={r} r={r} />
      ))}
      {Array.from({ length: 24 }, (_, i) => (
        <g key={i} transform={'rotate(' + i * 15 + ')'}>
          <path d="M0 13Q25 25 0 55Q-25 25 0 13M0 60Q21 72 0 90Q-21 72 0 60M0 98C36 123 0 120 0 155C0 120-36 123 0 98M0 152Q39 167 0 198Q-39 167 0 152M0 164Q21 178 0 191Q-21 178 0 164" />
          <circle cy={-94} r="2.5" fill="currentColor" />
          <circle cy={-112} r="4" />
          <circle cy={-178} r="3" fill="currentColor" />
        </g>
      ))}
    </svg>
  )
}
export function Decor() {
  return (
    <div className="decor" aria-hidden="true">
      <svg className="toran" width="100%" height="100%">
        <defs>
          <pattern id="leaves" width="410" height="108" patternUnits="userSpaceOnUse">
            <clipPath id="leaf-edge">
              <path d="M0 0H410V85H94V70H67V85H0Z" />
            </clipPath>
            <image
              clipPath="url(#leaf-edge)"
              href="/art/puja.webp"
              x="-24"
              y="-19"
              width="558"
              height="372"
            />
          </pattern>
        </defs>
        <rect width="100%" height="83" fill="url(#leaves)" />
      </svg>
      <Mandala />
      <Mandala />
      {[
        [6, 37],
        [6, 77],
        [46, 18],
        [51, 65],
        [89, 22],
        [94, 56],
        [90, 86],
        [51, 86],
        [30, 86],
        [15, 19],
        [4, 62],
        [97, 33],
      ].map(([x, y], i) => (
        <i
          key={i}
          style={{ left: x + '%', top: y + '%', rotate: i * 73 + 'deg', animationDelay: -i + 's' }}
        />
      ))}
    </div>
  )
}
export function Flourish() {
  return (
    <div className="flourish" aria-hidden="true">
      <span />
      <img width="32" src="/lotus.svg" alt="" />
      <span />
    </div>
  )
}
