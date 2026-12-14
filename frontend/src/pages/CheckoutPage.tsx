import { Clock3 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { createOrder } from '../api/orders'
import {
  EmptyState,
  PageTitle,
  Surface,
} from '../components/store-ui'
import { formatRupees } from '../lib/format'
import { Button } from '../components/ui/button'
import { useCart } from '../context/useCart'

function CheckoutPage() {
  const navigate = useNavigate()
  const { items, totalItems, totalAmount, clearCart } = useCart()

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const token = localStorage.getItem('deepak-stores-token')

  async function handlePlaceOrder() {
    if (!token) {
      navigate('/login', {
        state: { from: '/checkout' },
      })
      return
    }

    if (items.length === 0) {
      return
    }

    try {
      setLoading(true)
      setError('')

      const order = await createOrder(
        {
          items: items.map((item) => ({
            product_id: item.product.id,
            quantity: item.quantity,
          })),
        },
        token,
      )

      clearCart()
      navigate(`/order-success/${order.id}`, { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place order')
    } finally {
      setLoading(false)
    }
  }

  if (items.length === 0) {
    return (
      <div className="shop-page">
        <EmptyState
          title="Your cart is empty"
          description="Add some products before checking out."
          action={{ label: 'Browse products', to: '/catalogue' }}
        />
      </div>
    )
  }

  return (
    <div className="shop-page">
      <PageTitle
        eyebrow="Pickup order"
        title="Checkout"
        description="Review the items in your pickup order. Shop staff confirm stock before collection."
      />

      {error ? (
        <div className="shop-form-error mb-4" role="alert">
          {error}
        </div>
      ) : null}

      <div className="shop-content-split">
        <Surface>
          <h2>Order items</h2>
          <div className="shop-form-stack shop-section">
            {items.map((line) => (
              <div
                key={line.product.id}
                className="flex items-center justify-between border-b pb-3 last:border-b-0 last:pb-0"
              >
                <div>
                  <p className="font-semibold">{line.product.name}</p>
                  <p className="shop-tiny-note">
                    {formatRupees(line.product.price)} × {line.quantity}
                  </p>
                </div>
                <strong>
                  {formatRupees(line.product.price * line.quantity)}
                </strong>
              </div>
            ))}
          </div>

          <div className="shop-disclaimer shop-section">
            <Clock3 size={18} className="shrink-0" aria-hidden="true" />
            <span>
              Pickup only. No online payment or delivery is offered. Pay in
              person when you collect at Deepak Stores.
            </span>
          </div>
        </Surface>

        <aside className="shop-surface shop-cart-summary">
          <h2>Order summary</h2>
          <dl className="shop-detail-list shop-section">
            <div>
              <dt>Items</dt>
              <dd>{totalItems}</dd>
            </div>
            <div>
              <dt>Total</dt>
              <dd>{formatRupees(totalAmount)}</dd>
            </div>
          </dl>

          <Button
            className="w-full shop-section"
            disabled={loading}
            onClick={() => void handlePlaceOrder()}
          >
            {loading ? 'Placing order…' : 'Place Order'}
          </Button>

          <Button asChild variant="outline" className="w-full mt-2">
            <Link to="/cart">Back to Cart</Link>
          </Button>

          <p className="shop-fine-print mt-4">
            Payment is made at the shop after staff confirm your order.
          </p>
        </aside>
      </div>
    </div>
  )
}

export default CheckoutPage
