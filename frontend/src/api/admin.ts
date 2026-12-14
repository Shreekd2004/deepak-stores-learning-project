import { apiRequest } from './client'
import type { AuditLogListResponse, DashboardStats } from './types'

export function getDashboardStats(token: string) {
  return apiRequest<DashboardStats>('/admin/dashboard', {
    token,
  })
}

export function getAuditLogs(
  token: string,
  options: { page?: number; page_size?: number } = {},
) {
  const params = new URLSearchParams()
  if (options.page !== undefined) {
    params.set('page', String(options.page))
  }
  if (options.page_size !== undefined) {
    params.set('page_size', String(options.page_size))
  }
  const query = params.toString()
  return apiRequest<AuditLogListResponse>(
    `/admin/audit-logs${query ? `?${query}` : ''}`,
    { token },
  )
}
