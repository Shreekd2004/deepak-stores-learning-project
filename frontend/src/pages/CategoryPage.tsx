import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import { getCategory } from '../api/categories'
import { getProducts } from '../api/products'
import type { Category, Product } from '../api/types'
import { ProductCard } from '../components/ProductCard'
import { EmptyState, PageTitle } from '../components/store-ui'
import { Button } from '../components/ui/button'

function CategoryPage() {
  const { categoryId } = useParams<{ categoryId: string }>()
  const [category, setCategory] = useState<Category | null>(null)
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadCategoryProducts() {
      if (!categoryId) return
      const numericId = Number(categoryId)
      if (!Number.isInteger(numericId) || numericId <= 0) {
        setError('Invalid category')
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        setError('')
        const [categoryData, productsData] = await Promise.all([
          getCategory(numericId).catch(() => null),
          getProducts({ category_id: numericId, page_size: 100 }),
        ])
        setCategory(categoryData)
        setProducts(productsData.items || [])
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Unable to load category',
        )
      } finally {
        setLoading(false)
      }
    }

    void loadCategoryProducts()
  }, [categoryId])

  return (
    <div className="shop-page">
      <PageTitle
        eyebrow="Category"
        title={category?.name ?? `Category ${categoryId ?? ''}`}
        description={
          category?.description ??
          'Browse available products in this category.'
        }
        action={
          <Button asChild variant="outline">
            <Link to="/catalogue">All products</Link>
          </Button>
        }
      />

      {loading ? (
        <div className="shop-loading">Loading products…</div>
      ) : error ? (
        <div className="shop-form-error" role="alert">
          {error}
        </div>
      ) : products.length === 0 ? (
        <EmptyState
          title="No items in this category"
          description="Check back later or browse the full product catalogue."
          action={{ label: 'Browse products', to: '/catalogue' }}
        />
      ) : (
        <div className="shop-grid shop-grid-products">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  )
}

export default CategoryPage
