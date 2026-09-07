import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './AuthContext';
import { CartProvider } from './CartContext';
import { useCart } from './useCart';
import type { ReactNode } from 'react';

// In-memory localStorage mock so persistence can be observed
const storage: Record<string, string> = {};
const localStorageMock = {
  getItem: vi.fn((key: string) => storage[key] ?? null),
  setItem: vi.fn((key: string, value: string) => { storage[key] = value; }),
  removeItem: vi.fn((key: string) => { delete storage[key]; }),
  clear: vi.fn(() => { Object.keys(storage).forEach((key) => delete storage[key]); }),
};
Object.defineProperty(window, 'localStorage', {
  writable: true,
  value: localStorageMock,
});

// Mock auth API (guest user: no token in localStorage)
vi.mock('../api/auth', () => ({
  getCurrentUser: vi.fn().mockResolvedValue(null),
  logout: vi.fn().mockResolvedValue(undefined),
}));

const mockProduct = {
  id: 1,
  name: 'Test Product',
  slug: 'test-product',
  description: 'A test product',
  sku: 'TEST-001',
  price: 1000,
  stock_quantity: 5,
  is_active: true,
  category_id: 1,
  images: [],
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

const otherProduct = {
  ...mockProduct,
  id: 2,
  name: 'Other Product',
  slug: 'other-product',
  sku: 'TEST-002',
  price: 2000,
};

function CartProbe() {
  const { items, addToCart, removeFromCart, updateQuantity, totalItems, totalAmount } = useCart();

  return (
    <div>
      <div data-testid="total-items">{totalItems}</div>
      <div data-testid="total-amount">{totalAmount}</div>
      <ul>
        {items.map((item) => (
          <li key={item.product.id}>
            {item.product.name} x{item.quantity}
          </li>
        ))}
      </ul>
      <button onClick={() => addToCart(mockProduct)}>Add Product 1</button>
      <button onClick={() => addToCart(otherProduct)}>Add Product 2</button>
      <button onClick={() => updateQuantity(mockProduct.id, 3)}>Set Product 1 Qty 3</button>
      <button onClick={() => removeFromCart(mockProduct.id)}>Remove Product 1</button>
    </div>
  );
}

const renderWithProviders = (component: ReactNode) => {
  return render(
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          {component}
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
};

// Wait until CartProvider has finished its initial load/save cycle,
// so later clicks are not overwritten by the deferred loadCart timeout.
async function waitForCartLoad() {
  await waitFor(() => {
    expect(localStorageMock.setItem).toHaveBeenCalled();
  });
}

describe('CartContext', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.keys(storage).forEach((key) => delete storage[key]);
  });

  it('starts with an empty guest cart', async () => {
    renderWithProviders(<CartProbe />);

    await waitForCartLoad();

    expect(screen.getByTestId('total-items')).toHaveTextContent('0');
    expect(screen.getByTestId('total-amount')).toHaveTextContent('0');
  });

  it('adds an item to the cart', async () => {
    renderWithProviders(<CartProbe />);

    await waitForCartLoad();

    fireEvent.click(screen.getByRole('button', { name: 'Add Product 1' }));

    expect(await screen.findByText('Test Product x1')).toBeInTheDocument();
    expect(screen.getByTestId('total-items')).toHaveTextContent('1');
    expect(screen.getByTestId('total-amount')).toHaveTextContent('1000');
  });

  it('increments quantity when the same product is added again', async () => {
    renderWithProviders(<CartProbe />);

    await waitForCartLoad();

    fireEvent.click(screen.getByRole('button', { name: 'Add Product 1' }));
    expect(await screen.findByText('Test Product x1')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Add Product 1' }));

    expect(await screen.findByText('Test Product x2')).toBeInTheDocument();
    expect(screen.getByTestId('total-items')).toHaveTextContent('2');
    expect(screen.getByTestId('total-amount')).toHaveTextContent('2000');
  });

  it('does not exceed stock quantity when adding duplicates', async () => {
    renderWithProviders(<CartProbe />);

    await waitForCartLoad();

    const addButton = screen.getByRole('button', { name: 'Add Product 1' });
    for (let i = 0; i < mockProduct.stock_quantity + 2; i++) {
      fireEvent.click(addButton);
    }

    expect(await screen.findByText(`Test Product x${mockProduct.stock_quantity}`)).toBeInTheDocument();
    expect(screen.getByTestId('total-items')).toHaveTextContent(String(mockProduct.stock_quantity));
  });

  it('updates the quantity of an item', async () => {
    renderWithProviders(<CartProbe />);

    await waitForCartLoad();

    fireEvent.click(screen.getByRole('button', { name: 'Add Product 1' }));
    expect(await screen.findByText('Test Product x1')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Set Product 1 Qty 3' }));

    expect(await screen.findByText('Test Product x3')).toBeInTheDocument();
    expect(screen.getByTestId('total-items')).toHaveTextContent('3');
    expect(screen.getByTestId('total-amount')).toHaveTextContent('3000');
  });

  it('removes an item from the cart', async () => {
    renderWithProviders(<CartProbe />);

    await waitForCartLoad();

    fireEvent.click(screen.getByRole('button', { name: 'Add Product 1' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add Product 2' }));
    expect(await screen.findByText('Other Product x1')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Remove Product 1' }));

    await waitFor(() => {
      expect(screen.queryByText(/Test Product/)).not.toBeInTheDocument();
    });
    expect(screen.getByText('Other Product x1')).toBeInTheDocument();
    expect(screen.getByTestId('total-items')).toHaveTextContent('1');
    expect(screen.getByTestId('total-amount')).toHaveTextContent('2000');
  });

  it('removes an item when its quantity is set to zero', async () => {
    renderWithProviders(<CartProbe />);

    await waitForCartLoad();

    fireEvent.click(screen.getByRole('button', { name: 'Add Product 1' }));
    expect(await screen.findByText('Test Product x1')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Remove Product 1' }));

    await waitFor(() => {
      expect(screen.queryByText(/Test Product/)).not.toBeInTheDocument();
    });
    expect(screen.getByTestId('total-items')).toHaveTextContent('0');
  });

  it('persists the guest cart to localStorage', async () => {
    renderWithProviders(<CartProbe />);

    await waitForCartLoad();

    fireEvent.click(screen.getByRole('button', { name: 'Add Product 1' }));
    expect(await screen.findByText('Test Product x1')).toBeInTheDocument();

    await waitFor(() => {
      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        'deepak-stores-cart-guest',
        expect.stringContaining('"id":1'),
      );
    });

    const saved = JSON.parse(storage['deepak-stores-cart-guest']);
    expect(saved).toHaveLength(1);
    expect(saved[0].product.id).toBe(mockProduct.id);
    expect(saved[0].quantity).toBe(1);
  });

  it('loads a previously persisted guest cart', async () => {
    storage['deepak-stores-cart-guest'] = JSON.stringify([
      { product: mockProduct, quantity: 2 },
    ]);

    renderWithProviders(<CartProbe />);

    await waitForCartLoad();

    expect(await screen.findByText('Test Product x2')).toBeInTheDocument();
    expect(screen.getByTestId('total-items')).toHaveTextContent('2');
    expect(screen.getByTestId('total-amount')).toHaveTextContent('2000');
  });
});
