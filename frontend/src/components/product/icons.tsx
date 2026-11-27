// Line icons for the product page. Generic shapes, no brand logos.
import type { ReactNode } from 'react'

const Line = ({ size = 24, children, className }: { size?: number; children: ReactNode; className?: string }) => (
  <svg
    className={className}
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
  >
    {children}
  </svg>
)

/** Region: globe with a tick */
export const RegionIcon = () => (
  <Line size={40}>
    <circle cx="12" cy="12" r="9.5" color='#3ddcb3' />
    <path d="M7.5 12.5l3 3 6-6.5" color='#3ddcb3' />
  </Line>
)

/** Platform / launcher: a game controller */
export const PlatformIcon = () => (
  <Line size={40}>
    <rect x="2.5" y="7" width="19" height="11" rx="5.5" />
    <path d="M7 12.5h4M9 10.5v4" />
    <circle cx="15.5" cy="11.5" r=".8" />
    <circle cx="17.5" cy="13.5" r=".8" />
  </Line>
)

export const KeyIcon = () => (
  <Line size={40}>
    <circle cx="8" cy="15" r="4.5" />
    <path d="M11.2 11.8 20 3M17 6l2.5 2.5M14.5 8.5 16.5 10.5" />
  </Line>
)

export const RefundIcon = () => (
  <Line size={40}>
    <path d="M3 9h13a4.5 4.5 0 0 1 0 9H8" />
    <path d="M7 5 3 9l4 4" />
  </Line>
)

export const HomeIcon = () => (
  <Line size={16}>
    <path d="M3 11 12 4l9 7M5.5 9.5V20h13V9.5" />
  </Line>
)

export const CartCheckIcon = () => (
  <Line size={20}>
    <path d="M2 3h2.5l2.2 11.2a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.2L19.5 7H5.5" />
    <circle cx="9" cy="20" r="1" />
    <circle cx="16.5" cy="20" r="1" />
    <path d="m10 10.5 2 2 3.5-3.5" />
  </Line>
)

export const CartPlusIcon = () => (
  <Line size={20}>
    <path d="M2 3h2.5l2.2 11.2a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.2L19.5 7H5.5" />
    <circle cx="9" cy="20" r="1" />
    <circle cx="16.5" cy="20" r="1" />
    <path d="M12.5 8.5v4M10.5 10.5h4" />
  </Line>
)

