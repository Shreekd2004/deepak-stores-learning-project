import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import { getService } from '../api/services'
import type { Service } from '../api/types'
import { EmptyState, PageTitle, Surface } from '../components/store-ui'
import { formatRupees } from '../lib/format'
import { Button } from '../components/ui/button'

function ServiceDetailsPage() {
  const { slug } = useParams<{ slug: string }>()
  const [service, setService] = useState<Service | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadService() {
      if (!slug) {
        setError('Service not found')
        setLoading(false)
        return
      }

      try {
        setError('')
        const data = await getService(slug)
        setService(data)
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Unable to load service',
        )
      } finally {
        setLoading(false)
      }
    }

    void loadService()
  }, [slug])

  if (loading) {
    return (
      <div className="shop-page shop-page-narrow">
        <div className="shop-loading">Loading service…</div>
      </div>
    )
  }

  if (error || !service) {
    return (
      <div className="shop-page">
        <EmptyState
          title="Service not found"
          description={error || 'This service is not currently listed.'}
          action={{ label: 'Browse services', to: '/services' }}
        />
      </div>
    )
  }

  return (
    <div className="shop-page shop-page-narrow">
      <Link className="shop-text-link" to="/services">
        ← All services
      </Link>

      <section className="shop-section">
        <PageTitle
          eyebrow="Shop service"
          title={service.name}
          description={
            service.description || 'Staff can help you with this service.'
          }
        />

        <Surface>
          <div className="shop-inline-meta">
            <span>
              {service.starting_price === null
                ? 'Price confirmed after review'
                : `Starting at ${formatRupees(service.starting_price)}`}
            </span>
            <span>Staff-reviewed</span>
          </div>

          {service.instructions ? (
            <div className="shop-panel-soft shop-section">
              <h2>What to provide</h2>
              <p className="mt-2 whitespace-pre-line text-sm text-muted-foreground">
                {service.instructions}
              </p>
            </div>
          ) : null}

          <div className="shop-form-actions shop-section">
            <Button asChild>
              <Link
                to={
                  service.flow_type === 'enquiry'
                    ? '/enquiries'
                    : `/services/${service.slug}/request`
                }
              >
                {service.flow_type === 'enquiry'
                  ? 'Submit enquiry'
                  : 'Request this service'}
              </Link>
            </Button>
          </div>
        </Surface>
      </section>
    </div>
  )
}

export default ServiceDetailsPage
