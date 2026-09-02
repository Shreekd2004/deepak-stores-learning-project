import { Link, useNavigate } from 'react-router-dom'

import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/useCart'

function Navbar() {
  const navigate = useNavigate()

  const { user, logout } = useAuth()
  const { totalItems } = useCart()

  function handleLogout() {
    logout()
    navigate('/')
  }

  return (
    <header className="border-b bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        <Link
          to="/"
          className="text-2xl font-bold text-blue-600"
        >
          Deepak Stores
        </Link>

        <nav className="flex items-center gap-6">
          {!user || user.role === 'customer' ? (
            <>
              <Link
                to="/"
                className="font-medium hover:text-blue-600"
              >
                Home
              </Link>
              <Link
                to="/catalogue"
                className="font-medium hover:text-blue-600"
              >
                Shop
              </Link>
              <Link
                to="/services"
                className="font-medium hover:text-blue-600"
              >
                Services
              </Link>
              <Link
                to="/enquiries"
                className="font-medium hover:text-blue-600"
              >
                Enquiries
              </Link>
              <Link
                to="/cart"
                className="font-medium text-blue-600"
              >
                Cart ({totalItems})
              </Link>
            </>
          ) : null}

          {user ? (
            <>
              <span className="hidden text-sm text-gray-600 sm:block">
                Hi, {user.full_name}
              </span>

              {user.role === 'customer' ? (
                <>
                  <Link
                    to="/my-orders"
                    className="font-medium hover:text-blue-600"
                  >
                    My Orders
                  </Link>
                  <Link
                    to="/my-service-requests"
                    className="font-medium hover:text-blue-600"
                  >
                    My Requests
                  </Link>
                  <Link
                    to="/my-enquiries"
                    className="font-medium hover:text-blue-600"
                  >
                    My Enquiries
                  </Link>
                </>
              ) : null}

              {user.role === 'admin' || user.role === 'staff' ? (
                <>
                  <Link
                    to="/dashboard"
                    className="font-medium hover:text-blue-600"
                  >
                    Dashboard
                  </Link>
                  <Link
                    to="/dashboard/service-requests"
                    className="font-medium hover:text-blue-600"
                  >
                    Service Requests
                  </Link>
                  <Link
                    to="/dashboard/enquiries"
                    className="font-medium hover:text-blue-600"
                  >
                    Enquiries Inbox
                  </Link>
                  <Link
                    to="/dashboard/notifications"
                    className="font-medium hover:text-blue-600"
                  >
                    Notifications
                  </Link>
                </>
              ) : null}

              {user.role === 'admin' ? (
                <>
                  <Link
                    to="/admin/products"
                    className="font-medium hover:text-blue-600"
                  >
                    Products
                  </Link>
                  <Link
                    to="/admin/categories"
                    className="font-medium hover:text-blue-600"
                  >
                    Categories
                  </Link>
                  <Link
                    to="/admin/services"
                    className="font-medium hover:text-blue-600"
                  >
                    Manage Services
                  </Link>
                  <Link
                    to="/admin/users"
                    className="font-medium hover:text-blue-600"
                  >
                    Manage Users
                  </Link>
                  <Link
                    to="/admin/audit-logs"
                    className="font-medium hover:text-blue-600"
                  >
                    Audit Logs
                  </Link>
                </>
              ) : null}

              <button
                type="button"
                onClick={handleLogout}
                className="rounded-lg bg-red-600 px-4 py-2 font-medium text-white hover:bg-red-700"
              >
                Logout
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700"
            >
              Login
            </Link>
          )}
        </nav>
      </div>
    </header>
  )
}

export default Navbar