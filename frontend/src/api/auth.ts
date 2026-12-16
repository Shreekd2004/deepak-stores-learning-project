import { apiRequest } from './client'
import type { TokenResponse, User } from './types'

interface LoginRequest {
  email: string
  password: string
}

interface RegisterRequest {
  email: string
  password: string
  full_name: string
  phone: string
}

interface OTPVerificationRequest {
  email: string
  otp: string
}

interface ChangePasswordRequest {
  current_password: string
  new_password: string
}

interface EmailAddressRequest {
  email: string
}

type ForgotPasswordRequest = EmailAddressRequest

interface ResetPasswordRequest {
  token: string
  password: string
}

interface AdminUserCreate {
  email: string
  password: string
  full_name: string
  role: 'staff' | 'admin'
}

interface AdminUserUpdate {
  email?: string
  full_name?: string
  role?: 'staff' | 'admin'
  is_active?: boolean
}

interface AdminUserListResponse {
  items: User[]
  page: number
  page_size: number
  total: number
  total_pages: number
}

interface UserFilters {
  page?: number
  page_size?: number
  search?: string
  role?: string
  is_active?: boolean
}

export function login(data: LoginRequest) {
  return apiRequest<TokenResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function register(data: RegisterRequest) {
  return apiRequest<User>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function logout(token: string) {
  return apiRequest<void>('/auth/logout', {
    method: 'POST',
    token,
  })
}

export function getCurrentUser(token: string) {
  return apiRequest<User>('/auth/me', {
    token,
  })
}

export function forgotPassword(data: ForgotPasswordRequest) {
  return apiRequest<void>('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function resetPassword(data: ResetPasswordRequest) {
  return apiRequest<void>('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function verifyEmail(data: OTPVerificationRequest) {
  return apiRequest<TokenResponse>('/auth/verify-email', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function resendVerification(data: EmailAddressRequest) {
  return apiRequest<void>('/auth/resend-verification', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function verifyResetOTP(data: OTPVerificationRequest) {
  return apiRequest<{ reset_token: string }>('/auth/verify-reset-otp', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function changePassword(data: ChangePasswordRequest, token: string) {
  return apiRequest<void>('/auth/change-password', {
    method: 'POST',
    token,
    body: JSON.stringify(data),
  })
}

export function getUsers(filters: UserFilters = {}, token: string) {
  const params = new URLSearchParams()

  if (filters.page !== undefined) {
    params.set('page', String(filters.page))
  }

  if (filters.page_size !== undefined) {
    params.set('page_size', String(filters.page_size))
  }

  if (filters.search) {
    params.set('search', filters.search)
  }

  if (filters.role) {
    params.set('role', filters.role)
  }

  if (filters.is_active !== undefined) {
    params.set('is_active', String(filters.is_active))
  }

  const query = params.toString()

  return apiRequest<AdminUserListResponse>(
    `/auth/admin/users${query ? `?${query}` : ''}`,
    { token },
  )
}

export function createUser(data: AdminUserCreate, token: string) {
  return apiRequest<User>('/auth/admin/users', {
    method: 'POST',
    token,
    body: JSON.stringify(data),
  })
}

export function updateUser(userId: number, data: AdminUserUpdate, token: string) {
  return apiRequest<User>(`/auth/admin/users/${userId}`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(data),
  })
}

export function deleteUser(userId: number, token: string) {
  return apiRequest<User>(`/auth/admin/users/${userId}`, {
    method: 'DELETE',
    token,
  })
}