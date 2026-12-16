import { BrowserRouter, Route, Routes } from 'react-router-dom'

import { PrivateRoute } from './components/PrivateRoute'
import { StoreShell } from './components/StoreShell'
import { Toaster } from './components/ui/sonner'
import AdminCategoriesPage from './pages/AdminCategoriesPage'
import AdminProductsPage from './pages/AdminProductsPage'
import AdminServicesPage from './pages/AdminServicesPage'
import AdminUsersPage from './pages/AdminUsersPage'
import AuditLogsPage from './pages/AuditLogsPage'
import CartPage from './pages/CartPage'
import CataloguePage from './pages/CataloguePage'
import CategoryPage from './pages/CategoryPage'
import ChangePasswordPage from './pages/ChangePasswordPage'
import CheckoutPage from './pages/CheckoutPage'
import DashboardPage from './pages/DashboardPage'
import EnquiriesDashboardPage from './pages/EnquiriesDashboardPage'
import EnquiryPage from './pages/EnquiryPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import MyEnquiriesPage from './pages/MyEnquiriesPage'
import MyOrdersPage from './pages/MyOrdersPage'
import MyServiceRequestsPage from './pages/MyServiceRequestsPage'
import NotFoundPage from './pages/NotFoundPage'
import NotificationsDashboardPage from './pages/NotificationsDashboardPage'
import OrderSuccessPage from './pages/OrderSuccessPage'
import ProductDetailsPage from './pages/ProductDetailsPage'
import RegisterPage from './pages/RegisterPage'
import ResetPasswordPage from './pages/ResetPasswordPage'
import ServiceDetailsPage from './pages/ServiceDetailsPage'
import ServiceRequestPage from './pages/ServiceRequestPage'
import ServiceRequestSuccessPage from './pages/ServiceRequestSuccessPage'
import ServiceRequestsDashboardPage from './pages/ServiceRequestsDashboardPage'
import ServicesPage from './pages/ServicesPage'
import VerifyEmailPage from './pages/VerifyEmailPage'

function App() {
  return (
    <BrowserRouter>
      <StoreShell>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/catalogue" element={<CataloguePage />} />
          <Route path="/shop" element={<CataloguePage />} />
          <Route path="/products" element={<CataloguePage />} />

          <Route path="/services" element={<ServicesPage />} />
          <Route path="/enquiries" element={<EnquiryPage />} />

          <Route
            path="/services/request-success/:requestId"
            element={<ServiceRequestSuccessPage />}
          />
          <Route
            path="/services/:slug/request"
            element={<ServiceRequestPage />}
          />
          <Route path="/services/:slug" element={<ServiceDetailsPage />} />

          <Route path="/categories/:categoryId" element={<CategoryPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />

          <Route
            path="/products/:productId"
            element={<ProductDetailsPage />}
          />

          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />

          <Route
            element={
              <PrivateRoute allowedRoles={['customer', 'admin', 'staff']} />
            }
          >
            <Route path="/change-password" element={<ChangePasswordPage />} />
            <Route path="/my-orders" element={<MyOrdersPage />} />
            <Route
              path="/my-service-requests"
              element={<MyServiceRequestsPage />}
            />
            <Route path="/my-enquiries" element={<MyEnquiriesPage />} />
          </Route>

          <Route element={<PrivateRoute allowedRoles={['admin', 'staff']} />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route
              path="/dashboard/service-requests"
              element={<ServiceRequestsDashboardPage />}
            />
            <Route
              path="/dashboard/enquiries"
              element={<EnquiriesDashboardPage />}
            />
            <Route
              path="/dashboard/notifications"
              element={<NotificationsDashboardPage />}
            />
            <Route path="/dashboard/audit-logs" element={<AuditLogsPage />} />
          </Route>

          <Route element={<PrivateRoute allowedRoles={['admin']} />}>
            <Route path="/admin/products" element={<AdminProductsPage />} />
            <Route
              path="/admin/categories"
              element={<AdminCategoriesPage />}
            />
            <Route path="/admin/services" element={<AdminServicesPage />} />
            <Route path="/admin/users" element={<AdminUsersPage />} />
            <Route path="/admin/audit-logs" element={<AuditLogsPage />} />
          </Route>

          <Route
            path="/order-success/:orderId"
            element={<OrderSuccessPage />}
          />

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </StoreShell>
      <Toaster position="top-right" closeButton richColors />
    </BrowserRouter>
  )
}

export default App
