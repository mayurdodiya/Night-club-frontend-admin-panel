import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/lib/utils'

/**
 * Small styled tooltip. Shows on hover and on keyboard focus, above the element.
 * It is drawn in a portal with fixed positioning, so table / dialog scroll areas never clip it.
 * Pass an empty `content` to turn it off.
 */
export function Tooltip({ content, children, className, side = 'top' }) {
  const ref = useRef(null)
  const [pos, setPos] = useState(null)

  const show = useCallback(() => {
    if (!content || !ref.current) return
    const r = ref.current.getBoundingClientRect()
    setPos({ x: r.left + r.width / 2, top: r.top, bottom: r.bottom })
  }, [content])
  const hide = useCallback(() => setPos(null), [])

  // Close if the page scrolls or the content goes away while open.
  useEffect(() => {
    if (!pos) return undefined
    window.addEventListener('scroll', hide, true)
    return () => window.removeEventListener('scroll', hide, true)
  }, [pos, hide])
  useEffect(() => { if (!content) setPos(null) }, [content])

  const below = side === 'bottom' || (pos && pos.top < 90)
  return (
    <span ref={ref} className={cn('inline-flex', className)} onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide}>
      {children}
      {pos && content
        ? createPortal(
            <div
              role="tooltip"
              style={{
                position: 'fixed',
                left: Math.min(Math.max(pos.x, 150), window.innerWidth - 150),
                top: below ? pos.bottom + 8 : pos.top - 8,
                transform: below ? 'translateX(-50%)' : 'translate(-50%, -100%)',
              }}
              className="pointer-events-none z-[200] w-max max-w-[280px] rounded-lg border border-amber-500/30 bg-zinc-900 px-3 py-2 text-xs leading-snug text-zinc-100 shadow-xl"
            >
              {content}
            </div>,
            document.body,
          )
        : null}
    </span>
  )
}
