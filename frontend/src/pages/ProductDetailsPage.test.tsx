import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { CartProvider } from '../context/CartContext';
import ProductDetailsPage from '../pages/ProductDetailsPage';
import type { ReactNode } from 'react';

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(() => null),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};
Object.defineProperty(window, 'localStorage', {
  writable: true,
  value: localStorageMock,
});

// Helper function to create mock product - must be defined before vi.mock
function createMockProduct(overrides: Partial<{
  id: number;
  name: string;
  slug: string;
  description: string;
  sku: string;
  price: number;
  stock_quantity: number;
  is_active: boolean;
  category_id: number;
  images: string[];
  created_at: string;
  updated_at: string;
}> = {}) {
  return {
    id: 1,
    name: 'Test Product',
    slug: 'test-product',
    description: 'A test product description',
    sku: 'TEST-001',
    price: 1500,
    stock_quantity: 20,
    is_active: true,
    category_id: 1,
    images: [],
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

vi.mock('../api/products', () => ({
  getProduct: vi.fn().mockResolvedValue(createMockProduct()),
}));

// Wrapper component that navigates to the product detail route
function TestWrapper({ children }: { children: ReactNode }) {
  return (
    <MemoryRouter initialEntries={['/products/1']}>
      <AuthProvider>
        <CartProvider>
          <Routes>
            <Route path="/products/:productId" element={children} />
          </Routes>
        </CartProvider>
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('ProductDetailsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders loading state initially', () => {
    render(
      <TestWrapper>
        <ProductDetailsPage />
      </TestWrapper>
    );
    expect(screen.getByText(/Loading product\.\.\./i)).toBeInTheDocument();
  });

  it('renders product details after loading', async () => {
    render(
      <TestWrapper>
        <ProductDetailsPage />
      </TestWrapper>
    );
    
    await waitFor(() => {
      expect(screen.getByText('Test Product')).toBeInTheDocument();
      expect(screen.getByText('A test product description')).toBeInTheDocument();
      expect(screen.getByText('TEST-001')).toBeInTheDocument();
    });
  });

  it('renders product price correctly', async () => {
    render(
      <TestWrapper>
        <ProductDetailsPage />
      </TestWrapper>
    );
    
    await waitFor(() => {
      expect(screen.getByText('₹15.00')).toBeInTheDocument();
    });
  });

  it('shows in stock badge when stock > 0', async () => {
    render(
      <TestWrapper>
        <ProductDetailsPage />
      </TestWrapper>
    );
    
    await waitFor(() => {
      expect(screen.getByText('20 in stock')).toBeInTheDocument();
    });
  });

  it('shows add to cart button when in stock', async () => {
    render(
      <TestWrapper>
        <ProductDetailsPage />
      </TestWrapper>
    );
    
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Add to Cart/i })).toBeInTheDocument();
    });
  });
});