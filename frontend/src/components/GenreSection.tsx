import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import GenreIcon from './GenreIcon'
import SectionTitle from './SectionTitle'

type Genre = {
  id: number
  name: string
  icon: string | null
  productCount: number
}

const INITIAL = 7

/** Last homepage block: genre tiles from GET /api/genres, with product counts. */
export default function GenreSection() {
  const [genres, setGenres] = useState<Genre[] | null>(null)
  const [showAll, setShowAll] = useState(false)

  useEffect(() => {
    const ctrl = new AbortController()
    fetch('/api/genres', { signal: ctrl.signal })
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`)
        return r.json() as Promise<Genre[]>
      })
      .then(setGenres)
      .catch((err: unknown) => {
        if (!ctrl.signal.aborted) {
          console.error('Failed to load genres', err)
          setGenres([])
        }
      })
    return () => ctrl.abort()
  }, [])

  if (genres !== null && genres.length === 0) return null

  const visible = genres === null ? [] : showAll ? genres : genres.slice(0, INITIAL)

  return (
    <section className="section" aria-busy={genres === null}>
      <SectionTitle title="Genres" info="Browse games by genre. The number shows how many products are in each genre." />

      <div className="genre-grid">
        {genres === null
          ? Array.from({ length: INITIAL }, (_, i) => <div key={i} className="genre-tile genre-tile--skeleton" />)
          : visible.map((g) => (
            // PLACEHOLDER: the store page ignores ?genre= until filtering is built.
            <Link key={g.id} to={`/store?genre=${g.id}`} className="genre-tile" aria-label={g.name}>
              <span className="genre-tile__count">{g.productCount}</span>
              <GenreIcon name={g.icon} />
              <span className="genre-tile__name">{g.name}</span>
            </Link>
          ))}
      </div>

      {genres !== null && genres.length > INITIAL && (
        <button type="button" className="show-all" onClick={() => setShowAll((v) => !v)}>
          {showAll ? 'Show less' : 'Load more'}
        </button>
      )}
    </section>
  )
}
