import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { getMyEnquiries } from '../api/enquiries'
import type { Enquiry } from '../api/types'
import {
  EmptyState,
  PageTitle,
  RoleNotice,
  StatusPill,
} from '../components/store-ui'
import { formatStatusLabel, statusTone } from '../lib/format'
import { Button } from '../components/ui/button'
import { useAuth } from '../context/AuthContext'

function displayDate(value: string): string {
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(
    new Date(value),
  )
}

function MyEnquiriesPage() {
  const { token, loading: authLoading } = useAuth()
  const [enquiries, setEnquiries] = useState<Enquiry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadEnquiries() {
      if (!token) {
        setLoading(false)
        return
      }

      try {
        setError('')
        const data = await getMyEnquiries(token)
        setEnquiries(data)
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Unable to load enquiries',
        )
      } finally {
        setLoading(false)
      }
    }

    if (!authLoading) {
      void loadEnquiries()
    }
  }, [token, authLoading])

  if (authLoading || loading) {
    return (
      <div className="shop-page shop-page-narrow">
        <div className="shop-loading">Loading your enquiries…</div>
      </div>
    )
  }

  return (
    <div className="shop-page shop-page-narrow">
      <RoleNotice>
        <PageTitle
          eyebrow="Your account"
          title="My enquiries"
          description="Keep track of callbacks requested from the shop."
          action={
            <Button asChild variant="outline">
              <Link to="/enquiries">New enquiry</Link>
            </Button>
          }
        />

        {error ? (
          <div className="shop-form-error mb-4" role="alert">
            {error}
          </div>
        ) : null}

        {enquiries.length === 0 ? (
          <EmptyState
            title="No enquiries yet"
            description="Enquiries you submit while signed in will appear here."
            action={{ label: 'Send an enquiry', to: '/enquiries' }}
          />
        ) : (
          <div className="shop-form-stack">
            {enquiries.map((enquiry) => (
              <article className="shop-surface" key={enquiry.id}>
                <div className="shop-section-title">
                  <h2>{formatStatusLabel(enquiry.service_type)}</h2>
                  <StatusPill tone={statusTone(enquiry.status)}>
                    {formatStatusLabel(enquiry.status)}
                  </StatusPill>
                </div>
                <p>{enquiry.message}</p>
                <p className="shop-tiny-note mt-2">
                  Preferred time: {enquiry.preferred_contact_time} ·{' '}
                  {displayDate(enquiry.created_at)}
                </p>
              </article>
            ))}
          </div>
        )}
      </RoleNotice>
    </div>
  )
}

export default MyEnquiriesPage
