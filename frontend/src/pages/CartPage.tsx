import { Link } from 'react-router-dom'

import { useCart } from '../context/CartContext'

import Navbar from '../components/Navbar'

function CartPage() {
  const {
    items,
    removeFromCart,
    updateQuantity,
    totalItems,
    totalAmount,
  } = useCart()

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <Navbar />

      <main className="mx-auto max-w-7xl px-6 py-12">
        <h1 className="text-3xl font-bold">
          Your Cart
        </h1>

        {items.length === 0 ? (
          <div className="mt-10 rounded-xl border bg-white p-12 text-center shadow-sm">
            <div className="text-5xl">🛒</div>

            <h2 className="mt-5 text-xl font-semibold">
              Your cart is empty
            </h2>

            <p className="mt-2 text-gray-500">
              Add some products to get started.
            </p>

            <Link
              to="/"
              className="mt-6 inline-block rounded-lg bg-gray-900 px-6 py-3 font-semibold text-white hover:bg-gray-800"
            >
              Continue Shopping
            </Link>
          </div>
        ) : (
          <div className="mt-10 grid gap-8 lg:grid-cols-3">
            <section className="space-y-4 lg:col-span-2">
              {items.map((item) => (
                <article
                  key={item.product.id}
                  className="rounded-xl border bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h2 className="text-lg font-semibold">
                        {item.product.name}
                      </h2>

                      {item.product.description && (
                        <p className="mt-1 text-sm text-gray-500">
                          {item.product.description}
                        </p>
                      )}

                      <p className="mt-3 font-semibold">
                        ₹
                        {(
                          item.product.price / 100
                        ).toFixed(2)}
                      </p>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="flex items-center rounded-lg border">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(
                              item.product.id,
                              item.quantity - 1,
                            )
                          }
                          className="px-3 py-2 hover:bg-gray-100"
                        >
                          −
                        </button>

                        <span className="min-w-10 text-center">
                          {item.quantity}
                        </span>

                        <button
                          type="button"
                          disabled={
                            item.quantity >=
                            item.product.stock_quantity
                          }
                          onClick={() =>
                            updateQuantity(
                              item.product.id,
                              item.quantity + 1,
                            )
                          }
                          className="px-3 py-2 hover:bg-gray-100 disabled:cursor-not-allowed disabled:text-gray-300"
                        >
                          +
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          removeFromCart(item.product.id)
                        }
                        className="text-sm font-medium text-red-600 hover:text-red-700"
                      >
                        Remove
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 border-t pt-4 text-right">
                    <span className="font-semibold">
                      ₹
                      {(
                        (item.product.price *
                          item.quantity) /
                        100
                      ).toFixed(2)}
                    </span>
                  </div>
                </article>
              ))}
            </section>

            <aside className="h-fit rounded-xl border bg-white p-6 shadow-sm">
              <h2 className="text-xl font-bold">
                Order Summary
              </h2>

              <div className="mt-6 space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">
                    Items
                  </span>

                  <span>{totalItems}</span>
                </div>

                <div className="flex justify-between border-t pt-3 text-lg font-bold">
                  <span>Total</span>

                  <span>
                    ₹{(totalAmount / 100).toFixed(2)}
                  </span>
                </div>
              </div>

              <Link
                to="/checkout"
                className="mt-6 block rounded-lg bg-gray-900 px-6 py-3 text-center font-semibold text-white hover:bg-gray-800"
              >
                Proceed to Checkout
              </Link>
            </aside>
          </div>
        )}
      </main>

      <footer className="mt-16 border-t bg-white">
        <div className="mx-auto max-w-7xl px-6 py-8 text-center text-sm text-gray-500">
          © 2026 Deepak Stores. All rights reserved.
        </div>
      </footer>
    </div>
  )
}

export default CartPage