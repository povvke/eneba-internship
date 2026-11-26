import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, CloseIcon } from './icons'

/** Horizontal strip of screenshots; clicking one opens a lightbox. */
export default function Gallery({ images, name }: { images: string[]; name: string }) {
  const [open, setOpen] = useState<number | null>(null)
  const thumbs = useRef<(HTMLButtonElement | null)[]>([])

  const close = useCallback(() => {
    if (open != null) thumbs.current[open]?.focus() // back to the thumbnail that opened it
    setOpen(null)
  }, [open])
  const step = useCallback((d: number) => setOpen((i) => (i == null ? i : (i + d + images.length) % images.length)), [images.length])

  useEffect(() => {
    if (open == null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      if (e.key === 'ArrowLeft') step(-1)
      if (e.key === 'ArrowRight') step(1)
    }
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      document.removeEventListener('keydown', onKey)
    }
  }, [open, close, step])

  if (images.length === 0) return null

  return (
    <>
      <div className="pdp-gallery">
        {images.map((src, i) => (
          <div key={src} className="pdp-gallery__item">
            <button
              ref={(el) => {
                thumbs.current[i] = el
              }}
              type="button"
              aria-label={`Open screenshot ${i + 1} of ${images.length}`}
              onClick={() => setOpen(i)}
            >
              <img src={src} alt={`${name} screenshot ${i + 1}`} loading="lazy" />
            </button>
          </div>
        ))}
      </div>

      {open != null && (
        <div className="pdp-lightbox" role="dialog" aria-modal="true" aria-label={`${name} screenshots`} onClick={close}>
          <img src={images[open]} alt={`${name} screenshot ${open + 1}`} onClick={(e) => e.stopPropagation()} />
          <button type="button" className="pdp-lightbox__close" aria-label="Close" onClick={close} autoFocus>
            <CloseIcon />
          </button>
          {images.length > 1 && (
            <>
              <button
                type="button"
                className="pdp-lightbox__nav pdp-lightbox__nav--prev"
                aria-label="Previous screenshot"
                onClick={(e) => {
                  e.stopPropagation()
                  step(-1)
                }}
              >
                <ChevronLeft />
              </button>
              <button
                type="button"
                className="pdp-lightbox__nav pdp-lightbox__nav--next"
                aria-label="Next screenshot"
                onClick={(e) => {
                  e.stopPropagation()
                  step(1)
                }}
              >
                <ChevronRight />
              </button>
            </>
          )}
          <div className="pdp-lightbox__count">
            {open + 1} / {images.length}
          </div>
        </div>
      )}
    </>
  )
}
