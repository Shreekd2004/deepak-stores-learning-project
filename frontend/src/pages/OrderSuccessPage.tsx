import { Check } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'

import { Surface } from '../components/store-ui'
import { Button } from '../components/ui/button'

function OrderSuccessPage() {
  const { orderId } = useParams<{ orderId: string }>()

  return (
    <div className="shop-page shop-page-narrow">
      <Surface>
        <div className="shop-confirmation-mark">
          <Check aria-hidden="true" />
        </div>
        <h1 className="shop-section">Pickup order placed</h1>
        <p className="mt-2 text-muted-foreground">
          Thanks for shopping with Deepak Stores. Staff will check availability
          and update your order status.
        </p>

        {orderId ? (
          <div className="shop-panel-soft shop-section">
            <p className="shop-tiny-note">Order number</p>
            <strong>#{orderId}</strong>
          </div>
        ) : null}

        <div className="shop-form-actions shop-section">
          <Button asChild>
            <Link to="/catalogue">Continue shopping</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/my-orders">My orders</Link>
          </Button>
        </div>
      </Surface>
    </div>
  )
}

export default OrderSuccessPage
