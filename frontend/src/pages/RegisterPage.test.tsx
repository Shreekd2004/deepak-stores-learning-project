import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { getCurrentUser, register, resendVerification, verifyEmail } from '../api/auth'
import type { User } from '../api/types'
import RegisterPage from './RegisterPage'

const authMocks = vi.hoisted(() => ({ saveLogin: vi.fn() }))
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ login: authMocks.saveLogin }),
}))
vi.mock('../api/auth', () => ({
  getCurrentUser: vi.fn(),
  register: vi.fn(),
  resendVerification: vi.fn(),
  verifyEmail: vi.fn(),
}))

const mockRegister = vi.mocked(register)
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
  email_verified_at: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
}

function renderRegister() {
  return render(
    <MemoryRouter initialEntries={['/register']}>
      <Routes>
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/" element={<div>Home Page</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

function fillForm() {
  fireEvent.change(screen.getByLabelText('Full name'), {
    target: { value: 'New Customer' },
  })
  fireEvent.change(screen.getByLabelText('Email'), {
    target: { value: 'new@test.com' },
  })
  fireEvent.change(screen.getByLabelText('Phone number'), {
    target: { value: '98765 43210' },
  })
  fireEvent.change(screen.getByLabelText('Password', { exact: true }), {
    target: { value: 'TestPassword123' },
  })
  fireEvent.change(screen.getByLabelText('Confirm password'), {
    target: { value: 'TestPassword123' },
  })
}

async function generateOtp() {
  mockRegister.mockResolvedValue(user)
  renderRegister()
  fillForm()
  fireEvent.click(screen.getByRole('button', { name: 'Generate OTP' }))
  expect(await screen.findByLabelText('6-digit OTP')).toBeInTheDocument()
}

describe('RegisterPage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('registers once, generates the initial OTP, and shows inline verification', async () => {
    await generateOtp()

    expect(mockRegister).toHaveBeenCalledWith({
      full_name: 'New Customer',
      email: 'new@test.com',
      phone: '98765 43210',
      password: 'TestPassword123',
    })
    expect(mockRegister).toHaveBeenCalledTimes(1)
    expect(mockResend).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: /Resend OTP in 60s/ })).toBeDisabled()
  })

  it('verifies the inline OTP and signs in the customer', async () => {
    mockVerify.mockResolvedValue({ access_token: 'token', token_type: 'bearer' })
    mockGetUser.mockResolvedValue({ ...user, email_verified_at: '2026-01-01T00:00:00Z' })
    await generateOtp()

    fireEvent.change(screen.getByLabelText('6-digit OTP'), {
      target: { value: '123456' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Verify and sign in' }))

    expect(await screen.findByText('Home Page')).toBeInTheDocument()
    expect(mockVerify).toHaveBeenCalledWith({ email: user.email, otp: '123456' })
    expect(authMocks.saveLogin).toHaveBeenCalledWith('token', {
      ...user,
      email_verified_at: '2026-01-01T00:00:00Z',
    })
  })

  it('shows verification errors without signing in', async () => {
    mockVerify.mockRejectedValue(new Error('Invalid or expired OTP'))
    await generateOtp()

    fireEvent.change(screen.getByLabelText('6-digit OTP'), {
      target: { value: '000000' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Verify and sign in' }))

    expect(await screen.findByText('Invalid or expired OTP')).toBeInTheDocument()
    expect(authMocks.saveLogin).not.toHaveBeenCalled()
  })

  it('shows registration failures without opening the OTP stage', async () => {
    mockRegister.mockRejectedValue(new Error('Email already registered'))
    renderRegister()
    fillForm()
    fireEvent.click(screen.getByRole('button', { name: 'Generate OTP' }))

    expect(await screen.findByText('Email already registered')).toBeInTheDocument()
    expect(screen.queryByLabelText('6-digit OTP')).not.toBeInTheDocument()
  })

  it('does not submit when passwords do not match', () => {
    renderRegister()
    fillForm()
    fireEvent.change(screen.getByLabelText('Confirm password'), {
      target: { value: 'DifferentPassword123' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Generate OTP' }))

    expect(screen.getByText('Passwords do not match')).toBeInTheDocument()
    expect(mockRegister).not.toHaveBeenCalled()
  })
})
