/** Page numbers to show: first, last, current ±2, with "…" gaps (like rc-pagination). */
function pageItems(page: number, pages: number): (number | 'gap')[] {
  const set = new Set([1, pages])
  for (let p = page - 2; p <= page + 2; p++) if (p >= 1 && p <= pages) set.add(p)
  if (page <= 3) for (let p = 1; p <= Math.min(5, pages); p++) set.add(p)
  if (page >= pages - 2) for (let p = Math.max(1, pages - 4); p <= pages; p++) set.add(p)
  const sorted = [...set].sort((a, b) => a - b)
  const out: (number | 'gap')[] = []
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push('gap')
    out.push(p)
  })
  return out
}

const Arrow = ({ dir }: { dir: 'prev' | 'next' }) => (
  <svg width="9" height="15" viewBox="0 0 9 15" aria-hidden>
    <path
      fill="currentColor"
      d={
        dir === 'prev'
          ? 'M8.35 14.36c.2-.2.2-.51 0-.7L1.76 7.5l6.59-6.17c.2-.19.2-.5 0-.7a.55.55 0 0 0-.75 0L.65 7.14c-.1.1-.15.22-.15.35 0 .13.05.26.15.35l6.95 6.5c.2.21.54.21.75.02z'
          : 'M.65.64c-.2.2-.2.51 0 .7L7.24 7.5.65 13.66c-.2.19-.2.5 0 .7.21.19.55.19.75 0l6.95-6.5c.1-.1.15-.22.15-.35a.49.49 0 0 0-.15-.35L1.4.66A.54.54 0 0 0 .65.64z'
      }
    />
  </svg>
)

export default function Pagination({ page, pages, onPage }: { page: number; pages: number; onPage: (p: number) => void }) {
  if (pages <= 1) return null
  return (
    <nav className="pagination" aria-label="Pagination">
      <button type="button" className="pagination__arrow" aria-label="Previous page" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        <Arrow dir="prev" />
      </button>
      <ul>
        {pageItems(page, pages).map((p, i) =>
          p === 'gap' ? (
            <li key={`gap${i}`} className="pagination__gap" aria-hidden>
              …
            </li>
          ) : (
            <li key={p}>
              <button
                type="button"
                className={`pagination__page${p === page ? ' pagination__page--active' : ''}`}
                aria-label={`Go to page ${p}`}
                aria-current={p === page ? 'page' : undefined}
                onClick={() => onPage(p)}
              >
                {p}
              </button>
            </li>
          ),
        )}
      </ul>
      <button type="button" className="pagination__arrow" aria-label="Next page" disabled={page >= pages} onClick={() => onPage(page + 1)}>
        <Arrow dir="next" />
      </button>
    </nav>
  )
}
