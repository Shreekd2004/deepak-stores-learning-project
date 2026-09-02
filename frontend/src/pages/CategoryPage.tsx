import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { getProducts } from '../api/products'
import type { Product } from '../api/types'

export default function CategoryPage() {
  const { categoryId } = useParams<{ categoryId: string }>()
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadProducts() {
      if (!categoryId) return
      try {
        setLoading(true)
        // Ideally we'd fetch category details too, but for now we filter products
        const data = await getProducts()
        const categoryProducts = (data.items || []).filter(p => p.category_id === Number(categoryId))
        setProducts(categoryProducts)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error')
      } finally {
        setLoading(false)
      }
    }
    loadProducts()
  }, [categoryId])

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <Navbar />
      <main className="mx-auto max-w-7xl px-6 py-12">
        <h1 className="text-4xl font-bold mb-8">Category {categoryId}</h1>
        {loading && <div>Loading...</div>}
        {error && <div className="text-red-600">{error}</div>}
        {!loading && products.length === 0 && <div>No products in this category.</div>}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => (
            <Link
              key={product.id}
              to={`/products/${product.id}`}
              className="block rounded-lg border bg-white overflow-hidden shadow-sm transition hover:shadow-md"
            >
              <div className="relative h-48 bg-gray-100 overflow-hidden">
                {product.images && product.images.length > 0 ? (
                  <img
                    src={`/api/v1/products/${product.id}/images/${product.images[0].id}/public`}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center">
                    <span className="text-5xl">🛍️</span>
                  </div>
                )}
              </div>
              <div className="p-6">
                <h3 className="font-semibold">{product.name}</h3>
                <p className="mt-2 text-gray-500">₹{(product.price / 100).toFixed(2)}</p>
              </div>
            </Link>
          ))}
        </div>
      </main>
    </div>
  )
}
