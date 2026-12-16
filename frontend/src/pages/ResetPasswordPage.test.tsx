import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { resetPassword, verifyResetOTP } from '../api/auth'
import ResetPasswordPage from './ResetPasswordPage'

vi.mock('../api/auth', () => ({
  resetPassword: vi.fn(),
  verifyResetOTP: vi.fn(),
}))
const mockVerify = vi.mocked(verifyResetOTP)
const mockReset = vi.mocked(resetPassword)

function renderReset() {
  return render(
    <MemoryRouter
      initialEntries={[
        { pathname: '/reset-password', state: { email: 'user@test.com' } },
      ]}
    >
      <Routes>
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/forgot-password" element={<div>Forgot Password</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('ResetPasswordPage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('verifies the OTP before updating the password', async () => {
    mockVerify.mockResolvedValue({ reset_token: 'single-use-token' })
    mockReset.mockResolvedValue(undefined)
    renderReset()

    fireEvent.change(screen.getByLabelText('6-digit OTP'), {
      target: { value: '123456' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Verify OTP' }))

    const newPassword = await screen.findByLabelText('New password')
    fireEvent.change(newPassword, { target: { value: 'NewPassword123' } })
    fireEvent.change(screen.getByLabelText('Confirm password'), {
      target: { value: 'NewPassword123' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Update password' }))

    expect(await screen.findByText('Password updated')).toBeInTheDocument()
    expect(mockVerify).toHaveBeenCalledWith({
      email: 'user@test.com',
      otp: '123456',
    })
    expect(mockReset).toHaveBeenCalledWith({
      token: 'single-use-token',
      password: 'NewPassword123',
    })
  })

  it('shows an OTP verification error', async () => {
    mockVerify.mockRejectedValue(new Error('Invalid or expired OTP'))
    renderReset()
    fireEvent.change(screen.getByLabelText('6-digit OTP'), {
      target: { value: '000000' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Verify OTP' }))

    expect(await screen.findByText('Invalid or expired OTP')).toBeInTheDocument()
    expect(mockReset).not.toHaveBeenCalled()
  })
})
