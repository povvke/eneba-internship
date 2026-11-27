/** Card form checks for the demo checkout: anything that looks like a real card passes. */

export type CardForm = { number: string; holder: string; expiry: string; cvc: string }
export type CardErrors = Partial<Record<keyof CardForm, string>>

export const digits = (s: string) => s.replace(/\D/g, '')

/** Luhn checksum, used by every card network. */
export function luhn(num: string) {
  let sum = 0
  for (let i = 0; i < num.length; i++) {
    let d = Number(num[num.length - 1 - i])
    if (i % 2 === 1) {
      d *= 2
      if (d > 9) d -= 9
    }
    sum += d
  }
  return sum % 10 === 0
}

/** "4242424242424242" -> "4242 4242 4242 4242" */
export const formatCardNumber = (s: string) =>
  digits(s)
    .slice(0, 19)
    .replace(/(\d{4})(?=\d)/g, '$1 ')

/** "1228" -> "12 / 28" */
export function formatExpiry(s: string) {
  const d = digits(s).slice(0, 4)
  return d.length > 2 ? `${d.slice(0, 2)} / ${d.slice(2)}` : d
}

/** Messages match the reference checkout's. */
export function validateCard(f: CardForm, now = new Date()): CardErrors {
  const e: CardErrors = {}
  const num = digits(f.number)
  if (num.length < 12 || num.length > 19 || !luhn(num)) e.number = 'Card number is invalid'

  // Letters (any alphabet), spaces, apostrophes, dots and hyphens; at least two letters.
  const holder = f.holder.trim()
  if (!/^[\p{L}][\p{L} .'-]*[\p{L}.]$/u.test(holder)) e.holder = 'Card holder name is invalid'

  const exp = digits(f.expiry)
  const month = Number(exp.slice(0, 2))
  const year = 2000 + Number(exp.slice(2, 4))
  const thisMonth = now.getFullYear() * 12 + now.getMonth() // 0-based month
  const cardMonth = year * 12 + (month - 1)
  if (exp.length !== 4 || month < 1 || month > 12) e.expiry = 'Card expiration date is invalid'
  else if (cardMonth < thisMonth) e.expiry = 'Card expiration date is invalid'
  else if (cardMonth > thisMonth + 20 * 12) e.expiry = 'Card expiration year is invalid'

  if (!/^\d{3,4}$/.test(f.cvc)) e.cvc = 'CVV number is invalid'
  return e
}
