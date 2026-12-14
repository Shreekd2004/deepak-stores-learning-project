import { useEffect, useMemo, useState } from 'react'

import { getCategories } from '../api/categories'
import { getProducts } from '../api/products'
import type { Category, Product } from '../api/types'
import { ProductCard } from '../components/ProductCard'
import { EmptyState, PageTitle } from '../components/store-ui'

function CataloguePage() {
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [availability, setAvailability] = useState('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true)
        setError('')
        const [productsRes, categoriesRes] = await Promise.all([
          getProducts({ page_size: 100 }),
          getCategories().catch(() => [] as Category[]),
        ])
        setProducts(productsRes.items || [])
        setCategories(categoriesRes)
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Unable to load products',
        )
      } finally {
        setLoading(false)
      }
    }

    void loadData()
  }, [])

  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase()
    return products.filter((product) => {
      const matchesTerm =
        !term ||
        `${product.name} ${product.sku}`.toLocaleLowerCase().includes(term)
      const matchesCategory =
        !categoryId || String(product.category_id) === categoryId
      const matchesAvailability =
        availability === 'all' ||
        (availability === 'available'
          ? product.stock_quantity > 0
          : product.stock_quantity === 0)
      return matchesTerm && matchesCategory && matchesAvailability
    })
  }, [products, search, categoryId, availability])

  return (
    <div className="shop-page">
      <PageTitle
        eyebrow="Catalogue"
        title="Shop products"
        description="Browse everyday items and place a pickup order. Stock is confirmed by shop staff before collection."
      />

      <div className="shop-search-row">
        <input
          className="shop-input"
          aria-label="Search by name or SKU"
          placeholder="Search by name or SKU"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <select
          className="shop-select"
          aria-label="Filter by category"
          value={categoryId}
          onChange={(event) => setCategoryId(event.target.value)}
        >
          <option value="">All categories</option>
          {categories.map((category) => (
            <option key={category.id} value={String(category.id)}>
              {category.name}
            </option>
          ))}
        </select>
        <select
          className="shop-select"
          aria-label="Filter by availability"
          value={availability}
          onChange={(event) => setAvailability(event.target.value)}
        >
          <option value="all">All stock</option>
          <option value="available">In stock</option>
          <option value="unavailable">Out of stock</option>
        </select>
      </div>

      {loading ? (
        <div className="shop-loading">Loading products...</div>
      ) : error ? (
        <div className="shop-form-error" role="alert">
          {error}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No items match"
          description="Try another search or clear the filters."
        />
      ) : (
        <div className="shop-grid shop-grid-products">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  )
}

export default CataloguePage
