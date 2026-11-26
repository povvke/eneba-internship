import type { ReactNode } from 'react'

// Generic payment methods — no real brand logos.
const icon = (children: ReactNode) => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
  >
    {children}
  </svg>
)
/** Generic payment methods (name + line icon), shown in the footer ribbon and the product buy box. */
export const paymentMethods: [string, ReactNode][] = [
  [
    'Card',
    icon(
      <>
        <rect x="2" y="5" width="20" height="14" rx="2" />
        <path d="M2 10h20M6 15h4" />
      </>,
    ),
  ],
  [
    'Wallet',
    icon(
      <>
        <path d="M3 7a2 2 0 0 1 2-2h13v4" />
        <rect x="3" y="7" width="18" height="12" rx="2" />
        <circle cx="16.5" cy="13" r="1.2" />
      </>,
    ),
  ],
  [
    'Bank transfer',
    icon(
      <>
        <path d="M3 10 12 4l9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18" />
      </>,
    ),
  ],
  [
    'Mobile pay',
    icon(
      <>
        <rect x="7" y="2" width="10" height="20" rx="2" />
        <path d="M11 18h2" />
      </>,
    ),
  ],
  [
    'Crypto',
    icon(
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M10 7.5v9M10 8h3.5a2 2 0 0 1 0 4H10h4a2 2 0 0 1 0 4h-4" />
      </>,
    ),
  ],
  [
    'Gift card',
    icon(
      <>
        <rect x="3" y="8" width="18" height="12" rx="2" />
        <path d="M12 8v12M3 12h18M12 8c-1.5-3-5-3-5-1s3.5 1 5 1c1.5 0 5 1 5-1s-3.5-2-5 1" />
      </>,
    ),
  ],
  [
    'Voucher',
    icon(
      <>
        <path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v8a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2z" />
        <path d="M9 9l6 6M9.5 15h.01M14.5 9h.01" />
      </>,
    ),
  ],
]
