import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import CheckoutPage from '../pages/CheckoutPage';
import { useCart } from '../context/useCart';
import { createOrder } from '../api/orders';

// Mock localStorage (no token by default; per-test override via getItem)
const localStorageMock = {
  getItem: vi.fn((): string | null => null),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};
Object.defineProperty(window, 'localStorage', {
  writable: true,
  value: localStorageMock,
});

// Mock cart hook and orders API
vi.mock('../context/useCart', () => ({
  useCart: vi.fn(),
}));

vi.mock('../api/orders', () => ({
  createOrder: vi.fn(),
}));

// Navbar needs auth/cart providers; keep the tests focused on the page
vi.mock('../components/Navbar', () => ({
  default: () => <nav>Mock Navbar</nav>,
}));

const mockUseCart = vi.mocked(useCart);
const mockCreateOrder = vi.mocked(createOrder);

const mockProduct1 = {
  id: 1,
  name: 'Notebook',
  slug: 'notebook',
  description: 'A notebook',
  sku: 'NB-001',
  price: 2000,
  stock_quantity: 10,
  is_active: true,
  category_id: 1,
  images: [],
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

const mockProduct2 = {
  ...mockProduct1,
  id: 2,
  name: 'Pen',
  slug: 'pen',
  price: 500,
};

const emptyCart = {
  items: [],
  totalItems: 0,
  totalAmount: 0,
  addToCart: vi.fn(),
  removeFromCart: vi.fn(),
  updateQuantity: vi.fn(),
  clearCart: vi.fn(),
};

const filledCart = {
  items: [
    { product: mockProduct1, quantity: 2 },
    { product: mockProduct2, quantity: 1 },
  ],
  totalItems: 3,
  totalAmount: 4500,
  addToCart: vi.fn(),
  removeFromCart: vi.fn(),
  updateQuantity: vi.fn(),
  clearCart: vi.fn(),
};

const renderCheckoutPage = () => {
  return render(
    <MemoryRouter initialEntries={['/checkout']}>
      <Routes>
        <Route path="/login" element={<div>Login Page</div>} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/order-success/:orderId" element={<div>Order Success Page</div>} />
      </Routes>
    </MemoryRouter>
  );
};

describe('CheckoutPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows the empty cart state when there are no items', () => {
    mockUseCart.mockReturnValue(emptyCart);

    renderCheckoutPage();

    expect(screen.getByRole('heading', { name: 'Your cart is empty' })).toBeInTheDocument();
    expect(screen.getByText(/Add some products before checking out\./i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Continue Shopping' })).toHaveAttribute('href', '/');
  });

  it('renders the order summary with the correct total', () => {
    mockUseCart.mockReturnValue(filledCart);

    renderCheckoutPage();

    expect(screen.getByRole('heading', { name: 'Checkout' })).toBeInTheDocument();
    expect(screen.getByText('Notebook')).toBeInTheDocument();
    expect(screen.getByText('Pen')).toBeInTheDocument();
    expect(screen.getByText('₹40.00')).toBeInTheDocument();
    expect(screen.getByText('₹5.00')).toBeInTheDocument();
    expect(screen.getByText('₹45.00')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Order Summary' })).toBeInTheDocument();
  });

  it('redirects to login when placing an order without a token', () => {
    mockUseCart.mockReturnValue(filledCart);

    renderCheckoutPage();

    fireEvent.click(screen.getByRole('button', { name: 'Place Order' }));

    expect(screen.getByText('Login Page')).toBeInTheDocument();
    expect(mockCreateOrder).not.toHaveBeenCalled();
  });

  it('places the order and navigates to the success page when logged in', async () => {
    mockUseCart.mockReturnValue(filledCart);
    localStorageMock.getItem.mockReturnValue('test-token');
    mockCreateOrder.mockResolvedValue({
      id: 7,
      user_id: 1,
      status: 'pending',
      total_amount: 4500,
      items: [],
      created_at: '2026-01-01T00:00:00Z',
    });

    renderCheckoutPage();

    fireEvent.click(screen.getByRole('button', { name: 'Place Order' }));

    await waitFor(() => {
      expect(mockCreateOrder).toHaveBeenCalledWith(
        {
          items: [
            { product_id: 1, quantity: 2 },
            { product_id: 2, quantity: 1 },
          ],
        },
        'test-token',
      );
    });

    expect(filledCart.clearCart).toHaveBeenCalled();
    expect(await screen.findByText('Order Success Page')).toBeInTheDocument();
  });

  it('shows an error message when placing the order fails', async () => {
    mockUseCart.mockReturnValue(filledCart);
    localStorageMock.getItem.mockReturnValue('test-token');
    mockCreateOrder.mockRejectedValue(new Error('Order could not be created'));

    renderCheckoutPage();

    fireEvent.click(screen.getByRole('button', { name: 'Place Order' }));

    expect(await screen.findByText('Order could not be created')).toBeInTheDocument();
  });
});
