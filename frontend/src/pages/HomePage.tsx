import CategoryRow from '../components/CategoryRow'
import GenreSection from '../components/GenreSection'
import HeroBanners from '../components/HeroBanners'
import ProductSection from '../components/ProductSection'

export default function HomePage() {
  return (
    <main className="container main_page">
      <HeroBanners />

      <CategoryRow />

      {/* Each direct child <section> gets a full-width band; colours alternate. */}
      <div className="home-blocks">
        {/* PLACEHOLDER: the store page ignores ?order= until sorting is built.
            Values match the store's sort dropdown. */}
        <ProductSection title="Top products" section="featured" />
        <ProductSection title="Deals" section="deals" showAllHref="/store?order=price_asc" />
        <ProductSection title="Bestsellers" section="bestsellers" showAllHref="/store?order=most_popular" />
        <ProductSection title="Latest releases" section="latest" showAllHref="/store?order=date_desc" />
        <GenreSection />
      </div>
    </main>
  )
}
