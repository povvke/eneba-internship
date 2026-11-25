import { Link } from 'react-router-dom'

/** Site logo + name. Random placeholder brand, not affiliated with any real company. */
export default function Brand() {
  return (
    <Link to="/" className="brand">
      <span className="brand__mark" aria-hidden />
      <span className="brand__name">Vexora</span>
    </Link>
  )
}
