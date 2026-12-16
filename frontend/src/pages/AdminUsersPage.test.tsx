import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  createUser,
  getUsers,
  resendVerification,
  updateUser,
  verifyEmail,
} from '../api/auth'
import type { User } from '../api/types'
import AdminUsersPage from './AdminUsersPage'

const authMocks = vi.hoisted(() => ({ saveLogin: vi.fn() }))
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: adminUser,
    token: 'admin-token',
    loading: false,
    login: authMocks.saveLogin,
    logout: vi.fn(),
  }),
}))
vi.mock('../api/auth', () => ({
  createUser: vi.fn(),
  getUsers: vi.fn(),
  resendVerification: vi.fn(),
  updateUser: vi.fn(),
  verifyEmail: vi.fn(),
}))
vi.mock('sonner', () => ({ toast: { success: vi.fn() } }))

const mockCreate = vi.mocked(createUser)
const mockGetUsers = vi.mocked(getUsers)
const mockResend = vi.mocked(resendVerification)
const mockUpdate = vi.mocked(updateUser)
const mockVerify = vi.mocked(verifyEmail)

const adminUser: User = {
  id: 1,
  email: 'owner@test.com',
  full_name: 'Shop Owner',
  phone: null,
  role: 'admin',
  is_active: true,
  email_verified_at: '2026-01-01T00:00:00Z',
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
}

const customerUser: User = {
  ...adminUser,
  id: 2,
  email: 'customer@test.com',
  full_name: 'Customer',
  role: 'customer',
}

const newStaff: User = {
  ...adminUser,
  id: 3,
  email: 'new-staff@test.com',
  full_name: 'New Staff',
  role: 'staff',
  email_verified_at: null,
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/admin/users']}>
      <AdminUsersPage />
    </MemoryRouter>,
  )
}

function fillCreateForm() {
  fireEvent.change(screen.getByLabelText('Full name'), {
    target: { value: newStaff.full_name },
  })
  fireEvent.change(screen.getByLabelText('Email'), {
    target: { value: newStaff.email },
  })
  fireEvent.change(screen.getByLabelText('Password', { exact: true }), {
    target: { value: 'TestPassword123' },
  })
}

describe('AdminUsersPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetUsers.mockResolvedValue({
      items: [adminUser, customerUser],
      page: 1,
      page_size: 20,
      total: 2,
      total_pages: 1,
    })
    mockCreate.mockResolvedValue(newStaff)
    mockVerify.mockResolvedValue({
      access_token: 'new-staff-token',
      token_type: 'bearer',
    })
  })

  it('offers only staff and admin roles and keeps customers read-only', async () => {
    renderPage()
    expect(await screen.findByText(customerUser.email)).toBeInTheDocument()

    const roleSelect = screen.getByLabelText('Role', { exact: true })
    expect(within(roleSelect).getAllByRole('option')).toHaveLength(2)
    expect(within(roleSelect).getByRole('option', { name: 'Staff' })).toBeInTheDocument()
    expect(within(roleSelect).getByRole('option', { name: 'Admin' })).toBeInTheDocument()

    const customerRow = screen.getByText(customerUser.email).closest('tr')
    expect(customerRow).not.toBeNull()
    expect(within(customerRow as HTMLTableRowElement).getByText('Read-only')).toBeInTheDocument()
    expect(
      within(customerRow as HTMLTableRowElement).queryByRole('button', { name: 'Edit' }),
    ).not.toBeInTheDocument()
    expect(
      within(customerRow as HTMLTableRowElement).queryByRole('button', {
        name: 'Deactivate',
      }),
    ).not.toBeInTheDocument()
    expect(
      within(customerRow as HTMLTableRowElement).queryByLabelText(
        `Role for ${customerUser.email}`,
      ),
    ).not.toBeInTheDocument()
  })

  it('generates one initial OTP and verifies without replacing the admin session', async () => {
    renderPage()
    expect(await screen.findByText(customerUser.email)).toBeInTheDocument()
    fillCreateForm()
    fireEvent.click(screen.getByRole('button', { name: 'Generate OTP' }))

    expect(await screen.findByLabelText('6-digit OTP')).toBeInTheDocument()
    expect(mockCreate).toHaveBeenCalledTimes(1)
    expect(mockCreate).toHaveBeenCalledWith(
      {
        email: newStaff.email,
        full_name: newStaff.full_name,
        role: 'staff',
        password: 'TestPassword123',
      },
      'admin-token',
    )
    expect(mockResend).not.toHaveBeenCalled()

    fireEvent.change(screen.getByLabelText('6-digit OTP'), {
      target: { value: '123456' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Verify email' }))

    expect(
      await screen.findByText(`${newStaff.email} is verified and ready to sign in.`),
    ).toBeInTheDocument()
    expect(mockVerify).toHaveBeenCalledWith({
      email: newStaff.email,
      otp: '123456',
    })
    expect(authMocks.saveLogin).not.toHaveBeenCalled()
    expect(mockGetUsers).toHaveBeenCalled()
    expect(mockGetUsers.mock.lastCall?.[1]).toBe('admin-token')
  })

  it('disables self-demotion and self-deactivation in the edit form', async () => {
    renderPage()
    const adminEmail = await screen.findByText(adminUser.email)
    const adminRow = adminEmail.closest('tr') as HTMLTableRowElement
    fireEvent.click(within(adminRow).getByRole('button', { name: 'Edit' }))

    expect(screen.getByLabelText('Role', { exact: true })).toBeDisabled()
    expect(screen.getByLabelText('Active account')).toBeDisabled()
    expect(mockUpdate).not.toHaveBeenCalled()
  })
})
