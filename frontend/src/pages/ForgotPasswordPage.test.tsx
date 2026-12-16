import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { forgotPassword } from '../api/auth'
import ForgotPasswordPage from './ForgotPasswordPage'

vi.mock('../api/auth', () => ({ forgotPassword: vi.fn() }))
const mockForgot = vi.mocked(forgotPassword)

describe('ForgotPasswordPage', () => {
  it('requests an OTP and continues to the reset form', async () => {
    mockForgot.mockResolvedValue(undefined)
    render(
      <MemoryRouter initialEntries={['/forgot-password']}>
        <Routes>
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<div>Reset OTP Page</div>} />
        </Routes>
      </MemoryRouter>,
    )

    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'user@test.com' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Send reset OTP' }))

    expect(await screen.findByText('Reset OTP Page')).toBeInTheDocument()
    expect(mockForgot).toHaveBeenCalledWith({ email: 'user@test.com' })
  })
})
