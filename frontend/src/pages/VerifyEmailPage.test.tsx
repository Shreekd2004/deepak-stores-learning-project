import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { getCurrentUser, resendVerification, verifyEmail } from '../api/auth'
import { ApiError } from '../api/client'
import type { User } from '../api/types'
import VerifyEmailPage from './VerifyEmailPage'

const authMocks = vi.hoisted(() => ({ saveLogin: vi.fn() }))
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ login: authMocks.saveLogin }),
}))
vi.mock('../api/auth', () => ({
  getCurrentUser: vi.fn(),
  resendVerification: vi.fn(),
  verifyEmail: vi.fn(),
}))

const mockVerify = vi.mocked(verifyEmail)
const mockGetUser = vi.mocked(getCurrentUser)
const mockResend = vi.mocked(resendVerification)
const user: User = {
  id: 1,
  email: 'new@test.com',
  full_name: 'New Customer',
  phone: '+919876543210',
  role: 'customer',
  is_active: true,
  email_verified_at: '2026-01-01T00:00:00Z',
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
}

function renderPage(withEmail = true) {
  return render(
    <MemoryRouter
      initialEntries={[
        { pathname: '/verify-email', state: withEmail ? { email: user.email } : null },
      ]}
    >
      <Routes>
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/" element={<div>Home Page</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('VerifyEmailPage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('verifies the OTP and signs in', async () => {
    mockVerify.mockResolvedValue({ access_token: 'token', token_type: 'bearer' })
    mockGetUser.mockResolvedValue(user)
    renderPage()

    fireEvent.change(screen.getByLabelText('6-digit OTP'), {
      target: { value: '123456' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Verify and sign in' }))

    expect(await screen.findByText('Home Page')).toBeInTheDocument()
    expect(mockVerify).toHaveBeenCalledWith({ email: user.email, otp: '123456' })
    expect(authMocks.saveLogin).toHaveBeenCalledWith('token', user)
  })

  it('requests another OTP for an existing unverified account', async () => {
    mockResend.mockResolvedValue(undefined)
    renderPage(false)

    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: user.email },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Resend OTP' }))

    expect(
      await screen.findByText(/a new OTP has been requested/i),
    ).toBeInTheDocument()
    expect(mockResend).toHaveBeenCalledWith({ email: user.email })
  })

  it('shows a friendly rate-limit error and prevents immediate retries', async () => {
    mockResend.mockRejectedValue(new ApiError('Rate limit exceeded', 429))
    renderPage(false)

    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: user.email },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Resend OTP' }))

    expect(
      await screen.findByText('Too many OTP requests. Please wait before trying again.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Resend OTP in 60s/ })).toBeDisabled()
    expect(mockResend).toHaveBeenCalledTimes(1)
  })
})
