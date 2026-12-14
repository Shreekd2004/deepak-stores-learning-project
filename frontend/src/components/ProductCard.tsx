import { ShoppingBag } from 'lucide-react'
import { Link } from 'react-router-dom'

import { useCart } from '../context/useCart'
import type { Product } from '../api/types'
import { formatRupees } from '../lib/format'
import { ProductPhoto } from './ProductPhoto'
import { Button } from './ui/button'

export function ProductCard({ product }: { product: Product }) {
  const { addToCart } = useCart()
  const image = product.images?.[0]

  return (
    <article className="shop-product-card">
      <Link
        to={`/products/${product.id}`}
        className="shop-product-image"
        aria-label={`View ${product.name}`}
      >
        <ProductPhoto product={product} image={image} />
      </Link>
      <div className="shop-product-body">
        <Link to={`/products/${product.id}`} className="shop-product-name">
          {product.name}
        </Link>
        <p className="shop-product-description">
          {product.description || 'Available for collection at the shop.'}
        </p>
        <div className="shop-product-price-row">
          <span className="shop-price">{formatRupees(product.price)}</span>
          <span className="shop-stock">
            {product.stock_quantity > 0
              ? `${product.stock_quantity} in stock`
              : 'Out of stock'}
          </span>
        </div>
        <div className="shop-product-actions">
          <Button asChild size="sm" variant="outline">
            <Link to={`/products/${product.id}`}>View item</Link>
          </Button>
          <Button
            size="sm"
            onClick={() => addToCart(product)}
            disabled={product.stock_quantity < 1}
          >
            <ShoppingBag aria-hidden="true" /> Add
          </Button>
        </div>
      </div>
    </article>
  )
}
