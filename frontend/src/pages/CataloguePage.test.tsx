import type { ReactNode } from 'react'
import { BrowserRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'

import { AuthProvider } from '../context/AuthContext'
import { CartProvider } from '../context/CartContext'
import CataloguePage from '../pages/CataloguePage'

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
vi.mock('../api/products', () => ({
  getProductImagePublicUrl: vi.fn((pid: number, iid: number) => `/api/v1/products/${pid}/images/${iid}/public`),
  getProducts: vi.fn().mockResolvedValue({
    items: [
      {
        id: 1,
        name: 'Product 1',
        slug: 'product-1',
        description: 'Desc 1',
        sku: 'SKU1',
        price: 1000,
        stock_quantity: 10,
        is_active: true,
        category_id: 1,
        images: [],
      },
      {
        id: 2,
        name: 'Product 2',
        slug: 'product-2',
        description: 'Desc 2',
        sku: 'SKU2',
        price: 2000,
        stock_quantity: 5,
        is_active: true,
        category_id: 1,
        images: [],
      },
    ],
    page: 1,
    page_size: 10,
    total: 2,
    total_pages: 1,
  }),
}))

vi.mock('../api/categories', () => ({
  getCategories: vi.fn().mockResolvedValue([]),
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

describe('CataloguePage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders loading state initially', () => {
    renderWithProviders(<CataloguePage />)
    expect(screen.getByText(/Loading products\.\.\./i)).toBeInTheDocument()
  })

  it('renders product grid after loading', async () => {
    renderWithProviders(<CataloguePage />)

    await waitFor(() => {
      expect(screen.getByText('Product 1')).toBeInTheDocument()
      expect(screen.getByText('Product 2')).toBeInTheDocument()
    })
  })

  it('renders product prices correctly', async () => {
    renderWithProviders(<CataloguePage />)

    await waitFor(() => {
      expect(screen.getByText('₹10.00')).toBeInTheDocument()
      expect(screen.getByText('₹20.00')).toBeInTheDocument()
    })
  })

  it('navigates to product detail on click', async () => {
    renderWithProviders(<CataloguePage />)

    await waitFor(() => {
      const link = screen.getByRole('link', { name: 'Product 1' })
      expect(link).toHaveAttribute('href', '/products/1')
    })
  })
})
