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

export interface Service {
  id: number
  name: string
  slug: string
  flow_type: string
  description: string | null
  instructions: string | null
  starting_price: number | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface PrintingDetails {
  document_type: string
  paper_size: string
  colour_mode: 'colour' | 'black_and_white'
  sides: 'single' | 'double'
  copies: number
  finishing?: string
}

export interface BindingDetails {
  binding_type: string
  page_count: number
  copies: number
  cover_preference: string
}

export interface PhotocopyingDetails {
  paper_size: string
  colour_mode: 'colour' | 'black_and_white'
  sides: 'single' | 'double'
  copies: number
  originals_brought_to_shop: boolean
}

export interface TshirtDetails {
  shirt_colour: string
  size: string
  quantity: number
  print_placement: string
}

export type ServiceDetails =
  | PrintingDetails
  | BindingDetails
  | PhotocopyingDetails
  | TshirtDetails

export interface ServiceRequestCreate {
  service_id: number
  customer_name: string
  phone: string
  email?: string
  requirements: string
  desired_completion_time?: string
  service_details?: ServiceDetails
}

export interface ServiceRequest {
  id: number
  service_id: number
  customer_id: number | null
  customer_name: string
  phone: string
  email: string | null
  requirements: string
  service_details: ServiceDetails | Record<string, unknown> | null
  status: string
  quoted_amount: number | null
  // Only present on staff-facing responses (admin list / staff PATCH).
  // Absent (not just null) on the customer-facing list/create responses.
  staff_notes?: string | null
  desired_completion_time: string | null
  created_at: string
  updated_at: string
}

export interface UploadResponse {
  id: number
  original_filename: string
  content_type: string
  size_bytes: number
  checksum: string
  service_request_id: number | null
  created_at: string
}