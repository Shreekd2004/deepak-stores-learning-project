import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { PrivateRoute } from './PrivateRoute';
import { useAuth } from '../context/AuthContext';
import type { User } from '../api/types';

// Mock AuthContext so we can control useAuth directly
vi.mock('../context/AuthContext', () => ({
  useAuth: vi.fn(),
}));

const mockUseAuth = vi.mocked(useAuth);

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

const customerUser: User = {
  ...adminUser,
  id: 2,
  email: 'customer@example.com',
  role: 'customer',
};

const renderProtected = () => {
  return render(
    <MemoryRouter initialEntries={['/protected']}>
      <Routes>
        <Route path="/" element={<div>Home Page</div>} />
        <Route path="/login" element={<div>Login Page</div>} />
        <Route element={<PrivateRoute allowedRoles={['admin']} />}>
          <Route path="/protected" element={<div>Protected Content</div>} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
};

describe('PrivateRoute', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('redirects unauthenticated users to /login', () => {
    mockUseAuth.mockReturnValue({
      user: null,
      token: null,
      loading: false,
      login: vi.fn(),
      logout: vi.fn(),
    });

    renderProtected();

    expect(screen.getByText('Login Page')).toBeInTheDocument();
    expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
  });

  it('redirects users without the required role to home', () => {
    mockUseAuth.mockReturnValue({
      user: customerUser,
      token: 'token',
      loading: false,
      login: vi.fn(),
      logout: vi.fn(),
    });

    renderProtected();

    expect(screen.getByText('Home Page')).toBeInTheDocument();
    expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
  });

  it('renders child content when the user has the required role', () => {
    mockUseAuth.mockReturnValue({
      user: adminUser,
      token: 'token',
      loading: false,
      login: vi.fn(),
      logout: vi.fn(),
    });

    renderProtected();

    expect(screen.getByText('Protected Content')).toBeInTheDocument();
  });

  it('renders a loading spinner while auth state is resolving', () => {
    mockUseAuth.mockReturnValue({
      user: null,
      token: null,
      loading: true,
      login: vi.fn(),
      logout: vi.fn(),
    });

    const { container } = renderProtected();

    expect(container.querySelector('.animate-spin')).not.toBeNull();
    expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
    expect(screen.queryByText('Login Page')).not.toBeInTheDocument();
  });
});
