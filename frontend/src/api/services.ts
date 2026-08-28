import { apiRequest } from './client'
import type {
  Service,
  ServiceRequest,
  ServiceRequestCreate,
  UploadResponse,
} from './types'

export function getServices() {
  return apiRequest<Service[]>('/services')
}

export function getService(slug: string) {
  return apiRequest<Service>(
    `/services/${encodeURIComponent(slug)}`,
  )
}

export function createServiceRequest(
  data: ServiceRequestCreate,
  token?: string,
) {
  return apiRequest<ServiceRequest>('/services/requests', {
    method: 'POST',
    token,
    body: JSON.stringify(data),
  })
}

export function getMyServiceRequests(token: string) {
  return apiRequest<ServiceRequest[]>('/services/requests', {
    token,
  })
}

export function updateServiceRequest(
  requestId: number,
  data: {
    status?: string
    quoted_amount?: number | null
    staff_notes?: string | null
  },
  token: string,
) {
  return apiRequest<ServiceRequest>(
    `/services/requests/${requestId}`,
    {
      method: 'PATCH',
      token,
      body: JSON.stringify(data),
    },
  )
}

export function getAllServiceRequests(token: string) {
  return apiRequest<ServiceRequest[]>(
    '/services/requests/admin/all',
    {
      token,
    },
  )
}

export function uploadServiceRequestFile(
  requestId: number,
  file: File,
  token?: string,
) {
  const formData = new FormData()

  formData.append('file', file)

  return apiRequest<UploadResponse>(
    `/services/requests/${requestId}/uploads`,
    {
      method: 'POST',
      token,
      body: formData,
    },
  )
}