import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'

import { getAuditLogs } from '../api/admin'
import type { AuditLog } from '../api/types'
import { AdminNavigation, StaffNavigation } from '../components/AdminNav'
import { EmptyState, PageTitle } from '../components/store-ui'
import { formatStatusLabel } from '../lib/format'
import { Button } from '../components/ui/button'
import { useAuth } from '../context/AuthContext'

function displayDate(value: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function AuditLogsPage() {
  const location = useLocation()
  const isAdminRoute = location.pathname.startsWith('/admin')
  const { user, token, loading: authLoading } = useAuth()

  const [logs, setLogs] = useState<AuditLog[]>([])
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const PAGE_SIZE = 20
  const totalPages = total > 0 ? Math.ceil(total / PAGE_SIZE) : 1

  useEffect(() => {
    async function loadLogs() {
      if (!token || !user) {
        setLoading(false)
        return
      }

      if (user.role !== 'admin' && user.role !== 'staff') {
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        setError('')
        const data = await getAuditLogs(token, {
          page,
          page_size: PAGE_SIZE,
        })
        setLogs(data.items)
        setTotal(data.total)
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Unable to load audit history',
        )
      } finally {
        setLoading(false)
      }
    }

    if (!authLoading) {
      void loadLogs()
    }
  }, [token, user, authLoading, page])

  if (authLoading || loading) {
    return (
      <div className="shop-page">
        <div className="shop-loading">Loading audit history…</div>
      </div>
    )
  }

  return (
    <div className="shop-page">
      <PageTitle
        eyebrow={isAdminRoute ? 'Admin' : 'Staff workspace'}
        title="Audit history"
        description="Recent catalogue, inventory, order, and account changes."
      />

      {isAdminRoute ? <AdminNavigation /> : <StaffNavigation />}

      {error ? (
        <div className="shop-form-error mb-4" role="alert">
          {error}
        </div>
      ) : null}

      {logs.length === 0 ? (
        <EmptyState
          title="No audit entries"
          description="Changes made in the shop workspace will appear here."
        />
      ) : (
        <>
          <div className="shop-table-wrap">
            <table className="shop-table">
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Area</th>
                  <th>Reference</th>
                  <th>Actor</th>
                  <th>Details</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td>
                      <strong>{formatStatusLabel(log.action)}</strong>
                    </td>
                    <td>{formatStatusLabel(log.entity_type)}</td>
                    <td>{log.entity_id !== null ? `#${log.entity_id}` : '—'}</td>
                    <td>
                      {log.actor_user_id !== null
                        ? `User #${log.actor_user_id}`
                        : 'System'}
                    </td>
                    <td className="max-w-xs break-words text-xs">
                      {log.details ?? '—'}
                    </td>
                    <td className="whitespace-nowrap">
                      {displayDate(log.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 ? (
            <div className="shop-section flex items-center justify-between">
              <span className="shop-tiny-note">
                Page {page} of {totalPages} ({total} total)
              </span>
              <div className="shop-inline-actions">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </Button>
              </div>
            </div>
          ) : null}
        </>
      )}
    </div>
  )
}

export default AuditLogsPage
