import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { CartProvider } from '../context/CartContext';
import EnquiryPage from '../pages/EnquiryPage';
import { createEnquiry } from '../api/enquiries';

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

// Mock APIs (Navbar/AuthProvider may touch auth API; page touches enquiries API)
vi.mock('../api/auth', () => ({
  getCurrentUser: vi.fn().mockResolvedValue(null),
  logout: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('../api/enquiries', () => ({
  createEnquiry: vi.fn(),
}));

const mockCreateEnquiry = vi.mocked(createEnquiry);

const renderEnquiryPage = () => {
  return render(
    <MemoryRouter initialEntries={['/enquiry']}>
      <AuthProvider>
        <CartProvider>
          <EnquiryPage />
        </CartProvider>
      </AuthProvider>
    </MemoryRouter>
  );
};

const fillRequiredFields = () => {
  fireEvent.change(screen.getByLabelText(/Your Name/i), {
    target: { value: 'John Doe' },
  });
  fireEvent.change(screen.getByLabelText(/Phone Number/i), {
    target: { value: '9876543210' },
  });
  fireEvent.change(screen.getByLabelText(/Preferred Contact Time/i), {
    target: { value: 'Weekday evenings' },
  });
  fireEvent.change(screen.getByLabelText(/Message/i), {
    target: { value: 'I need a mobile recharge.' },
  });
};

describe('EnquiryPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the enquiry form with service type choices', async () => {
    renderEnquiryPage();

    expect(await screen.findByRole('heading', { name: 'Contact Our Staff' })).toBeInTheDocument();

    const select = screen.getByLabelText(/Service/i);
    expect(select).toBeInTheDocument();

    expect(screen.getByRole('option', { name: 'Mobile Recharge' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Bank Account Opening Assistance' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Life Insurance Policy Assistance' })).toBeInTheDocument();

    expect(screen.getByLabelText(/Your Name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Phone Number/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Submit Enquiry' })).toBeInTheDocument();
  });

  it('renders a hidden honeypot field named "website"', async () => {
    renderEnquiryPage();

    await screen.findByRole('heading', { name: 'Contact Our Staff' });

    const honeypot = document.querySelector('input[name="website"]');

    expect(honeypot).not.toBeNull();
    expect(honeypot).toHaveAttribute('aria-hidden', 'true');
    expect(honeypot).toHaveAttribute('tabindex', '-1');
    expect(honeypot).toHaveStyle({ position: 'absolute', left: '-9999px' });
  });

  it('shows a validation error when submitting without consent', async () => {
    renderEnquiryPage();

    await screen.findByRole('heading', { name: 'Contact Our Staff' });

    fillRequiredFields();

    fireEvent.click(screen.getByRole('button', { name: 'Submit Enquiry' }));

    expect(
      await screen.findByText(/Please give consent so that our staff can contact you\./i),
    ).toBeInTheDocument();
    expect(mockCreateEnquiry).not.toHaveBeenCalled();
  });

  it('submits the enquiry and shows the success state', async () => {
    mockCreateEnquiry.mockResolvedValue({
      id: 42,
      service_type: 'mobile_recharge',
      customer_id: null,
      name: 'John Doe',
      phone: '9876543210',
      message: 'I need a mobile recharge.',
      preferred_contact_time: 'Weekday evenings',
      consent_at: '2026-01-01T00:00:00Z',
      status: 'new',
      assigned_staff_id: null,
      internal_notes: null,
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    });

    renderEnquiryPage();

    await screen.findByRole('heading', { name: 'Contact Our Staff' });

    fillRequiredFields();

    fireEvent.click(
      screen.getByRole('checkbox', {
        name: /I consent to Deepak Stores staff contacting me/i,
      }),
    );

    fireEvent.click(screen.getByRole('button', { name: 'Submit Enquiry' }));

    await waitFor(() => {
      expect(mockCreateEnquiry).toHaveBeenCalledWith(
        {
          service_type: 'mobile_recharge',
          name: 'John Doe',
          phone: '9876543210',
          message: 'I need a mobile recharge.',
          preferred_contact_time: 'Weekday evenings',
          consent: true,
        },
        undefined,
      );
    });

    expect(
      await screen.findByRole('heading', { name: 'Enquiry submitted' }),
    ).toBeInTheDocument();
  });
});
