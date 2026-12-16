import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import LoginPage from '../pages/LoginPage';
import { login, getCurrentUser, resendVerification } from '../api/auth';
import { ApiError } from '../api/client';
import type { User } from '../api/types';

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

// Mock auth API
vi.mock('../api/auth', () => ({
  login: vi.fn(),
  getCurrentUser: vi.fn(),
  resendVerification: vi.fn(),
}));

const mockLogin = vi.mocked(login);
const mockGetCurrentUser = vi.mocked(getCurrentUser);
const mockResendVerification = vi.mocked(resendVerification);

const mockUser: User = {
  id: 1,
  email: 'user@example.com',
  full_name: 'Test User',
  phone: '+919876543210',
  role: 'customer',
  is_active: true,
  email_verified_at: '2026-01-01T00:00:00Z',
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

const renderLoginPage = () => {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<div>Home Page</div>} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/verify-email" element={<div>Verify Email Page</div>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );
};

describe('LoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the login form', async () => {
    renderLoginPage();

    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    expect(screen.getByLabelText(/Email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Login' })).toBeInTheDocument();
  });

  it('calls the login API and navigates home on success', async () => {
    mockLogin.mockResolvedValue({
      access_token: 'test-token',
      token_type: 'bearer',
    });
    mockGetCurrentUser.mockResolvedValue(mockUser);

    renderLoginPage();

    fireEvent.change(screen.getByLabelText(/Email/i), {
      target: { value: 'user@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/Password/i), {
      target: { value: 'secret123' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Login' }));

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith({
        email: 'user@example.com',
        password: 'secret123',
      });
    });

    expect(mockGetCurrentUser).toHaveBeenCalledWith('test-token');
    expect(await screen.findByText('Home Page')).toBeInTheDocument();
    expect(localStorageMock.setItem).toHaveBeenCalledWith('deepak-stores-token', 'test-token');
  });

  it('shows an error message when login fails', async () => {
    mockLogin.mockRejectedValue(new Error('Invalid email or password'));

    renderLoginPage();

    fireEvent.change(screen.getByLabelText(/Email/i), {
      target: { value: 'user@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/Password/i), {
      target: { value: 'wrong-password' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Login' }));

    expect(await screen.findByText('Invalid email or password')).toBeInTheDocument();
    expect(screen.queryByText('Home Page')).not.toBeInTheDocument();
  });

  it('redirects unverified users without automatically resending an OTP', async () => {
    mockLogin.mockRejectedValue(
      new ApiError('Please verify your email before signing in', 403),
    );

    renderLoginPage();
    fireEvent.change(screen.getByLabelText(/Email/i), {
      target: { value: 'user@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/Password/i), {
      target: { value: 'secret123' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Login' }));

    expect(await screen.findByText('Verify Email Page')).toBeInTheDocument();
    expect(mockResendVerification).not.toHaveBeenCalled();
  });
});
