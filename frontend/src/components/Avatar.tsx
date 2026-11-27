import type { User } from '../api/auth'

/** The user's picture, or their initial on a coloured disc when they have none. */
export default function Avatar({ user, size }: { user: User; size: number }) {
  if (user.avatar) return <img className="avatar" src={user.avatar} alt="" width={size} height={size} />
  const hue = (user.id * 67) % 360
  return (
    <span className="avatar avatar--initial" style={{ width: size, height: size, background: `hsl(${hue} 55% 45%)` }} aria-hidden>
      {user.name.trim().charAt(0).toUpperCase() || '?'}
    </span>
  )
}
