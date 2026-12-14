import { Minus, Plus, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'

import { EmptyState, PageTitle } from '../components/store-ui'
import { formatRupees } from '../lib/format'
import { Button } from '../components/ui/button'
import { useCart } from '../context/useCart'

function CartPage() {
  const {
    items,
    totalItems,
    totalAmount,
    updateQuantity,
    removeFromCart,
  } = useCart()

  if (items.length === 0) {
    return (
      <div className="shop-page">
        <PageTitle eyebrow="Your bag" title="Cart" />
        <EmptyState
          title="Your cart is empty"
          description="Browse the catalogue and add items for a pickup order."
          action={{ label: 'Browse products', to: '/catalogue' }}
        />
      </div>
    )
  }

  return (
    <div className="shop-page">
      <PageTitle
        eyebrow="Your bag"
        title="Cart"
        description={`${totalItems} ${totalItems === 1 ? 'item' : 'items'} for shop pickup.`}
      />

      <div className="shop-content-split">
        <section className="shop-surface">
          {items.map((line) => (
            <article key={line.product.id} className="shop-cart-row">
              <div>
                <h2 className="text-base font-semibold">{line.product.name}</h2>
                <p className="shop-tiny-note">
                  {formatRupees(line.product.price)} each
                </p>
              </div>

              <div className="shop-quantity-control">
                <Button
                  variant="outline"
                  size="icon"
                  aria-label={`Decrease ${line.product.name}`}
                  onClick={() =>
                    updateQuantity(line.product.id, line.quantity - 1)
                  }
                >
                  <Minus aria-hidden="true" />
                </Button>
                <span>{line.quantity}</span>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label={`Increase ${line.product.name}`}
                  onClick={() =>
                    updateQuantity(line.product.id, line.quantity + 1)
                  }
                  disabled={line.quantity >= line.product.stock_quantity}
                >
                  <Plus aria-hidden="true" />
                </Button>
              </div>

              <div className="shop-inline-actions">
                <strong>
                  {formatRupees(line.product.price * line.quantity)}
                </strong>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove ${line.product.name}`}
                  onClick={() => removeFromCart(line.product.id)}
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              </div>
            </article>
          ))}
        </section>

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
          <p className="shop-fine-print mt-4">
            Pay at the counter when you collect. Staff confirm availability
            before the order is ready.
          </p>
          <Button asChild className="w-full shop-section">
            <Link to="/checkout">Continue to checkout</Link>
          </Button>
        </aside>
      </div>
    </div>
  )
}

export default CartPage
