import { apiRequest } from './client'
import type { Enquiry, EnquiryCreate } from './types'

export function createEnquiry(data: EnquiryCreate, token?: string) {
  return apiRequest<Enquiry>('/enquiries', {
    method: 'POST',
    token,
    body: JSON.stringify(data),
  })
}

export function getMyEnquiries(token: string) {
  return apiRequest<Enquiry[]>('/enquiries', {
    token,
  })
}

export function getAllEnquiries(token: string) {
  return apiRequest<Enquiry[]>('/enquiries/admin/all', {
    token,
  })
}

export function updateEnquiry(
  enquiryId: number,
  data: {
    status?: string
    assigned_staff_id?: number | null
    internal_notes?: string | null
  },
  token: string,
) {
  return apiRequest<Enquiry>(`/enquiries/admin/${enquiryId}`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(data),
  })
}