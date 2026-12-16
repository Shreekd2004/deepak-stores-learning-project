import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'

import { getDashboardStats } from '../api/admin'
import { getAllOrdersForStaff, updateOrderStatus } from '../api/orders'
import type { DashboardStats, Order } from '../api/types'
import { StaffNavigation } from '../components/AdminNav'
import {
  EmptyState,
  PageTitle,
  StatusPill,
  Surface,
} from '../components/store-ui'
import {
  formatRupees,
  formatStatusLabel,
  statusTone,
} from '../lib/format'
import { Button } from '../components/ui/button'
import { useAuth } from '../context/AuthContext'

const ORDER_STATUS_TRANSITIONS: Record<string, string[]> = {
  pending_confirmation: ['confirmed', 'cancelled'],
  confirmed: ['ready_for_pickup', 'cancelled'],
  ready_for_pickup: ['completed'],
  completed: [],
  cancelled: [],
}

function DashboardPage() {
  const { user, token, loading: authLoading } = useAuth()

  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [statsLoading, setStatsLoading] = useState(true)
  const [statsError, setStatsError] = useState('')
  const [updatingOrderId, setUpdatingOrderId] = useState<number | null>(null)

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
        setError(err instanceof Error ? err.message : 'Unable to load orders')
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
      void loadOrders()
      void loadStats()
    }
  }, [token, user, authLoading])

  async function handleStatusChange(orderId: number, newStatus: string) {
    if (!token) return

    try {
      setUpdatingOrderId(orderId)
      setError('')

      const updatedOrder = await updateOrderStatus(orderId, newStatus, token)
      setOrders((currentOrders) =>
        currentOrders.map((order) =>
          order.id === updatedOrder.id ? updatedOrder : order,
        ),
      )

      try {
        const refreshedStats = await getDashboardStats(token)
        setStats(refreshedStats)
      } catch {
        // Best-effort stat refresh
      }

      toast.success(`Order #${orderId} updated`)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to update order status',
      )
    } finally {
      setUpdatingOrderId(null)
    }
  }

  if (authLoading || loading) {
    return (
      <div className="shop-page">
        <div className="shop-loading">Loading orders…</div>
      </div>
    )
  }

  if (!user || !token) {
    return (
      <div className="shop-page shop-page-narrow">
        <Surface>
          <h2>Staff login required</h2>
          <p className="mt-2 text-muted-foreground">
            Please sign in to access the order dashboard.
          </p>
          <Button asChild className="mt-5">
            <Link to="/login">Sign in</Link>
          </Button>
        </Surface>
      </div>
    )
  }

  if (user.role !== 'admin' && user.role !== 'staff') {
    return (
      <div className="shop-page shop-page-narrow">
        <Surface>
          <h2>Access denied</h2>
          <p className="mt-2 text-muted-foreground">
            You do not have permission to access the staff order dashboard.
          </p>
          <Button asChild variant="outline" className="mt-5">
            <Link to="/">Back to store</Link>
          </Button>
        </Surface>
      </div>
    )
  }

  return (
    <div className="shop-page">
      <PageTitle
        eyebrow="Staff workspace"
        title="Order dashboard"
        description="Review pickup orders and update their fulfilment status."
      />

      <StaffNavigation />

      {statsLoading ? (
        <div className="shop-loading">Loading shop totals…</div>
      ) : statsError ? (
        <div className="shop-form-error" role="alert">
          {statsError}
        </div>
      ) : stats ? (
        <div className="shop-stat-grid">
          {[
            ['Pending Orders', stats.pending_orders],
            ['Pending Service Requests', stats.pending_service_requests],
            ['New Enquiries', stats.new_enquiries],
            ['Low Stock Products', stats.low_stock_products],
          ].map(([label, value]) => (
            <div className="shop-stat" key={String(label)}>
              <div className="shop-stat-label">{label}</div>
              <div className="shop-stat-value">{value}</div>
            </div>
          ))}
        </div>
      ) : null}

      <section className="shop-section">
        <div className="shop-section-title">
          <h2>Recent orders</h2>
          <span className="shop-tiny-note">
            Confirm stock before marking an order ready.
          </span>
        </div>

        {error ? (
          <div className="shop-form-error mb-4" role="alert">
            {error}
          </div>
        ) : null}

        {orders.length === 0 ? (
          <EmptyState
            title="No orders yet"
            description="New pickup orders will appear here."
          />
        ) : (
          <div className="shop-table-wrap">
            <table className="shop-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Update</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <strong>#{order.id}</strong>
                    </td>
                    <td>User #{order.user_id}</td>
                    <td>
                      {order.items.reduce(
                        (total, item) => total + item.quantity,
                        0,
                      )}
                    </td>
                    <td>{formatRupees(order.total_amount)}</td>
                    <td>
                      <StatusPill tone={statusTone(order.status)}>
                        {formatStatusLabel(order.status)}
                      </StatusPill>
                    </td>
                    <td>
                      <select
                        className="shop-select"
                        aria-label={`Update order #${order.id} status`}
                        value={order.status}
                        disabled={
                          updatingOrderId === order.id ||
                          (ORDER_STATUS_TRANSITIONS[order.status]?.length ?? 0) ===
                            0
                        }
                        onChange={(event) =>
                          void handleStatusChange(order.id, event.target.value)
                        }
                      >
                        {[
                          order.status,
                          ...(ORDER_STATUS_TRANSITIONS[order.status] ?? []),
                        ].map((status) => (
                          <option key={status} value={status}>
                            {formatStatusLabel(status)}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

export default DashboardPage
