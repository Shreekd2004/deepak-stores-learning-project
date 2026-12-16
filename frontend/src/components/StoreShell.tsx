import {
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  ShoppingBag,
  UserRound,
  X,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'

import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/useCart'
import { Button } from './ui/button'

const publicLinks = [
  { to: '/', label: 'Home' },
  { to: '/catalogue', label: 'Shop' },
  { to: '/services', label: 'Services' },
  { to: '/enquiries', label: 'Enquiries' },
] as const

export function StoreShell({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const { user, loading, logout } = useAuth()
  const { totalItems } = useCart()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  function handleSignOut() {
    logout()
    setMobileMenuOpen(false)
    navigate('/')
  }

  return (
    <div className="shop-app">
      <div className="shop-topline">
        <div className="shop-container shop-topline-inner">
          <span>Local essentials, ready for shop pickup</span>
          <span className="shop-topline-note">
            Pay at the counter · No online payment
          </span>
        </div>
      </div>

      <header className="shop-header">
        <div className="shop-container shop-header-inner">
          <Link to="/" className="shop-wordmark" aria-label="Deepak Stores home">
            <span className="shop-wordmark-mark" aria-hidden="true">
              D
            </span>
            <span>
              Deepak <strong>Stores</strong>
            </span>
          </Link>

          <nav className="shop-desktop-nav" aria-label="Main navigation">
            {publicLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  isActive ? 'shop-nav-link shop-nav-link-active' : 'shop-nav-link'
                }
              >
                {item.label}
              </NavLink>
            ))}

            {user && user.role !== 'customer' ? (
              <NavLink
                to="/dashboard"
                className={({ isActive }) =>
                  isActive ? 'shop-nav-link shop-nav-link-active' : 'shop-nav-link'
                }
              >
                Operations
              </NavLink>
            ) : null}

            {user?.role === 'admin' ? (
              <NavLink
                to="/admin/products"
                className={({ isActive }) =>
                  isActive ? 'shop-nav-link shop-nav-link-active' : 'shop-nav-link'
                }
              >
                Manage
              </NavLink>
            ) : null}
          </nav>

          <div className="shop-header-actions">
            <Button
              asChild
              variant="outline"
              size="sm"
              className="shop-cart-button"
            >
              <Link to="/cart" aria-label={`Cart, ${totalItems} items`}>
                <ShoppingBag aria-hidden="true" />
                <span>Cart</span>
                <span className="shop-cart-count">{totalItems}</span>
              </Link>
            </Button>

            {!loading && user ? (
              <div className="shop-account-actions">
                <Button
                  asChild
                  variant="ghost"
                  size="sm"
                  className="shop-account-link"
                >
                  <Link
                    to={user.role === 'customer' ? '/my-orders' : '/dashboard'}
                  >
                    {user.role === 'customer' ? (
                      <UserRound aria-hidden="true" />
                    ) : (
                      <LayoutDashboard aria-hidden="true" />
                    )}
                    <span>{user.full_name.split(' ')[0] || 'Account'}</span>
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="ghost"
                  size="sm"
                  className="shop-account-link"
                >
                  <Link to="/change-password">
                    <KeyRound aria-hidden="true" />
                    <span>Password</span>
                  </Link>
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleSignOut}
                  aria-label="Sign out"
                  title="Sign out"
                >
                  <LogOut aria-hidden="true" />
                </Button>
              </div>
            ) : !loading ? (
              <Button asChild size="sm" className="shop-signin-button">
                <Link to="/login">Sign in</Link>
              </Button>
            ) : (
              <span className="shop-header-skeleton" aria-hidden="true" />
            )}

            <Button
              variant="ghost"
              size="icon"
              className="shop-menu-toggle"
              onClick={() => setMobileMenuOpen((open) => !open)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              title={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            >
              {mobileMenuOpen ? (
                <X aria-hidden="true" />
              ) : (
                <Menu aria-hidden="true" />
              )}
            </Button>
          </div>
        </div>

        {mobileMenuOpen ? (
          <nav className="shop-mobile-nav" aria-label="Mobile navigation">
            {publicLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="shop-mobile-link"
                onClick={() => setMobileMenuOpen(false)}
              >
                {item.label}
              </Link>
            ))}

            {user ? (
              <>
                <Link
                  to="/my-orders"
                  className="shop-mobile-link"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  My orders
                </Link>
                <Link
                  to="/my-service-requests"
                  className="shop-mobile-link"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  My requests
                </Link>
                <Link
                  to="/my-enquiries"
                  className="shop-mobile-link"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  My enquiries
                </Link>
                {user.role !== 'customer' ? (
                  <Link
                    to="/dashboard"
                    className="shop-mobile-link"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Operations
                  </Link>
                ) : null}
                {user.role === 'admin' ? (
                  <Link
                    to="/admin/products"
                    className="shop-mobile-link"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Manage catalogue
                  </Link>
                ) : null}
                <Link
                  to="/change-password"
                  className="shop-mobile-link"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Change password
                </Link>
                <Button
                  variant="outline"
                  onClick={handleSignOut}
                  className="shop-mobile-signout"
                >
                  Sign out
                </Button>
              </>
            ) : !loading ? (
              <Link
                to="/login"
                className="shop-mobile-link"
                onClick={() => setMobileMenuOpen(false)}
              >
                Sign in
              </Link>
            ) : null}
          </nav>
        ) : null}
      </header>

      <main className="shop-main">{children}</main>

      <footer className="shop-footer">
        <div className="shop-container shop-footer-inner">
          <div>
            <Link to="/" className="shop-footer-name">
              Deepak Stores
            </Link>
            <p>Everyday shop essentials and custom services.</p>
          </div>
          <nav className="shop-footer-nav" aria-label="Footer navigation">
            <Link to="/catalogue">Shop</Link>
            <Link to="/services">Services</Link>
            <Link to="/enquiries">Contact staff</Link>
          </nav>
          <p className="shop-footer-note">
            Orders are collected and paid for at the shop.
          </p>
        </div>
      </footer>
    </div>
  )
}
