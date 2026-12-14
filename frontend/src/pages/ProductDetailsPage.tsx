import { ShoppingBag } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import { getProduct, getProductImagePublicUrl } from '../api/products'
import type { Product } from '../api/types'
import { ProductPhoto } from '../components/ProductPhoto'
import { EmptyState, StatusPill } from '../components/store-ui'
import { formatRupees } from '../lib/format'
import { Button } from '../components/ui/button'
import { useCart } from '../context/useCart'

function ProductDetailsPage() {
  const { productId } = useParams<{ productId: string }>()
  const { addToCart } = useCart()

  const [product, setProduct] = useState<Product | null>(null)
  const [selectedImageIndex, setSelectedImageIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadProduct() {
      if (!productId) {
        setError('Invalid product')
        setLoading(false)
        return
      }

      const numericId = Number(productId)
      if (!Number.isInteger(numericId) || numericId <= 0) {
        setError('Invalid product')
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        setError('')
        const data = await getProduct(numericId)
        setProduct(data)
        setSelectedImageIndex(0)
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Unable to load product',
        )
      } finally {
        setLoading(false)
      }
    }

    void loadProduct()
  }, [productId])

  if (loading) {
    return (
      <div className="shop-page">
        <div className="shop-loading">Loading product...</div>
      </div>
    )
  }

  if (error || !product) {
    return (
      <div className="shop-page">
        <EmptyState
          title="Item not found"
          description={
            error || 'This item may have been removed from the catalogue.'
          }
          action={{ label: 'Browse products', to: '/catalogue' }}
        />
      </div>
    )
  }

  const activeImage = product.images?.[selectedImageIndex]

  return (
    <div className="shop-page">
      <Link className="shop-text-link" to="/catalogue">
        ← Back to products
      </Link>

      <section className="shop-product-detail shop-section">
        <div className="space-y-3">
          <div className="shop-product-detail-image">
            <ProductPhoto product={product} image={activeImage} size={48} />
          </div>

          {product.images && product.images.length > 1 ? (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {product.images.map((image, index) => (
                <button
                  key={image.id}
                  type="button"
                  onClick={() => setSelectedImageIndex(index)}
                  className={`h-16 w-16 shrink-0 overflow-hidden rounded-md border-2 transition ${
                    index === selectedImageIndex
                      ? 'border-primary'
                      : 'border-border'
                  }`}
                >
                  <img
                    src={getProductImagePublicUrl(product.id, image.id)}
                    alt={`${product.name} thumbnail ${index + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className="shop-product-detail-copy">
          <p className="shop-eyebrow">{product.sku}</p>
          <h1>{product.name}</h1>
          <p className="shop-page-description">
            {product.description || 'Available for collection at the shop.'}
          </p>

          <p className="shop-price shop-section">
            {formatRupees(product.price)}
          </p>

          <div className="shop-inline-meta">
            <StatusPill tone={product.stock_quantity > 0 ? 'good' : 'danger'}>
              {product.stock_quantity > 0
                ? `${product.stock_quantity} in stock`
                : 'Out of stock'}
            </StatusPill>
            <span>Pickup at the shop</span>
          </div>

          <div className="shop-form-actions shop-section">
            <Button
              onClick={() => addToCart(product)}
              disabled={product.stock_quantity < 1}
            >
              <ShoppingBag aria-hidden="true" /> Add to Cart
            </Button>
            <Button asChild variant="outline">
              <Link to="/cart">View cart</Link>
            </Button>
          </div>

          <p className="shop-fine-print">
            Orders are requests for pickup. Staff confirm availability before
            the order is ready.
          </p>
        </div>
      </section>
    </div>
  )
}

export default ProductDetailsPage
