import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import Navbar from '../components/Navbar'
import { getNotificationAudits, type NotificationAudit } from '../api/notifications'
import { useAuth } from '../context/AuthContext'

function formatEventType(event: string) {
  return event
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

function NotificationsDashboardPage() {
  const { user, token, loading: authLoading } = useAuth()

  const [notifications, setNotifications] = useState<NotificationAudit[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadNotifications() {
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
        const data = await getNotificationAudits(token)
        setNotifications(data)
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load notifications',
        )
      } finally {
        setLoading(false)
      }
    }

    if (!authLoading) {
      loadNotifications()
    }
  }, [token, user, authLoading])

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <main className="mx-auto max-w-7xl px-6 py-12">
          <p className="text-gray-500">Loading notification audit logs...</p>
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
            <h1 className="text-3xl font-bold">Notification Audit Logs</h1>
            <p className="mt-2 text-gray-500">
              Audit trail of all automated customer notifications across orders, requests, and enquiries.
            </p>
          </div>

          <div className="flex gap-4">
            <Link
              to="/dashboard"
              className="font-medium text-blue-600 hover:text-blue-700"
            >
              Orders
            </Link>
            <Link
              to="/dashboard/service-requests"
              className="font-medium text-blue-600 hover:text-blue-700"
            >
              Service Requests
            </Link>
            <Link
              to="/dashboard/enquiries"
              className="font-medium text-blue-600 hover:text-blue-700"
            >
              Enquiries
            </Link>
          </div>
        </div>

        {error && (
          <div className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        {notifications.length === 0 ? (
          <div className="mt-10 rounded-xl border bg-white p-12 text-center shadow-sm">
            <h2 className="text-xl font-semibold">No notification records yet</h2>
            <p className="mt-2 text-gray-500">
              Automated notifications will appear here when orders, service requests, or enquiries are submitted.
            </p>
          </div>
        ) : (
          <div className="mt-10 overflow-hidden rounded-xl border bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left">
                <thead className="border-b bg-gray-50">
                  <tr>
                    <th className="px-6 py-4 text-sm font-semibold">ID</th>
                    <th className="px-6 py-4 text-sm font-semibold">Event</th>
                    <th className="px-6 py-4 text-sm font-semibold">Recipient</th>
                    <th className="px-6 py-4 text-sm font-semibold">Channel</th>
                    <th className="px-6 py-4 text-sm font-semibold">Status</th>
                    <th className="px-6 py-4 text-sm font-semibold">Details / Payload</th>
                    <th className="px-6 py-4 text-sm font-semibold">Timestamp</th>
                  </tr>
                </thead>

                <tbody className="divide-y">
                  {notifications.map((n) => (
                    <tr key={n.id}>
                      <td className="px-6 py-4 font-mono text-sm">#{n.id}</td>
                      <td className="px-6 py-4 font-medium">
                        {formatEventType(n.event_type)}
                        {n.order_id && (
                          <div className="text-xs text-gray-500">Order #{n.order_id}</div>
                        )}
                        {n.service_request_id && (
                          <div className="text-xs text-gray-500">Request #{n.service_request_id}</div>
                        )}
                        {n.enquiry_id && (
                          <div className="text-xs text-gray-500">Enquiry #{n.enquiry_id}</div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm">{n.recipient}</td>
                      <td className="px-6 py-4 text-sm">
                        <span className="rounded-md bg-blue-50 px-2 py-1 text-xs font-semibold uppercase text-blue-700">
                          {n.channel}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            n.status === 'sent'
                              ? 'bg-green-100 text-green-800'
                              : n.status === 'pending'
                                ? 'bg-yellow-100 text-yellow-800'
                                : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {n.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600 max-w-xs truncate">
                        {n.error_message ? (
                          <span className="text-red-600">{n.error_message}</span>
                        ) : (
                          n.payload || '—'
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500 whitespace-nowrap">
                        {new Date(n.created_at).toLocaleString()}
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

export default NotificationsDashboardPage
