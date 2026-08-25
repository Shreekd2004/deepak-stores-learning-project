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

export function getCurrentUser(token: string) {
  return apiRequest<User>('/auth/me', {
    token,
  })
}