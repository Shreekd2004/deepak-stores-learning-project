import { Link, useNavigate } from 'react-router-dom'

import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'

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
          <Link
            to="/"
            className="font-medium hover:text-blue-600"
          >
            Home
          </Link>
          <Link
            to="/services"
            className="font-medium hover:text-blue-600"
          >
            Services
          </Link>
          <Link
            to="/cart"
            className="font-medium text-blue-600"
          >
            Cart ({totalItems})
          </Link>

          {user ? (
            <>
              <span className="hidden text-sm text-gray-600 sm:block">
                Hi, {user.full_name}
              </span>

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