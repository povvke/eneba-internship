import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

type Props = {
  /** What the tooltip says. */
  content: ReactNode
  /** The element that shows the tooltip on hover / keyboard focus. */
  children: ReactNode
  /** Accessible name for the trigger when its children are only an icon. */
  label?: string
  className?: string
  maxWidth?: number
}

const ARROW = 10 // triangle height, px
const GAP = 4 // space between triangle tip and trigger, px
const MARGIN = 8 // keep the bubble this far from the viewport edges, px

type Position = { left: number; top: number; arrowLeft: number; placement: 'top' | 'bottom' }

/**
 * Hover / focus tooltip. The bubble is rendered into <body> with fixed
 * positioning, so overflow:hidden ancestors (cards, scrolling rails) can't
 * clip it. It sits centred above the trigger with a triangle pointing at it,
 * flips below when there's no room above, and stays inside the viewport.
 */
export default function Tooltip({ content, children, label, className, maxWidth = 320 }: Props) {
  const tipId = useId()
  const triggerRef = useRef<HTMLSpanElement>(null)
  const bubbleRef = useRef<HTMLSpanElement>(null)
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState<Position | null>(null)

  const place = useCallback(() => {
    const trigger = triggerRef.current
    const bubble = bubbleRef.current
    if (!trigger || !bubble) return
    const r = trigger.getBoundingClientRect()
    const w = bubble.offsetWidth
    const h = bubble.offsetHeight
    const centre = r.left + r.width / 2
    const left = Math.min(Math.max(centre - w / 2, MARGIN), window.innerWidth - w - MARGIN)
    const fitsAbove = r.top - GAP - ARROW - h >= MARGIN
    setPos({
      left,
      top: fitsAbove ? r.top - GAP - ARROW - h : r.bottom + GAP + ARROW,
      arrowLeft: centre - left,
      placement: fitsAbove ? 'top' : 'bottom',
    })
  }, [])

  const close = useCallback(() => {
    setOpen(false)
    setPos(null) // re-measure next time it opens
  }, [])

  // Measure once the bubble is in the DOM (it renders hidden until placed).
  useLayoutEffect(() => {
    if (open) place()
  }, [open, place])

  // Follow the trigger while open (page scroll, rail scroll, resize); close on Escape.
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('scroll', place, true)
    window.addEventListener('resize', place)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('scroll', place, true)
      window.removeEventListener('resize', place)
      window.removeEventListener('keydown', onKey)
    }
  }, [open, place, close])

  return (
    <>
      <span
        ref={triggerRef}
        className={`tooltip-trigger${className ? ` ${className}` : ''}`}
        tabIndex={0}
        aria-label={label}
        aria-describedby={open ? tipId : undefined}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={close}
        onFocus={() => setOpen(true)}
        onBlur={close}
        onClick={(e) => {
          // Triggers can sit inside links (product cards); don't navigate.
          e.preventDefault()
          e.stopPropagation()
        }}
      >
        {children}
      </span>
      {open &&
        createPortal(
          <span
            ref={bubbleRef}
            id={tipId}
            role="tooltip"
            className={`tooltip tooltip--${pos?.placement ?? 'top'}`}
            style={{
              maxWidth,
              left: pos?.left ?? 0,
              top: pos?.top ?? 0,
              visibility: pos ? 'visible' : 'hidden',
            }}
          >
            {content}
            <span className="tooltip__arrow" style={{ left: pos?.arrowLeft ?? 0 }} />
          </span>,
          document.body,
        )}
    </>
  )
}
