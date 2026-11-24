import type { ReactNode } from 'react'

// Generic line icons for the category row — white, semi-transparent (via currentColor).
// Hand-drawn simple shapes; not taken from any brand icon set.

const paths: Record<string, ReactNode> = {
  games: <><rect x="6" y="16" width="36" height="20" rx="10" /><path d="M14 26h8M18 22v8" /><circle cx="31" cy="24" r="1.5" /><circle cx="35" cy="28" r="1.5" /></>,
  ecard: <><rect x="6" y="12" width="36" height="24" rx="3" /><path d="M6 19h36M12 29h8" /></>,
  gift: <><rect x="8" y="18" width="32" height="22" rx="2" /><path d="M6 18h36v-5H6zM24 13v27M24 13c-3-6-10-6-10-2s7 2 10 2c3 0 10 2 10-2s-7-4-10 2" /></>,
  money: <><rect x="5" y="14" width="38" height="22" rx="3" /><circle cx="24" cy="25" r="5" /><path d="M11 20v10M37 20v10" /></>,
  pc: <><rect x="6" y="9" width="36" height="24" rx="2" /><path d="M18 40h12M24 33v7" /></>,
  console: <><path d="M10 34l4-16c1-3 3-4 6-4h8c3 0 5 1 6 4l4 16c1 4-3 6-6 3l-4-4H20l-4 4c-3 3-7 1-6-3z" /></>,
  mobile: <><rect x="14" y="5" width="20" height="38" rx="3" /><path d="M21 37h6" /></>,
  music: <><path d="M18 34V10l20-4v24" /><circle cx="13" cy="34" r="5" /><circle cx="33" cy="30" r="5" /></>,
  streaming: <><rect x="5" y="10" width="38" height="25" rx="2" /><path d="M20 17l9 5.5-9 5.5zM16 41h16" /></>,
  dlc: <><path d="M24 6l16 9v18l-16 9-16-9V15z" /><path d="M8 15l16 9 16-9M24 24v18" /></>,
  preorder: <><circle cx="24" cy="24" r="17" /><path d="M24 14v10l7 5" /></>,
  cheap: <><path d="M8 24L24 8h16v16L24 40z" /><circle cx="33" cy="15" r="2.5" /></>,
  software: <><rect x="6" y="9" width="36" height="30" rx="2" /><path d="M6 16h36M17 24l-5 4 5 4M31 24l5 4-5 4M26 22l-4 12" /></>,
  subscription: <><path d="M38 20a15 15 0 0 0-27-5M10 28a15 15 0 0 0 27 5" /><path d="M11 8v7h7M37 40v-7h-7" /></>,
}

// Used when the database has an icon key this file doesn't know.
const fallback = <><rect x="9" y="9" width="12" height="12" rx="2" /><rect x="27" y="9" width="12" height="12" rx="2" /><rect x="9" y="27" width="12" height="12" rx="2" /><rect x="27" y="27" width="12" height="12" rx="2" /></>

export type CategoryIconName = keyof typeof paths

export default function CategoryIcon({ name }: { name: string | null }) {
  return (
    <svg className="cat-row__icon" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {(name && paths[name]) || fallback}
    </svg>
  )
}
