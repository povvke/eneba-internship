import { Link } from 'react-router-dom'
import CategoryIcon, { type CategoryIconName } from '../components/CategoryIcon'
import HeroBanners from '../components/HeroBanners'
import ProductRail from '../components/ProductRail'
import { products } from '../data/products'

const categories: [CategoryIconName, string][] = [
  ['games', 'Games'], ['ecard', 'Gaming eCards'], ['gift', 'eGift Cards'], ['money', 'E-money'],
  ['pc', 'PC'], ['console', 'Console'], ['mobile', 'Mobile games'], ['music', 'Music'],
  ['streaming', 'Streaming'], ['dlc', 'DLCs'], ['preorder', 'Pre-orders'], ['cheap', 'Cheap games'],
]

export default function HomePage() {
  return (
    <main className="container main_page">
      <HeroBanners />

      <nav className="cat-row">
        {categories.map(([icon, label]) => (
          <Link key={label} to="/store" className="cat-row__item">
            <CategoryIcon name={icon} />
            {label}
          </Link>
        ))}
      </nav>

      <ProductRail title="Top games" items={products.slice(0, 8)} showAllHref="/store" />
      <ProductRail title="Best selling gift cards" items={products.slice(4, 12)} showAllHref="/store" />
      <ProductRail title="Upcoming games" items={[...products].reverse().slice(0, 8)} showAllHref="/store" />
    </main>
  )
}
