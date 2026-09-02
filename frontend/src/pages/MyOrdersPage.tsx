import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import Navbar from '../components/Navbar'
import { getOrders } from '../api/orders'
import { useAuth } from '../context/AuthContext'
import type { Order } from '../api/types'

function formatStatus(status: string) {
  return status
    .split('_')
    .map(
      (word) =>
        word.charAt(0).toUpperCase() + word.slice(1),
    )
    .join(' ')
}

function MyOrdersPage() {
  const { user, token, loading: authLoading } = useAuth()

  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadOrders() {
      if (!token || !user) {
        setLoading(false)
        return
      }

      try {
        setError('')

        const data = await getOrders(token)

        setOrders(data)
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load orders',
        )
      } finally {
        setLoading(false)
      }
    }

    if (!authLoading) {
      loadOrders()
    }
  }, [token, user, authLoading])

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />

        <main className="mx-auto max-w-7xl px-6 py-12">
          <p className="text-gray-500">
            Loading orders...
          </p>
        </main>
      </div>
    )
  }

  if (!user || !token) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />

        <main className="mx-auto max-w-2xl px-6 py-16">
          <div className="rounded-xl border bg-white p-10 text-center shadow-sm">
            <h1 className="text-2xl font-bold">
              Login required
            </h1>

            <p className="mt-2 text-gray-500">
              Please log in to view your orders.
            </p>

            <Link
              to="/login"
              className="mt-6 inline-block rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white"
            >
              Log In
            </Link>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <Navbar />

      <main className="mx-auto max-w-7xl px-6 py-10">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-3xl font-bold">
              My Orders
            </h1>

            <p className="mt-2 text-gray-500">
              View your order history and status.
            </p>
          </div>

          <Link
            to="/catalogue"
            className="font-medium text-blue-600 hover:text-blue-700"
          >
            Continue Shopping
          </Link>
        </div>

        {error && (
          <div className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        {orders.length === 0 ? (
          <div className="mt-10 rounded-xl border bg-white p-12 text-center shadow-sm">
            <h2 className="text-xl font-semibold">
              No orders yet
            </h2>

            <p className="mt-2 text-gray-500">
              Your order history will appear here.
            </p>

            <Link
              to="/catalogue"
              className="mt-6 inline-block rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white"
            >
              Browse Products
            </Link>
          </div>
        ) : (
          <div className="mt-10 overflow-hidden rounded-xl border bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px] text-left">
                <thead className="border-b bg-gray-50">
                  <tr>
                    <th className="px-6 py-4 text-sm font-semibold">
                      Order
                    </th>

                    <th className="px-6 py-4 text-sm font-semibold">
                      Date
                    </th>

                    <th className="px-6 py-4 text-sm font-semibold">
                      Items
                    </th>

                    <th className="px-6 py-4 text-sm font-semibold">
                      Total
                    </th>

                    <th className="px-6 py-4 text-sm font-semibold">
                      Status
                    </th>

                    <th className="px-6 py-4 text-sm font-semibold">
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y">
                  {orders.map((order) => (
                    <tr key={order.id}>
                      <td className="px-6 py-5 font-semibold">
                        #{order.id}
                      </td>

                      <td className="px-6 py-5 text-gray-600">
                        {new Date(order.created_at).toLocaleDateString()}
                      </td>

                      <td className="px-6 py-5">
                        {order.items.reduce(
                          (total, item) =>
                            total + item.quantity,
                          0,
                        )}
                      </td>

                      <td className="px-6 py-5 font-medium">
                        ₹
                        {(
                          order.total_amount / 100
                        ).toFixed(2)}
                      </td>

                      <td className="px-6 py-5">
                        <span className="rounded-full bg-gray-100 px-3 py-1 text-sm">
                          {formatStatus(order.status)}
                        </span>
                      </td>

                      <td className="px-6 py-5">
                        <Link
                          to={`/order-success/${order.id}`}
                          className="font-medium text-blue-600 hover:text-blue-700"
                        >
                          View Details
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

export default MyOrdersPage