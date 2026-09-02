import { apiRequest } from './client'
import type { Category } from './types'

export function getCategories(options: { include_inactive?: boolean } = {}) {
  const query = options.include_inactive ? '?include_inactive=true' : ''
  return apiRequest<Category[]>(`/categories${query}`)
}

export function getCategory(categoryId: number) {
  return apiRequest<Category>(`/categories/${categoryId}`)
}

export interface CategoryWriteData {
  name: string
  slug: string
  description?: string | null
  is_active?: boolean
}

export function createCategory(data: CategoryWriteData, token: string) {
  return apiRequest<Category>('/categories', {
    method: 'POST',
    token,
    body: JSON.stringify(data),
  })
}

export function updateCategory(
  categoryId: number,
  data: Partial<CategoryWriteData>,
  token: string,
) {
  return apiRequest<Category>(`/categories/${categoryId}`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(data),
  })
}

export function deleteCategory(categoryId: number, token: string) {
  return apiRequest<Category>(`/categories/${categoryId}`, {
    method: 'DELETE',
    token,
  })
}