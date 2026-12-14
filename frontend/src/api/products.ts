import { API_BASE_URL, apiRequest } from './client'
import type { Product, ProductListResponse } from './types'

export function getProductImagePublicUrl(productId: number, imageId: number) {
  return `${API_BASE_URL}/products/${productId}/images/${imageId}/public`
}

export interface ProductWriteData {
  category_id: number
  name: string
  slug: string
  description?: string | null
  sku: string
  price: number
  stock_quantity: number
  is_active?: boolean
}

export interface ProductFilters {
  page?: number
  page_size?: number
  category_id?: number
  search?: string
  min_price?: number
  max_price?: number
  include_inactive?: boolean
  low_stock?: boolean
}

export interface ProductImage {
  id: number
  product_id: number
  storage_key: string
  original_filename: string
  content_type: string
  size_bytes: number
  sort_order: number
}

export function getProducts(filters: ProductFilters = {}) {
  const params = new URLSearchParams()

  if (filters.page !== undefined) {
    params.set('page', String(filters.page))
  }

  if (filters.page_size !== undefined) {
    params.set('page_size', String(filters.page_size))
  }

  if (filters.category_id !== undefined) {
    params.set('category_id', String(filters.category_id))
  }

  if (filters.search) {
    params.set('search', filters.search)
  }

  if (filters.min_price !== undefined) {
    params.set('min_price', String(filters.min_price))
  }

  if (filters.max_price !== undefined) {
    params.set('max_price', String(filters.max_price))
  }

  if (filters.include_inactive !== undefined) {
    params.set('include_inactive', String(filters.include_inactive))
  }

  if (filters.low_stock !== undefined) {
    params.set('low_stock', String(filters.low_stock))
  }

  const query = params.toString()

  return apiRequest<ProductListResponse>(
    `/products${query ? `?${query}` : ''}`,
  )
}

export function getProduct(productId: number) {
  return apiRequest<Product>(`/products/${productId}`)
}

export function getProductBySlug(slug: string) {
  return apiRequest<Product>(
    `/products/slug/${encodeURIComponent(slug)}`,
  )
}

export function createProduct(data: ProductWriteData, token: string) {
  return apiRequest<Product>('/products', {
    method: 'POST',
    token,
    body: JSON.stringify(data),
  })
}

export function updateProduct(
  productId: number,
  data: Partial<ProductWriteData>,
  token: string,
) {
  return apiRequest<Product>(`/products/${productId}`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(data),
  })
}

export function deleteProduct(productId: number, token: string) {
  return apiRequest<Product>(`/products/${productId}`, {
    method: 'DELETE',
    token,
  })
}

export function adjustProductStock(
  productId: number,
  data: { quantity_change: number; reason: string },
  token: string,
) {
  return apiRequest<{
    product_id: number
    previous_stock: number
    new_stock: number
    quantity_change: number
    reason: string
    adjusted_by: number
  }>(`/products/${productId}/adjust-stock`, {
    method: 'POST',
    token,
    body: JSON.stringify(data),
  })
}

export function uploadProductImage(
  productId: number,
  file: File,
  token: string,
) {
  const formData = new FormData()
  formData.append('file', file)
  return apiRequest<ProductImage>(`/products/${productId}/images`, {
    method: 'POST',
    token,
    body: formData,
    headers: {}, // Let browser set Content-Type with boundary
  })
}

export function deleteProductImage(
  productId: number,
  imageId: number,
  token: string,
) {
  return apiRequest<ProductImage>(`/products/${productId}/images/${imageId}`, {
    method: 'DELETE',
    token,
  })
}

export function reorderProductImages(
  productId: number,
  imageIds: number[],
  token: string,
) {
  return apiRequest<ProductImage[]>(`/products/${productId}/images/reorder`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(imageIds),
  })
}