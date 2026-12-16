import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import DashboardPage from './DashboardPage';
import { useAuth } from '../context/AuthContext';
import { getDashboardStats } from '../api/admin';
import type { User } from '../api/types';
import '../api/orders';

// Mock AuthContext so we can control useAuth directly
vi.mock('../context/AuthContext', () => ({
  useAuth: vi.fn(),
}));

// Navbar uses useCart
vi.mock('../context/useCart', () => ({
  useCart: () => ({ totalItems: 0 }),
}));

vi.mock('../api/admin', () => ({
  getDashboardStats: vi.fn(),
}));

vi.mock('../api/orders', () => ({
  getAllOrdersForStaff: vi.fn().mockResolvedValue([]),
  updateOrderStatus: vi.fn(),
}));

const mockUseAuth = vi.mocked(useAuth);
const mockGetDashboardStats = vi.mocked(getDashboardStats);

const adminUser: User = {
  id: 1,
  email: 'admin@example.com',
  full_name: 'Admin User',
  phone: null,
  role: 'admin',
  is_active: true,
  email_verified_at: '2026-01-01T00:00:00Z',
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

const stats = {
  pending_orders: 3,
  pending_service_requests: 2,
  new_enquiries: 5,
  low_stock_products: 4,
  low_stock_threshold: 10,
};

const renderDashboard = () => {
  return render(
    <MemoryRouter initialEntries={['/dashboard']}>
      <DashboardPage />
    </MemoryRouter>
  );
};

describe('DashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mockUseAuth.mockReturnValue({
      user: adminUser,
      token: 'test-token',
      loading: false,
      login: vi.fn(),
      logout: vi.fn(),
    });
  });

  it('renders all four stat cards with values from the stats API', async () => {
    mockGetDashboardStats.mockResolvedValue(stats);

    renderDashboard();

    expect(await screen.findByText('Pending Orders')).toBeInTheDocument();
    expect(screen.getByText('Pending Service Requests')).toBeInTheDocument();
    expect(screen.getByText('New Enquiries')).toBeInTheDocument();
    expect(screen.getByText('Low Stock Products')).toBeInTheDocument();

    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();

    expect(mockGetDashboardStats).toHaveBeenCalledWith('test-token');
  });

  it('shows an error message when the stats request fails', async () => {
    mockGetDashboardStats.mockRejectedValue(new Error('Unable to load dashboard stats'));

    renderDashboard();

    expect(
      await screen.findByText('Unable to load dashboard stats'),
    ).toBeInTheDocument();

    expect(screen.queryByText('Pending Orders')).not.toBeInTheDocument();
  });
});
