import { apiRequest } from './client'
import type { Order } from './types'

export interface CreateOrderItem {
  product_id: number
  quantity: number
}

export interface CreateOrderRequest {
  items: CreateOrderItem[]
}

export function createOrder(
  data: CreateOrderRequest,
  token: string,
) {
  return apiRequest<Order>('/orders', {
    method: 'POST',
    token,
    body: JSON.stringify(data),
  })
}

export function getOrders(token: string) {
  return apiRequest<Order[]>('/orders', {
    token,
  })
}

export function getOrder(
  orderId: number,
  token: string,
) {
  return apiRequest<Order>(`/orders/${orderId}`, {
    token,
  })
}

export function getAllOrdersForStaff(token: string) {
  return apiRequest<Order[]>('/orders/admin/all', {
    token,
  })
}

export function updateOrderStatus(
  orderId: number,
  status: string,
  token: string,
) {
  return apiRequest<Order>(
    `/orders/${orderId}/status`,
    {
      method: 'PATCH',
      token,
      body: JSON.stringify({
        status,
      }),
    },
  )
}