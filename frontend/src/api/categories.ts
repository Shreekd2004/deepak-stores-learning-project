import { apiRequest } from './client'
import type { Category } from './types'

export function getCategories() {
  return apiRequest<Category[]>('/categories')
}

export function getCategory(categoryId: number) {
  return apiRequest<Category>(`/categories/${categoryId}`)
}