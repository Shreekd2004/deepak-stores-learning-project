import { apiRequest } from './client'
import type { DashboardStats } from './types'

export function getDashboardStats(token: string) {
  return apiRequest<DashboardStats>('/admin/dashboard', {
    token,
  })
}
