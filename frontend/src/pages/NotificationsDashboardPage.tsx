import { useEffect, useState } from 'react'

import {
  getNotificationAudits,
  type NotificationAudit,
} from '../api/notifications'
import { StaffNavigation } from '../components/AdminNav'
import {
  EmptyState,
  PageTitle,
  StatusPill,
} from '../components/store-ui'
import { formatStatusLabel, statusTone } from '../lib/format'
import { useAuth } from '../context/AuthContext'

function displayDate(value: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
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
          err instanceof Error ? err.message : 'Unable to load notifications',
        )
      } finally {
        setLoading(false)
      }
    }

    if (!authLoading) {
      void loadNotifications()
    }
  }, [token, user, authLoading])

  if (authLoading || loading) {
    return (
      <div className="shop-page">
        <div className="shop-loading">Loading notification log…</div>
      </div>
    )
  }

  return (
    <div className="shop-page">
      <PageTitle
        eyebrow="Staff workspace"
        title="Notification log"
        description="Audit trail of automated customer notifications across orders, service requests, and enquiries."
      />

      <StaffNavigation />

      {error ? (
        <div className="shop-form-error mb-4" role="alert">
          {error}
        </div>
      ) : null}

      {notifications.length === 0 ? (
        <EmptyState
          title="No notification records"
          description="Order, service-request, and enquiry events will be recorded here."
        />
      ) : (
        <div className="shop-table-wrap">
          <table className="shop-table">
            <thead>
              <tr>
                <th>Event</th>
                <th>Recipient</th>
                <th>Channel</th>
                <th>Result</th>
                <th>Details</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {notifications.map((item) => (
                <tr key={item.id}>
                  <td>
                    <strong>{formatStatusLabel(item.event_type)}</strong>
                    {item.order_id ? (
                      <div className="shop-tiny-note">
                        Order #{item.order_id}
                      </div>
                    ) : null}
                    {item.service_request_id ? (
                      <div className="shop-tiny-note">
                        Request #{item.service_request_id}
                      </div>
                    ) : null}
                    {item.enquiry_id ? (
                      <div className="shop-tiny-note">
                        Enquiry #{item.enquiry_id}
                      </div>
                    ) : null}
                  </td>
                  <td>{item.recipient}</td>
                  <td>{item.channel.toUpperCase()}</td>
                  <td>
                    <StatusPill tone={statusTone(item.status)}>
                      {formatStatusLabel(item.status)}
                    </StatusPill>
                  </td>
                  <td className="max-w-xs truncate">
                    {item.error_message || item.payload || '—'}
                  </td>
                  <td className="whitespace-nowrap">
                    {displayDate(item.created_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default NotificationsDashboardPage
