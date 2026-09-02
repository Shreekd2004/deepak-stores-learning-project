import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import { useCart } from '../context/useCart'

import { getProduct } from '../api/products'
import type { Product } from '../api/types'

import Navbar from '../components/Navbar'


function ProductDetailsPage() {
  const { productId } = useParams<{ productId: string }>()
  const { addToCart } = useCart()

  const [product, setProduct] = useState<Product | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadProduct() {
      if (!productId) {
        setError('Invalid product')
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        setError('')

        const data = await getProduct(Number(productId))
        setProduct(data)
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load product',
        )
      } finally {
        setLoading(false)
      }
    }

    loadProduct()
  }, [productId])

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      {/* Navbar */}
    <Navbar />

      {/* Content */}
      <main className="mx-auto max-w-7xl px-6 py-12">
        <Link
          to="/"
          className="inline-flex items-center text-sm font-medium text-blue-600 hover:text-blue-700"
        >
          ← Back to products
        </Link>

        {loading && (
          <div className="py-20 text-center text-gray-500">
            Loading product...
          </div>
        )}

        {!loading && error && (
          <div className="mt-8 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        {!loading && !error && product && (
          <div className="mt-10 grid gap-10 md:grid-cols-2">
            {/* Product image */}
            <div className="space-y-4">
              <div className="relative min-h-[400px] rounded-2xl border bg-white shadow-sm overflow-hidden">
                {product.images && product.images.length > 0 ? (
                  <img
                    className="product-main-img w-full h-full object-cover"
                    src={`/api/v1/products/${product.id}/images/${product.images[0].id}/public`}
                    alt={product.name}
                  />
                ) : (
                  <div className="flex h-full items-center justify-center">
                    <span className="text-7xl">🛍️</span>
                  </div>
                )}
              </div>

              {product.images && product.images.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-2">
                  {product.images.map((image, index) => (
                    <button
                      key={image.id}
                      type="button"
                      onClick={() => {
                        const mainImg = document.querySelector('.product-main-img') as HTMLImageElement
                        if (mainImg) {
                          mainImg.src = `/api/v1/products/${product.id}/images/${image.id}/public`
                        }
                      }}
                      className="flex-shrink-0 w-20 h-20 rounded-lg border-2 border-gray-200 overflow-hidden hover:border-blue-500 transition"
                    >
                      <img
                        src={`/api/v1/products/${product.id}/images/${image.id}/public`}
                        alt={`${product.name} - view ${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Product information */}
            <div className="flex flex-col justify-center">
              <span className="text-sm font-medium uppercase tracking-wide text-blue-600">
                Product
              </span>

              <h1 className="mt-2 text-4xl font-bold">
                {product.name}
              </h1>

              {product.description && (
                <p className="mt-5 text-lg leading-8 text-gray-600">
                  {product.description}
                </p>
              )}

              <div className="mt-8">
                <span className="text-4xl font-bold">
                  ₹{(product.price / 100).toFixed(2)}
                </span>
              </div>

              <div className="mt-6 flex items-center gap-3">
                <span
                  className={
                    product.stock_quantity > 0
                      ? 'rounded-full bg-green-100 px-3 py-1 text-sm font-medium text-green-700'
                      : 'rounded-full bg-red-100 px-3 py-1 text-sm font-medium text-red-700'
                  }
                >
                  {product.stock_quantity > 0
                    ? `${product.stock_quantity} in stock`
                    : 'Out of stock'}
                </span>
              </div>

              <div className="mt-8 border-t pt-6">
                <dl className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-gray-500">SKU</dt>
                    <dd className="font-medium">
                      {product.sku}
                    </dd>
                  </div>

                  <div className="flex justify-between">
                    <dt className="text-gray-500">Product ID</dt>
                    <dd className="font-medium">
                      {product.id}
                    </dd>
                  </div>
                </dl>
              </div>

              <button
                type="button"
                disabled={product.stock_quantity === 0}
                onClick={() => addToCart(product)}
                className="mt-8 rounded-lg bg-gray-900 px-6 py-4 font-semibold text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:bg-gray-300"
                >
                {product.stock_quantity > 0
                    ? 'Add to Cart'
                    : 'Out of Stock'}
                </button>
            </div>
          </div>
        )}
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

export default ProductDetailsPage