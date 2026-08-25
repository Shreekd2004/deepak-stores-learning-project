export interface User {
  id: number
  email: string
  full_name: string
  role: string
  is_active: boolean
}

export interface TokenResponse {
  access_token: string
  token_type: string
}

export interface Category {
  id: number
  name: string
  slug: string
  description: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface Product {
  id: number
  category_id: number
  name: string
  slug: string
  description: string | null
  sku: string
  price: number
  stock_quantity: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface ProductListResponse {
  items: Product[]
  page: number
  page_size: number
  total: number
  total_pages: number
}

export interface OrderItem {
  id: number
  product_id: number
  quantity: number
  unit_price: number
  subtotal: number
}

export interface Order {
  id: number
  user_id: number
  status: string
  total_amount: number
  items: OrderItem[]
}