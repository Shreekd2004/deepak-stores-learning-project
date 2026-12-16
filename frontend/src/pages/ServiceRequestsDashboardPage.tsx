import { Save } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { toast } from 'sonner'

import {
  getAllServiceRequests,
  getServices,
  updateServiceRequest,
} from '../api/services'
import type { Service, ServiceRequest } from '../api/types'
import { StaffNavigation } from '../components/AdminNav'
import {
  EmptyState,
  PageTitle,
  StatusPill,
} from '../components/store-ui'
import { formatStatusLabel, statusTone } from '../lib/format'
import { Button } from '../components/ui/button'
import { useAuth } from '../context/AuthContext'

const REQUEST_STATUSES = [
  'submitted',
  'reviewing',
  'quoted',
  'approved',
  'in_progress',
  'completed',
  'cancelled',
]

function displayDate(value: string): string {
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(
    new Date(value),
  )
}

function RequestWorkCard({
  request,
  serviceName,
  updating,
  onSave,
}: {
  request: ServiceRequest
  serviceName: string
  updating: boolean
  onSave: (
    request: ServiceRequest,
    status: string,
    quote: string,
    notes: string,
  ) => Promise<void>
}) {
  const [status, setStatus] = useState(request.status)
  const [quote, setQuote] = useState(
    request.quoted_amount === null
      ? ''
      : (request.quoted_amount / 100).toFixed(2),
  )
  const [notes, setNotes] = useState(request.staff_notes ?? '')

  return (
    <article className="shop-surface">
      <div className="shop-section-title">
        <div>
          <p className="shop-tiny-note">
            Request #{request.id} · {displayDate(request.created_at)}
          </p>
          <h2>{serviceName}</h2>
        </div>
        <StatusPill tone={statusTone(request.status)}>
          {formatStatusLabel(request.status)}
        </StatusPill>
      </div>

      <div className="shop-form-grid">
        <div>
          <h3 className="text-sm font-semibold text-muted-foreground">
            Customer
          </h3>
          <p className="mt-1 text-sm">
            {request.customer_name}
            <br />
            {request.phone}
            {request.email ? (
              <>
                <br />
                {request.email}
              </>
            ) : null}
          </p>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-muted-foreground">
            Requirements
          </h3>
          <p className="mt-1 whitespace-pre-line text-sm">
            {request.requirements}
          </p>
        </div>
      </div>

      {request.service_details ? (
        <details className="shop-section">
          <summary className="cursor-pointer text-sm font-semibold text-primary">
            Structured details
          </summary>
          <pre className="mt-2 overflow-x-auto rounded bg-muted p-3 text-xs">
            {JSON.stringify(request.service_details, null, 2)}
          </pre>
        </details>
      ) : null}

      <div className="shop-form-grid shop-section">
        <div className="shop-field">
          <label htmlFor={`status-${request.id}`}>Status</label>
          <select
            id={`status-${request.id}`}
            className="shop-select"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            {REQUEST_STATUSES.map((item) => (
              <option key={item} value={item}>
                {formatStatusLabel(item)}
              </option>
            ))}
          </select>
        </div>

        <div className="shop-field">
          <label htmlFor={`quote-${request.id}`}>Quote (₹)</label>
          <input
            id={`quote-${request.id}`}
            className="shop-input"
            type="number"
            min="0"
            step="0.01"
            value={quote}
            onChange={(event) => setQuote(event.target.value)}
            placeholder="Leave blank to keep current"
          />
        </div>
      </div>

      <div className="shop-field mt-4">
        <label htmlFor={`notes-${request.id}`}>Staff notes</label>
        <textarea
          id={`notes-${request.id}`}
          className="shop-textarea"
          rows={2}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="Internal staff notes…"
        />
      </div>

      <Button
        className="shop-section"
        disabled={updating}
        onClick={() => void onSave(request, status, quote, notes)}
      >
        <Save aria-hidden="true" /> {updating ? 'Saving…' : 'Save request'}
      </Button>
    </article>
  )
}

function ServiceRequestsDashboardPage() {
  const { user, token, loading: authLoading } = useAuth()

  const [requests, setRequests] = useState<ServiceRequest[]>([])
  const [services, setServices] = useState<Service[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updatingId, setUpdatingId] = useState<number | null>(null)

  useEffect(() => {
    async function loadRequests() {
      if (!token || !user) {
        setLoading(false)
        return
      }

      if (user.role !== 'staff' && user.role !== 'admin') {
        setLoading(false)
        return
      }

      try {
        setError('')
        const [requestsData, servicesData] = await Promise.all([
          getAllServiceRequests(token),
          getServices().catch(() => [] as Service[]),
        ])
        setRequests(requestsData)
        setServices(servicesData)
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load service requests',
        )
      } finally {
        setLoading(false)
      }
    }

    if (!authLoading) {
      void loadRequests()
    }
  }, [token, user, authLoading])

  async function handleSave(
    request: ServiceRequest,
    status: string,
    quotedAmount: string,
    staffNotes: string,
  ) {
    if (!token) return

    let quotePaise: number | null = null
    if (quotedAmount.trim() !== '') {
      quotePaise = Math.round(Number(quotedAmount) * 100)
      if (!Number.isFinite(quotePaise) || quotePaise < 0) {
        setError('Enter a valid quote in rupees.')
        return
      }
    }

    try {
      setUpdatingId(request.id)
      setError('')

      const updated = await updateServiceRequest(
        request.id,
        {
          status,
          quoted_amount: quotePaise,
          staff_notes: staffNotes.trim() || null,
        },
        token,
      )

      setRequests((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      )
      toast.success(`Request #${request.id} saved`)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to update service request',
      )
    } finally {
      setUpdatingId(null)
    }
  }

  if (authLoading || loading) {
    return (
      <div className="shop-page">
        <div className="shop-loading">Loading requests…</div>
      </div>
    )
  }

  if (!user || !token) {
    return <Navigate to="/login" replace />
  }

  if (user.role !== 'staff' && user.role !== 'admin') {
    return <Navigate to="/" replace />
  }

  return (
    <div className="shop-page">
      <PageTitle
        eyebrow="Staff workspace"
        title="Service requests"
        description="Review requirements, add a quote, and record staff notes."
      />

      <StaffNavigation />

      {error ? (
        <div className="shop-form-error mb-4" role="alert">
          {error}
        </div>
      ) : null}

      {requests.length === 0 ? (
        <EmptyState
          title="No service requests"
          description="New customer requests will appear here."
        />
      ) : (
        <div className="shop-form-stack">
          {requests.map((request) => {
            const serviceName =
              services.find((s) => s.id === request.service_id)?.name ??
              `Service #${request.service_id}`
            return (
              <RequestWorkCard
                key={request.id}
                request={request}
                serviceName={serviceName}
                updating={updatingId === request.id}
                onSave={handleSave}
              />
            )
          })}
        </div>
      )}
    </div>
  )
}

export default ServiceRequestsDashboardPage
