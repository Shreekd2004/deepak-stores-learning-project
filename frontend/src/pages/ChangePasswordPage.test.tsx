import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { changePassword } from '../api/auth'
import ChangePasswordPage from './ChangePasswordPage'

const authMocks = vi.hoisted(() => ({ logout: vi.fn() }))
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ token: 'current-token', logout: authMocks.logout }),
}))
vi.mock('../api/auth', () => ({ changePassword: vi.fn() }))
const mockChange = vi.mocked(changePassword)

function renderChangePassword() {
  return render(
    <MemoryRouter initialEntries={['/change-password']}>
      <Routes>
        <Route path="/change-password" element={<ChangePasswordPage />} />
        <Route path="/login" element={<div>Login After Change</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('ChangePasswordPage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('changes the password and signs out all sessions', async () => {
    mockChange.mockResolvedValue(undefined)
    renderChangePassword()

    fireEvent.change(screen.getByLabelText('Current password'), {
      target: { value: 'OldPassword123' },
    })
    fireEvent.change(screen.getByLabelText('New password'), {
      target: { value: 'NewPassword123' },
    })
    fireEvent.change(screen.getByLabelText('Confirm new password'), {
      target: { value: 'NewPassword123' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Update password' }))

    expect(await screen.findByText('Login After Change')).toBeInTheDocument()
    expect(mockChange).toHaveBeenCalledWith(
      {
        current_password: 'OldPassword123',
        new_password: 'NewPassword123',
      },
      'current-token',
    )
    expect(authMocks.logout).toHaveBeenCalled()
  })

  it('requires matching new passwords', () => {
    renderChangePassword()
    fireEvent.change(screen.getByLabelText('Current password'), {
      target: { value: 'OldPassword123' },
    })
    fireEvent.change(screen.getByLabelText('New password'), {
      target: { value: 'NewPassword123' },
    })
    fireEvent.change(screen.getByLabelText('Confirm new password'), {
      target: { value: 'DifferentPassword123' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Update password' }))

    expect(screen.getByText('The new passwords do not match.')).toBeInTheDocument()
    expect(mockChange).not.toHaveBeenCalled()
  })
})
