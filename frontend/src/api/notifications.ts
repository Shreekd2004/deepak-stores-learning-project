import { apiRequest } from './client'

export interface NotificationAudit {
  id: number
  order_id: number | null
  service_request_id: number | null
  enquiry_id: number | null
  recipient: string
  channel: string
  event_type: string
  status: string
  payload: string | null
  error_message: string | null
  created_at: string
}

export function getNotificationAudits(token: string) {
  return apiRequest<NotificationAudit[]>('/notifications/admin/all', {
    token,
  })
}