export const VerifiedIcon = () => (
  <svg className="pdp-verified" width="14" height="14" viewBox="0 0 24 24" aria-label="Verified seller" role="img">
    <circle cx="12" cy="12" r="11" fill="currentColor" />
    <path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

export const ThumbUpIcon = () => (
  <svg width="22" height="22" viewBox="0 0 32 32" fill="currentColor" aria-hidden>
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M19.66 1.33a3.68 3.68 0 00-3.68 3.69v1.9a8.22 8.22 0 01-7.28 8.16v-1.83a.94.94 0 00-.94-.93h-5.5a.94.94 0 00-.93.93v16.48c0 .52.42.94.94.94h5.5c.5 0 .93-.42.93-.94v-.8c.24.03.47.09.7.15l4.44 1.27c.74.21 1.5.32 2.27.32h5.96a8.26 8.26 0 008.22-7.48l.37-6.22a6.43 6.43 0 00-4.89-6.58l-1.76-.38a.9.9 0 01-.67-.87V5.02a3.68 3.68 0 00-3.68-3.69zm-1.28 2.4a1.81 1.81 0 013.1 1.29v4.12a2.77 2.77 0 002.1 2.69h.02l1.76.39a4.56 4.56 0 013.43 4.64l-.37 6.2a6.39 6.39 0 01-6.35 5.73h-5.96c-.6 0-1.18-.08-1.75-.24l-4.44-1.27c-.4-.11-.8-.2-1.22-.25V16.96A10.09 10.09 0 0017.85 6.9v-1.9c0-.47.2-.93.53-1.27zM3.21 28.8V14.2h3.62v14.6H3.2z"
    />
  </svg>
)

export const ThumbDownIcon = () => (
  <svg width="22" height="22" viewBox="0 0 32 32" fill="currentColor" aria-hidden>
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M12.34 30.67a3.68 3.68 0 003.68-3.69v-1.9a8.22 8.22 0 017.28-8.16v1.83c0 .51.42.93.94.93h5.5c.5 0 .93-.42.93-.93V2.27a.94.94 0 00-.94-.94h-5.5a.94.94 0 00-.93.94v.8c-.24-.03-.47-.09-.7-.15l-4.44-1.27a8.26 8.26 0 00-2.27-.32H9.93A8.26 8.26 0 001.7 8.81l-.37 6.22a6.43 6.43 0 004.89 6.58l1.76.38a.9.9 0 01.67.87v4.12a3.68 3.68 0 003.68 3.69zm1.28-2.4a1.81 1.81 0 01-3.1-1.29v-4.12a2.77 2.77 0 00-2.1-2.69H8.4l-1.76-.39a4.56 4.56 0 01-3.43-4.64l.37-6.2A6.39 6.39 0 019.93 3.2h5.96c.6 0 1.18.08 1.75.24l4.44 1.27c.4.11.8.2 1.22.25v10.07a10.09 10.09 0 00-9.15 10.05v1.9c0 .47-.2.93-.53 1.27zM28.79 3.2v14.6h-3.62V3.21h3.62z"
    />
  </svg>
)

export const CashbackSmallIcon = () => (
  <Line size={14}>
    <path d="M6.6 21.5A9.5 9.5 0 1 0 3.3 18.2l1.6 1.6M2.2 19.8h2.7v-2.7M12 8v8M8 12h8" />
  </Line>
)

export const LockIcon = () => (
  <Line size={22}>
    <rect x="4" y="10.5" width="16" height="10.5" rx="2" />
    <path d="M8 10.5V7a4 4 0 0 1 8 0v3.5M12 15v2" />
  </Line>
)

export const ShieldIcon = () => (
  <Line size={22}>
    <path d="M12 2.5 4 5.5v6c0 5 3.4 8.6 8 10 4.6-1.4 8-5 8-10v-6z" />
    <path d="M8.5 12l2.5 2.5 4.5-5" />
  </Line>
)

export const TagIcon = () => (
  <svg color='#84e916' width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><g><path d="M6.75 17.25L17.25 6.75" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"></path><path d="M8 9.75C8.9665 9.75 9.75 8.9665 9.75 8C9.75 7.0335 8.9665 6.25 8 6.25C7.0335 6.25 6.25 7.0335 6.25 8C6.25 8.9665 7.0335 9.75 8 9.75Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"></path><path d="M16 17.75C16.9665 17.75 17.75 16.9665 17.75 16C17.75 15.0335 16.9665 14.25 16 14.25C15.0335 14.25 14.25 15.0335 14.25 16C14.25 16.9665 15.0335 17.75 16 17.75Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"></path><path d="M0.75 3.75V2.25C0.75 1.85218 0.908035 1.47064 1.18934 1.18934C1.47064 0.908035 1.85218 0.75 2.25 0.75H3.75" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"></path><path d="M3.75 23.25H2.25C1.85218 23.25 1.47064 23.092 1.18934 22.8107C0.908035 22.5294 0.75 22.1478 0.75 21.75V20.25" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"></path><path d="M0.75 7.5V10.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"></path><path d="M0.75 13.5V16.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"></path><path d="M23.25 7.5V10.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"></path><path d="M7.5 0.75H10.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"></path><path d="M23.25 20.25V21.75C23.25 22.1478 23.092 22.5294 22.8107 22.8107C22.5294 23.092 22.1478 23.25 21.75 23.25H20.25" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"></path><path d="M23.25 16.5V13.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"></path><path d="M16.5 23.25H13.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"></path><path d="M13.5 0.75H16.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"></path><path d="M20.25 0.75H21.75C22.1478 0.75 22.5294 0.908035 22.8107 1.18934C23.092 1.47064 23.25 1.85218 23.25 2.25V3.75" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"></path><path d="M10.5 23.25H7.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"></path></g></svg>
)

export const CloseIcon = () => (
  <Line size={22}>
    <path d="M5 5l14 14M19 5 5 19" />
  </Line>
)

export const ChevronLeft = () => (
  <svg width="12" height="20" viewBox="0 0 9 15" aria-hidden>
    <path
      fill="currentColor"
      d="M8.35 14.36c.2-.2.2-.51 0-.7L1.76 7.5l6.59-6.17c.2-.19.2-.5 0-.7a.55.55 0 0 0-.75 0L.65 7.14c-.1.1-.15.22-.15.35 0 .13.05.26.15.35l6.95 6.5c.2.21.54.21.75.02z"
    />
  </svg>
)

export const ChevronRight = () => (
  <svg width="12" height="20" viewBox="0 0 9 15" aria-hidden>
    <path
      fill="currentColor"
      d="M.65.64c-.2.2-.2.51 0 .7L7.24 7.5.65 13.66c-.2.19-.2.5 0 .7.21.19.55.19.75 0l6.95-6.5c.1-.1.15-.22.15-.35a.49.49 0 0 0-.15-.35L1.4.66A.54.54 0 0 0 .65.64z"
    />
  </svg>
)
