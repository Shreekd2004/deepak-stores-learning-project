import { ArrowRight, Check, Clock3, PackageOpen, Search } from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'

import { getCategories } from '../api/categories'
import { getProducts } from '../api/products'
import type { Category, Product } from '../api/types'
import { ProductCard } from '../components/ProductCard'
import { EmptyState, SectionTitle } from '../components/store-ui'
import { Button } from '../components/ui/button'

function HomePage() {
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [search, setSearch] = useState('')
  const [submittedSearch, setSubmittedSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadStore() {
      try {
        setLoading(true)
        setError('')
        const [productsRes, categoriesRes] = await Promise.all([
          getProducts({ page: 1, page_size: 100 }),
          getCategories(),
        ])
        setProducts(productsRes.items)
        setCategories(categoriesRes)
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Unable to load store items',
        )
      } finally {
        setLoading(false)
      }
    }

    void loadStore()
  }, [])

  const visibleProducts = useMemo(() => {
    const term = submittedSearch.trim().toLocaleLowerCase()
    if (!term) return products
    return products.filter((product) =>
      `${product.name} ${product.sku} ${product.description ?? ''}`
        .toLocaleLowerCase()
        .includes(term),
    )
  }, [products, submittedSearch])

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmittedSearch(search)
  }

  return (
    <div className="shop-page">
      <div className="shop-page-title">
        <div>
          <p className="shop-eyebrow">A neighbourhood store</p>
          <h1>Deepak Stores</h1>
          <p className="shop-page-description">
            Everyday stationery, useful essentials, and custom services—ready
            for collection at the shop.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link to="/services">
            Explore services <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      </div>

      <form className="shop-search-row" onSubmit={handleSearch} role="search">
        <label className="shop-field">
          <span className="shop-honeypot">Search products</span>
          <input
            className="shop-input"
            aria-label="Search products"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by product or SKU"
          />
        </label>
        <Button type="submit">
          <Search aria-hidden="true" /> Search
        </Button>
      </form>

      {categories.length > 0 ? (
        <div className="shop-category-list" aria-label="Shop categories">
          {categories.map((category) => (
            <Link
              className="shop-category-link"
              key={category.id}
              to={`/categories/${category.id}`}
            >
              {category.name}
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          ))}
        </div>
      ) : null}

      <div className="shop-feature-strip" aria-label="Store details">
        <div className="shop-feature">
          <PackageOpen size={18} aria-hidden="true" /> Shop pickup
        </div>
        <div className="shop-feature">
          <Check size={18} aria-hidden="true" /> Stock checked at confirmation
        </div>
        <div className="shop-feature">
          <Clock3 size={18} aria-hidden="true" /> Pay in person
        </div>
      </div>

      <section className="shop-section">
        <SectionTitle
          title={submittedSearch ? 'Search results' : 'Shop essentials'}
          action={
            <Link className="shop-text-link" to="/catalogue">
              All products
            </Link>
          }
        />

        {loading ? (
          <div className="shop-loading">Loading products…</div>
        ) : error ? (
          <div className="shop-form-error" role="alert">
            {error}
          </div>
        ) : visibleProducts.length === 0 ? (
          <EmptyState
            title="No items match"
            description="Try another search or browse all shop products."
            action={{ label: 'All products', to: '/catalogue' }}
          />
        ) : (
          <div className="shop-grid shop-grid-products">
            {visibleProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      <section className="shop-section">
        <SectionTitle
          title="Services from the shop"
          action={
            <Link className="shop-text-link" to="/services">
              All services
            </Link>
          }
        />
        <div className="shop-grid shop-grid-services">
          {[
            {
              title: 'Printing',
              copy: 'Document printing with paper, colour, and finishing options.',
              to: '/services/printing',
            },
            {
              title: 'Binding',
              copy: 'A clean finish for reports, notes, and documents.',
              to: '/services/binding',
            },
            {
              title: 'Custom enquiries',
              copy: 'Ask staff about recharge, banking, or insurance assistance.',
              to: '/enquiries',
            },
          ].map((item) => (
            <article key={item.title} className="shop-service-card">
              <h2>{item.title}</h2>
              <p>{item.copy}</p>
              <div className="shop-service-card-footer">
                <span className="shop-tiny-note">Staff-reviewed</span>
                <Button asChild size="sm" variant="outline">
                  <Link to={item.to}>Details</Link>
                </Button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}

export default HomePage
