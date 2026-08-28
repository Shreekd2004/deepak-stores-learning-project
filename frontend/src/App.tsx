import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from 'react-router-dom'

import CartPage from './pages/CartPage'
import CataloguePage from './pages/CataloguePage'
import CategoryPage from './pages/CategoryPage'
import CheckoutPage from './pages/CheckoutPage'
import DashboardPage from './pages/DashboardPage'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import OrderSuccessPage from './pages/OrderSuccessPage'
import ProductDetailsPage from './pages/ProductDetailsPage'
import ServiceDetailsPage from './pages/ServiceDetailsPage'
import ServicesPage from './pages/ServicesPage'
import ServiceRequestPage from './pages/ServiceRequestPage'
import ServiceRequestSuccessPage from './pages/ServiceRequestSuccessPage'
import ServiceRequestsPage from './pages/ServiceRequestsPage'
import ServiceRequestsDashboardPage from './pages/ServiceRequestsDashboardPage'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/catalogue" element={<CataloguePage />} />

        <Route
          path="/services"
          element={<ServicesPage />}
        />

        <Route
          path="/service-requests"
          element={<ServiceRequestsPage />}
        />

        <Route
          path="/services/request-success/:requestId"
          element={<ServiceRequestSuccessPage />}
        />

        <Route
          path="/services/:slug/request"
          element={<ServiceRequestPage />}
        />

        <Route
          path="/services/:slug"
          element={<ServiceDetailsPage />}
        />

        <Route path="/categories/:categoryId" element={<CategoryPage />} />
        <Route path="/login" element={<LoginPage />} />

        <Route
          path="/products/:productId"
          element={<ProductDetailsPage />}
        />

        <Route
          path="/cart"
          element={<CartPage />}
        />

        <Route
          path="/checkout"
          element={<CheckoutPage />}
        />

        <Route
          path="/dashboard"
          element={<DashboardPage />}
        />

        <Route
          path="/dashboard/service-requests"
          element={<ServiceRequestsDashboardPage />}
        />

        <Route
          path="/order-success/:orderId"
          element={<OrderSuccessPage />}
        />

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />
      </Routes>
    </BrowserRouter>
  )
}

export default App