import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { createOrder } from '../api/orders'
import { useCart } from '../context/CartContext'

import Navbar from '../components/Navbar'


function CheckoutPage() {
  const navigate = useNavigate()

  const {
    items,
    totalItems,
    totalAmount,
    clearCart,
  } = useCart()

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const token = localStorage.getItem('deepak-stores-token')

  async function handlePlaceOrder() {
    if (!token) {
      navigate('/login', {
        state: {
          from: '/checkout',
        },
      })

      return
    }

    if (items.length === 0) {
      return
    }

    try {
      setLoading(true)
      setError('')

      const order = await createOrder(
        {
          items: items.map((item) => ({
            product_id: item.product.id,
            quantity: item.quantity,
          })),
        },
        token,
      )

      clearCart()

      navigate(`/order-success/${order.id}`, {
        replace: true,
      })
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to place order',
      )
    } finally {
      setLoading(false)
    }
  }

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 text-gray-900">
        {/* Navbar */}
        <Navbar />

        <main className="mx-auto max-w-2xl px-6 py-16">
          <div className="rounded-xl border bg-white p-12 text-center shadow-sm">
            <div className="text-5xl">🛒</div>

            <h1 className="mt-5 text-2xl font-bold">
              Your cart is empty
            </h1>

            <p className="mt-2 text-gray-500">
              Add some products before checking out.
            </p>

            <Link
              to="/"
              className="mt-6 inline-block rounded-lg bg-gray-900 px-6 py-3 font-semibold text-white hover:bg-gray-800"
            >
              Continue Shopping
            </Link>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      {/* Navbar */}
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
              to="/cart"
              className="font-medium text-blue-600"
            >
              Cart ({totalItems})
            </Link>
          </nav>
        </div>
      </header>

      {/* Checkout */}
      <main className="mx-auto max-w-5xl px-6 py-12">
        <h1 className="text-3xl font-bold">
          Checkout
        </h1>

        <p className="mt-2 text-gray-500">
          Review your order before placing it.
        </p>

        {error && (
          <div className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        <div className="mt-10 grid gap-8 lg:grid-cols-3">
          {/* Items */}
          <section className="lg:col-span-2">
            <div className="rounded-xl border bg-white shadow-sm">
              <div className="border-b p-6">
                <h2 className="text-xl font-bold">
                  Order Items
                </h2>
              </div>

              <div className="divide-y">
                {items.map((item) => (
                  <div
                    key={item.product.id}
                    className="flex items-center justify-between gap-4 p-6"
                  >
                    <div>
                      <h3 className="font-semibold">
                        {item.product.name}
                      </h3>

                      <p className="mt-1 text-sm text-gray-500">
                        ₹
                        {(
                          item.product.price / 100
                        ).toFixed(2)}{' '}
                        × {item.quantity}
                      </p>
                    </div>

                    <p className="font-semibold">
                      ₹
                      {(
                        (item.product.price *
                          item.quantity) /
                        100
                      ).toFixed(2)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Summary */}
          <aside className="h-fit rounded-xl border bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold">
              Order Summary
            </h2>

            <div className="mt-6 space-y-4">
              <div className="flex justify-between">
                <span className="text-gray-500">
                  Items
                </span>

                <span>{totalItems}</span>
              </div>

              <div className="flex justify-between border-t pt-4 text-lg font-bold">
                <span>Total</span>

                <span>
                  ₹{(totalAmount / 100).toFixed(2)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handlePlaceOrder}
              disabled={loading}
              className="mt-6 w-full rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300"
            >
              {loading
                ? 'Placing Order...'
                : 'Place Order'}
            </button>

            <Link
              to="/cart"
              className="mt-3 block text-center text-sm font-medium text-gray-600 hover:text-gray-900"
            >
              Back to Cart
            </Link>
          </aside>
        </div>
      </main>

      <footer className="mt-16 border-t bg-white">
        <div className="mx-auto max-w-7xl px-6 py-8 text-center text-sm text-gray-500">
          © 2026 Deepak Stores. All rights reserved.
        </div>
      </footer>
    </div>
  )
}

export default CheckoutPage