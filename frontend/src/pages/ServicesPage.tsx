import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { getServices } from '../api/services'
import type { Service } from '../api/types'
import { EmptyState, PageTitle } from '../components/store-ui'
import { formatRupees } from '../lib/format'
import { Button } from '../components/ui/button'

const serviceDescriptions: Record<string, string> = {
  printing: 'Choose paper, colour mode, number of copies, and finishing.',
  binding: 'Share binding style, page count, copies, and cover preference.',
  photocopying: 'Tell us the paper size, colour, sides, and copy count.',
  tshirt: 'Describe shirt colour, size, quantity, and print placement.',
}

function ServicesPage() {
  const [services, setServices] = useState<Service[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadServices() {
      try {
        setError('')
        const data = await getServices()
        setServices(data)
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Unable to load services',
        )
      } finally {
        setLoading(false)
      }
    }

    void loadServices()
  }, [])

  return (
    <div className="shop-page">
      <PageTitle
        eyebrow="Made-to-order"
        title="Shop services"
        description="Send the details and any artwork. Staff review requests and confirm pricing before work begins."
      />

      {loading ? (
        <div className="shop-loading">Loading services…</div>
      ) : error ? (
        <div className="shop-form-error" role="alert">
          {error}
        </div>
      ) : services.length === 0 ? (
        <EmptyState
          title="No services listed"
          description="Please check back later or send an enquiry to our staff."
          action={{ label: 'Send an enquiry', to: '/enquiries' }}
        />
      ) : (
        <div className="shop-grid shop-grid-services">
          {services.map((service) => (
            <article key={service.id} className="shop-service-card">
              <h2>{service.name}</h2>
              <p>
                {service.description ||
                  serviceDescriptions[service.flow_type] ||
                  'Contact the shop for details.'}
              </p>
              <div className="shop-service-card-footer">
                <span className="shop-tiny-note">
                  {service.starting_price === null
                    ? 'Price by quote'
                    : `From ${formatRupees(service.starting_price)}`}
                </span>
                <Button asChild size="sm">
                  <Link to={`/services/${service.slug}`}>View service</Link>
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}

      <section className="shop-section shop-panel-soft">
        <h2>Need help with another service?</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Ask staff about mobile recharge, bank-account assistance, or
          life-insurance assistance.
        </p>
        <Button asChild variant="outline" className="mt-4">
          <Link to="/enquiries">Send an enquiry</Link>
        </Button>
      </section>
    </div>
  )
}

export default ServicesPage
