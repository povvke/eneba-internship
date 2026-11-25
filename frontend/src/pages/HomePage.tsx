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
        <ProductSection
          title="Top games"
          section="featured"
          info="Recommendations based on most purchased products by our users"
        />
        <ProductSection
          title="Deals"
          section="deals"
          info="Products currently on sale, with the biggest discounts first"
          showAllHref="/store?order=price_asc"
        />
        <ProductSection
          title="Bestsellers"
          section="bestsellers"
          info="Recommendations based on most purchased products by our users"
          showAllHref="/store?order=most_popular"
        />
        <ProductSection
          title="Latest releases"
          section="latest"
          info="The newest game releases in our store, most recent first"
          showAllHref="/store?order=date_desc"
        />
        <GenreSection />
      </div>
    </main>
  )
}
