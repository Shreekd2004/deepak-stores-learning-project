import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import Navbar from '../components/Navbar'
import { getDashboardStats } from '../api/admin'
import {
  getAllOrdersForStaff,
  updateOrderStatus,
} from '../api/orders'
import { useAuth } from '../context/AuthContext'
import type { DashboardStats, Order } from '../api/types'

const ORDER_STATUSES = [
  'pending_confirmation',
  'confirmed',
  'ready_for_pickup',
  'completed',
  'cancelled',
]

function formatStatus(status: string) {
  return status
    .split('_')
    .map(
      (word) =>
        word.charAt(0).toUpperCase() + word.slice(1),
    )
    .join(' ')
}

function DashboardPage() {
  const { user, token, loading: authLoading } = useAuth()

  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [statsLoading, setStatsLoading] = useState(true)
  const [statsError, setStatsError] = useState('')
  const [updatingOrderId, setUpdatingOrderId] = useState<
    number | null
  >(null)

  useEffect(() => {
    async function loadOrders() {
      if (!token || !user) {
        setLoading(false)
        return
      }

      if (user.role !== 'admin' && user.role !== 'staff') {
        setLoading(false)
        return
      }

      try {
        setError('')

        const data = await getAllOrdersForStaff(token)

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

    async function loadStats() {
      if (!token || !user) {
        setStatsLoading(false)
        return
      }

      if (user.role !== 'admin' && user.role !== 'staff') {
        setStatsLoading(false)
        return
      }

      try {
        setStatsError('')

        const data = await getDashboardStats(token)

        setStats(data)
      } catch (err) {
        setStatsError(
          err instanceof Error
            ? err.message
            : 'Unable to load dashboard stats',
        )
      } finally {
        setStatsLoading(false)
      }
    }

    if (!authLoading) {
      loadOrders()
      loadStats()
    }
  }, [token, user, authLoading])

  async function handleStatusChange(
    orderId: number,
    newStatus: string,
  ) {
    if (!token) {
      return
    }

    try {
      setUpdatingOrderId(orderId)
      setError('')

      const updatedOrder = await updateOrderStatus(
        orderId,
        newStatus,
        token,
      )

      setOrders((currentOrders) =>
        currentOrders.map((order) =>
          order.id === updatedOrder.id
            ? updatedOrder
            : order,
        ),
      )
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to update order status',
      )
    } finally {
      setUpdatingOrderId(null)
    }
  }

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
              Staff login required
            </h1>

            <p className="mt-2 text-gray-500">
              Please log in to access the order dashboard.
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

  if (user.role !== 'admin' && user.role !== 'staff') {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />

        <main className="mx-auto max-w-2xl px-6 py-16">
          <div className="rounded-xl border bg-white p-10 text-center shadow-sm">
            <h1 className="text-2xl font-bold">
              Access denied
            </h1>

            <p className="mt-2 text-gray-500">
              You do not have permission to access the
              staff order dashboard.
            </p>

            <Link
              to="/"
              className="mt-6 inline-block rounded-lg bg-gray-900 px-6 py-3 font-semibold text-white"
            >
              Back to Home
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
              Order Dashboard
            </h1>

            <p className="mt-2 text-gray-500">
              View and manage customer pickup orders.
            </p>
          </div>

          <div className="flex gap-4">
            <Link
              to="/dashboard/service-requests"
              className="font-medium text-blue-600 hover:text-blue-700"
            >
              Service Requests Dashboard
            </Link>
            <Link
              to="/"
              className="font-medium text-blue-600 hover:text-blue-700"
            >
              Back to Store
            </Link>
          </div>
        </div>

        <section className="mt-8">
          {statsLoading ? (
            <p className="text-gray-500">
              Loading stats...
            </p>
          ) : statsError ? (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
              {statsError}
            </div>
          ) : stats ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  title: 'Pending Orders',
                  value: stats.pending_orders,
                },
                {
                  title: 'Pending Service Requests',
                  value: stats.pending_service_requests,
                },
                {
                  title: 'New Enquiries',
                  value: stats.new_enquiries,
                },
                {
                  title: 'Low Stock Products',
                  value: stats.low_stock_products,
                },
              ].map((card) => (
                <div
                  key={card.title}
                  className="rounded-xl border bg-white p-6 shadow-sm"
                >
                  <p className="text-sm font-medium text-gray-500">
                    {card.title}
                  </p>

                  <p className="mt-2 text-3xl font-bold">
                    {card.value}
                  </p>
                </div>
              ))}
            </div>
          ) : null}
        </section>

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
              Customer orders will appear here.
            </p>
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
                      Customer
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
                      Update
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y">
                  {orders.map((order) => (
                    <tr key={order.id}>
                      <td className="px-6 py-5 font-semibold">
                        #{order.id}
                      </td>

                      <td className="px-6 py-5">
                        User #{order.user_id}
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
                        <select
                          value={order.status}
                          disabled={
                            updatingOrderId === order.id
                          }
                          onChange={(event) =>
                            handleStatusChange(
                              order.id,
                              event.target.value,
                            )
                          }
                          className="rounded-lg border px-3 py-2 text-sm"
                        >
                          {ORDER_STATUSES.map(
                            (status) => (
                              <option
                                key={status}
                                value={status}
                              >
                                {formatStatus(status)}
                              </option>
                            ),
                          )}
                        </select>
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

export default DashboardPage