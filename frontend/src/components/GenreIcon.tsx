import type { ReactNode } from 'react'

// Simple line icons for genres, keyed by genre.icon in the database.
// Hand-drawn shapes; not taken from any brand icon set.
const paths: Record<string, ReactNode> = {
  action: <><path d="M12 36L32 16M28 12l8 8M10 38l4-4M14 30l4 4" /><path d="M36 36L16 16M20 12l-8 8M38 38l-4-4M34 30l-4 4" /></>,
  indie: <><path d="M24 6l4 10 10 1-8 7 3 10-9-6-9 6 3-10-8-7 10-1z" /><path d="M24 34v8" /></>,
  adventure: <><circle cx="24" cy="24" r="17" /><path d="M30 18l-4 8-8 4 4-8z" /></>,
  rpg: <><path d="M24 6l14 8v12c0 8-6 13-14 16-8-3-14-8-14-16V14z" /><path d="M24 16v14M18 22h12" /></>,
  strategy: <><path d="M16 40h16M18 40l2-12h8l2 12M20 28l-2-8h12l-2 8M18 20V12h3v3h2v-3h2v3h2v-3h3v8" /></>,
  shooter: <><circle cx="24" cy="24" r="14" /><circle cx="24" cy="24" r="4" /><path d="M24 4v8M24 36v8M4 24h8M36 24h8" /></>,
  casual: <><circle cx="24" cy="24" r="17" /><path d="M17 28c2 3 4 4 7 4s5-1 7-4" /><circle cx="18" cy="19" r="1.5" /><circle cx="30" cy="19" r="1.5" /></>,
  simulation: <><path d="M6 32l6-10h24l6 10v6H6z" /><path d="M14 22l4-8h12l4 8" /><circle cx="14" cy="38" r="3" /><circle cx="34" cy="38" r="3" /></>,
  puzzle: <><path d="M10 14h8a4 4 0 1 1 8 0h8v8a4 4 0 1 1 0 8v8h-8a4 4 0 1 0-8 0h-8z" /></>,
  arcade: <><rect x="12" y="6" width="24" height="36" rx="3" /><rect x="16" y="11" width="16" height="11" /><circle cx="20" cy="31" r="2.5" /><path d="M28 28v6M25 31h6" /></>,
  platformer: <><path d="M6 40h12v-8h12v-8h12" /><circle cx="22" cy="13" r="4" /><path d="M22 17v6l-4 4M22 23l4 3" /></>,
  racing: <><path d="M10 6v36" /><path d="M10 8h28v16H10" /><path d="M10 8h7v8h-7zM24 8h7v8h-7zM17 16h7v8h-7zM31 16h7v8h-7z" /></>,
  mmo: <><circle cx="16" cy="17" r="5" /><circle cx="32" cy="17" r="5" /><path d="M6 38c0-6 4-10 10-10s10 4 10 10M22 38c0-6 4-10 10-10s10 4 10 10" /></>,
  sports: <><circle cx="24" cy="24" r="17" /><path d="M24 7v34M7 24h34M12 12c6 6 6 18 0 24M36 12c-6 6-6 18 0 24" /></>,
  fighting: <><path d="M14 22v-6a3 3 0 0 1 6 0v4M20 18v-4a3 3 0 0 1 6 0v6M26 18a3 3 0 0 1 6 0v4M32 22a3 3 0 0 1 6 0v6c0 8-5 14-13 14h-2c-6 0-11-5-11-11v-9a3 3 0 0 1 6 0" /></>,
  family: <><circle cx="16" cy="14" r="5" /><circle cx="32" cy="14" r="5" /><circle cx="24" cy="26" r="3.5" /><path d="M8 40c0-7 3-12 8-12M40 40c0-7-3-12-8-12M18 42c0-5 2-8 6-8s6 3 6 8" /></>,
  board: <><rect x="7" y="7" width="34" height="34" rx="2" /><path d="M7 18h34M7 30h34M18 7v34M30 7v34" /></>,
  educational: <><path d="M4 18l20-10 20 10-20 10z" /><path d="M12 22v10c4 4 20 4 24 0V22M42 19v12" /></>,
  card: <><rect x="10" y="8" width="20" height="30" rx="2" transform="rotate(-10 20 23)" /><rect x="18" y="10" width="20" height="30" rx="2" /><path d="M28 20l3 5-3 5-3-5z" /></>,
}

// Used when the database has an icon key this file doesn't know.
const fallback = <><circle cx="24" cy="24" r="17" /><path d="M24 16v10M24 31v1" /></>

export default function GenreIcon({ name }: { name: string | null }) {
  return (
    <svg className="genre-tile__icon" width="60" height="60" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {(name && paths[name]) || fallback}
    </svg>
  )
}
