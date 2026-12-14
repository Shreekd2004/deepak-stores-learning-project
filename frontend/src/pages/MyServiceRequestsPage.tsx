import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { getMyServiceRequests, getServices } from '../api/services'
import type { Service, ServiceRequest } from '../api/types'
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

function displayDate(value: string): string {
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(
    new Date(value),
  )
}

function MyServiceRequestsPage() {
  const { user, token, loading: authLoading } = useAuth()
  const [requests, setRequests] = useState<ServiceRequest[]>([])
  const [services, setServices] = useState<Service[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadRequests() {
      if (!token || !user) {
        setLoading(false)
        return
      }

      try {
        setError('')
        const [requestsData, servicesData] = await Promise.all([
          getMyServiceRequests(token),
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

  if (authLoading || loading) {
    return (
      <div className="shop-page">
        <div className="shop-loading">Loading your requests…</div>
      </div>
    )
  }

  return (
    <div className="shop-page">
      <RoleNotice>
        <PageTitle
          eyebrow="Your account"
          title="My service requests"
          description="Follow the work you have requested and any quote from the shop."
          action={
            <Button asChild variant="outline">
              <Link to="/services">Browse services</Link>
            </Button>
          }
        />

        {error ? (
          <div className="shop-form-error mb-4" role="alert">
            {error}
          </div>
        ) : null}

        {requests.length === 0 ? (
          <EmptyState
            title="No requests yet"
            description="Requests you submit for custom services will appear here."
            action={{ label: 'Browse services', to: '/services' }}
          />
        ) : (
          <div className="shop-form-stack">
            {requests.map((request) => {
              const serviceName =
                services.find((service) => service.id === request.service_id)
                  ?.name ?? `Service #${request.service_id}`

              return (
                <article key={request.id} className="shop-surface">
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

                  <p className="whitespace-pre-line">{request.requirements}</p>

                  <div className="shop-inline-meta mt-3">
                    <span>
                      Quote:{' '}
                      {request.quoted_amount === null
                        ? 'Not quoted yet'
                        : formatRupees(request.quoted_amount)}
                    </span>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </RoleNotice>
    </div>
  )
}

export default MyServiceRequestsPage
