import { apiRequest } from './client'
import type { Product, ProductListResponse } from './types'

export interface ProductFilters {
  page?: number
  page_size?: number
  category_id?: number
  search?: string
  min_price?: number
  max_price?: number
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