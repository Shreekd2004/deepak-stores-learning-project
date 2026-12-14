import { Check } from 'lucide-react'
import { Link, useLocation, useParams } from 'react-router-dom'

import { Surface } from '../components/store-ui'
import { Button } from '../components/ui/button'

interface LocationState {
  serviceName?: string
}

function ServiceRequestSuccessPage() {
  const { requestId } = useParams<{ requestId: string }>()
  const location = useLocation()
  const state = location.state as LocationState | null
  const serviceName = state?.serviceName ?? 'your requested service'

  return (
    <div className="shop-page shop-page-narrow">
      <Surface>
        <div className="shop-confirmation-mark">
          <Check aria-hidden="true" />
        </div>
        <h1 className="shop-section">Request submitted</h1>
        <p className="mt-2 text-muted-foreground">
          Your request for <strong>{serviceName}</strong> has been received.
          Shop staff will review your requirements and contact you with pricing
          and next steps.
        </p>

        {requestId ? (
          <div className="shop-panel-soft shop-section">
            <p className="shop-tiny-note">Request number</p>
            <strong>#{requestId}</strong>
          </div>
        ) : null}

        <div className="shop-form-actions shop-section">
          <Button asChild>
            <Link to="/services">Browse services</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/my-service-requests">My requests</Link>
          </Button>
        </div>
      </Surface>
    </div>
  )
}

export default ServiceRequestSuccessPage
