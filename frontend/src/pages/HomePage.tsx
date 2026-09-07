import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { getCategories } from '../api/categories'
import { getProducts } from '../api/products'
import type { Category, Product } from '../api/types'
import { useCart } from '../context/useCart'

import Navbar from '../components/Navbar'

function HomePage() {
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const { addToCart } = useCart()

  const loadData = useCallback(async (searchTerm: string) => {
    try {
      setLoading(true)

      const [productsResponse, categoriesResponse] =
        await Promise.all([
          getProducts({
            page: 1,
            page_size: 20,
            search: searchTerm || undefined,
          }),
          getCategories(),
        ])

      setProducts(productsResponse.items)
      setCategories(categoriesResponse)
      setError('')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load products',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadData('')
    }, 0)

    return () => {
      window.clearTimeout(timeoutId)
    }
  }, [loadData])

  function handleSearch(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault()
    loadData(search)
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      {/* Navbar */}
      <Navbar />

      {/* Hero */}
      <section className="bg-blue-600 text-white">
        <div className="mx-auto max-w-7xl px-6 py-16">
          <div className="max-w-3xl">
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
              Everything you need,
              <br />
              all in one store.
            </h1>

            <p className="mt-4 text-lg text-blue-100">
              Shop stationery, snacks, and everyday essentials
              at Deepak Stores.
            </p>

            {/* Search */}
            <form
              onSubmit={handleSearch}
              className="mt-8 flex max-w-2xl gap-3"
            >
              <input
                type="text"
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Search products..."
                className="min-w-0 flex-1 rounded-lg border border-gray-200 bg-white px-4 py-3 text-gray-900 placeholder-gray-400 shadow-sm outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-300"
              />

              <button
                type="submit"
                className="rounded-lg bg-gray-900 px-6 py-3 font-semibold text-white transition hover:bg-gray-800"
              >
                Search
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Main */}
      <main className="mx-auto max-w-7xl px-6 py-12">
        {/* Categories */}
        <section>
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold">
              Categories
            </h2>
          </div>

          {categories.length > 0 ? (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {categories.map((category) => (
                <Link
                  key={category.id}
                  to={`/categories/${category.id}`}
                  className="rounded-xl border bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <h3 className="font-semibold">
                    {category.name}
                  </h3>

                  {category.description && (
                    <p className="mt-2 text-sm text-gray-500">
                      {category.description}
                    </p>
                  )}
                </Link>
              ))}
            </div>
          ) : (
            <p className="mt-6 text-gray-500">
              No categories available.
            </p>
          )}
        </section>

        {/* Products */}
        <section className="mt-14">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold">
              Products
            </h2>

            <span className="text-sm text-gray-500">
              {products.length}{' '}
              {products.length === 1 ? 'product' : 'products'}
            </span>
          </div>

          {loading && (
            <div className="py-16 text-center text-gray-500">
              Loading products...
            </div>
          )}

          {error && (
            <div className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
              {error}
            </div>
          )}

          {!loading && !error && products.length === 0 && (
            <div className="py-16 text-center text-gray-500">
              No products found.
            </div>
          )}

          {!loading && !error && products.length > 0 && (
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {products.map((product) => (
                <article
                  key={product.id}
                  className="overflow-hidden rounded-xl border bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                >
                  {/* Product image */}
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

                  <div className="p-5">
                    <h3 className="text-lg font-semibold">
                      {product.name}
                    </h3>

                    {product.description && (
                      <p className="mt-2 line-clamp-2 text-sm text-gray-500">
                        {product.description}
                      </p>
                    )}

                    <div className="mt-4 flex items-center justify-between">
                      <span className="text-xl font-bold">
                        ₹{(product.price / 100).toFixed(2)}
                      </span>

                      <span
                        className={
                          product.stock_quantity > 0
                            ? 'text-sm text-green-600'
                            : 'text-sm text-red-600'
                        }
                      >
                        {product.stock_quantity > 0
                          ? `${product.stock_quantity} in stock`
                          : 'Out of stock'}
                      </span>
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-2">
                      <Link
                        to={`/products/${product.id}`}
                        className="rounded-lg bg-gray-900 px-3 py-3 text-center text-sm font-medium text-white hover:bg-gray-800"
                      >
                        View Product
                      </Link>

                      <button
                        type="button"
                        disabled={product.stock_quantity <= 0}
                        onClick={() => addToCart(product)}
                        className="rounded-lg bg-blue-600 px-3 py-3 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-300"
                      >
                        Add to Cart
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Footer */}
      <footer className="mt-16 border-t bg-white">
        <div className="mx-auto max-w-7xl px-6 py-8 text-center text-sm text-gray-500">
          © 2026 Deepak Stores. All rights reserved.
        </div>
      </footer>
    </div>
  )
}

export default HomePage