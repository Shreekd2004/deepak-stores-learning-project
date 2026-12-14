import { PackageOpen } from 'lucide-react'
import { useState } from 'react'

import { getProductImagePublicUrl } from '../api/products'
import type { Product, ProductImage } from '../api/types'

export function ProductPhoto({
  product,
  image,
  size = 34,
}: {
  product: Product
  image?: ProductImage
  size?: number
}) {
  const [failed, setFailed] = useState(false)

  if (!image || failed) {
    return (
      <div className="shop-product-image-placeholder">
        <PackageOpen size={size} aria-hidden="true" />
      </div>
    )
  }

  return (
    <img
      src={getProductImagePublicUrl(product.id, image.id)}
      alt={product.name}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  )
}
