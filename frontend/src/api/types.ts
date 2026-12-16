export type UserRole = 'customer' | 'staff' | 'admin'

export interface User {
  id: number
  email: string
  full_name: string
  phone: string | null
  role: UserRole
  is_active: boolean
  email_verified_at: string | null
  created_at: string
  updated_at: string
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

export interface ProductImage {
  id: number
  product_id: number
  storage_key: string
  original_filename: string
  content_type: string
  size_bytes: number
  sort_order: number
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
  images: ProductImage[]
}

export interface DashboardStats {
  pending_orders: number
  pending_service_requests: number
  new_enquiries: number
  low_stock_products: number
  low_stock_threshold: number
}

export interface AuditLog {
  id: number
  actor_user_id: number | null
  action: string
  entity_type: string
  entity_id: number | null
  details: string | null
  created_at: string
}

export interface AuditLogListResponse {
  items: AuditLog[]
  page: number
  page_size: number
  total: number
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
  created_at?: string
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

export type ServiceDetailValue = string | number | boolean

export interface ServiceRequestCreate {
  service_id: number
  website?: string
  customer_name: string
  phone: string
  email?: string
  requirements: string
  desired_completion_time?: string
  service_details?: ServiceDetails | Record<string, ServiceDetailValue>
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

export type EnquiryServiceType =
  | 'mobile_recharge'
  | 'bank_account_assistance'
  | 'life_insurance_assistance'

export type EnquiryStatus = 'new' | 'contacted' | 'resolved' | 'closed'

export interface EnquiryCreate {
  service_type: EnquiryServiceType
  website?: string
  name: string
  phone: string
  message: string
  preferred_contact_time: string
  consent: boolean
}

export interface Enquiry {
  id: number
  service_type: EnquiryServiceType
  customer_id: number | null
  name: string
  phone: string
  message: string
  preferred_contact_time: string
  consent_at: string
  status: EnquiryStatus
  assigned_staff_id: number | null
  internal_notes: string | null
  created_at: string
  updated_at: string
}
