import type { ReactNode } from 'react'
import { BrowserRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

import { StoreShell } from '../components/StoreShell'
import { AuthProvider } from '../context/AuthContext'
import { CartProvider } from '../context/CartContext'

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(() => null),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
}
Object.defineProperty(window, 'localStorage', {
  writable: true,
  value: localStorageMock,
})

// Mock API
vi.mock('../api/auth', () => ({
  getCurrentUser: vi.fn().mockResolvedValue(null),
  logout: vi.fn().mockResolvedValue(undefined),
}))

const renderWithProviders = (component: ReactNode) => {
  return render(
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>{component}</CartProvider>
      </AuthProvider>
    </BrowserRouter>,
  )
}

describe('StoreShell', () => {
  it('renders shop name', () => {
    renderWithProviders(
      <StoreShell>
        <div>Body</div>
      </StoreShell>,
    )
    expect(screen.getByLabelText('Deepak Stores home')).toBeInTheDocument()
  })

  it('renders navigation links', () => {
    renderWithProviders(
      <StoreShell>
        <div>Body</div>
      </StoreShell>,
    )
    expect(screen.getByRole('link', { name: /^Home$/i })).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: /^Shop$/i }).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('link', { name: /^Services$/i }).length).toBeGreaterThan(0)
    expect(screen.getByRole('link', { name: /^Cart/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /^Sign in$/i })).toBeInTheDocument()
  })
})
