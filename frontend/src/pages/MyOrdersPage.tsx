import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { getOrders } from '../api/orders'
import type { Order } from '../api/types'
import {
  EmptyState,
  PageTitle,
  RoleNotice,
  StatusPill,
} from '../components/store-ui'
import {
  formatRupees,
  formatStatusLabel,
  statusTone,
} from '../lib/format'
import { Button } from '../components/ui/button'
import { useAuth } from '../context/AuthContext'

function displayDate(value?: string): string {
  if (!value) return '—'
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(
    new Date(value),
  )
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
        setError(err instanceof Error ? err.message : 'Unable to load orders')
      } finally {
        setLoading(false)
      }
    }

    if (!authLoading) {
      void loadOrders()
    }
  }, [token, user, authLoading])

  if (authLoading || loading) {
    return (
      <div className="shop-page">
        <div className="shop-loading">Loading your orders…</div>
      </div>
    )
  }

  return (
    <div className="shop-page">
      <RoleNotice>
        <PageTitle
          eyebrow="Your account"
          title="My orders"
          description="Pickup order status and item totals."
          action={
            <Button asChild variant="outline">
              <Link to="/catalogue">Shop products</Link>
            </Button>
          }
        />

        {error ? (
          <div className="shop-form-error mb-4" role="alert">
            {error}
          </div>
        ) : null}

        {orders.length === 0 ? (
          <EmptyState
            title="No orders yet"
            description="Your pickup orders will appear here after checkout."
            action={{ label: 'Browse products', to: '/catalogue' }}
          />
        ) : (
          <div className="shop-table-wrap">
            <table className="shop-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Date</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <strong>#{order.id}</strong>
                    </td>
                    <td>{displayDate(order.created_at)}</td>
                    <td>
                      {order.items.reduce(
                        (count, item) => count + item.quantity,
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
                      <Link
                        className="shop-text-link"
                        to={`/order-success/${order.id}`}
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </RoleNotice>
    </div>
  )
}

export default MyOrdersPage
