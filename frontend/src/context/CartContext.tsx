import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { toast } from 'sonner'

import { useAuth } from './AuthContext'
import { CartContext, type CartItem, type Product } from './CartContextValue'

const GUEST_CART_KEY = 'deepak-stores-cart-guest'

function getCartKey(userId: number | null) {
  if (userId === null) {
    return GUEST_CART_KEY
  }

  return `deepak-stores-cart-user-${userId}`
}

function loadCart(userId: number | null): CartItem[] {
  const key = getCartKey(userId)
  const savedCart = localStorage.getItem(key)

  if (!savedCart) {
    return []
  }

  try {
    return JSON.parse(savedCart) as CartItem[]
  } catch {
    return []
  }
}

export function CartProvider({
  children,
}: {
  children: ReactNode
}) {
  const { user, loading: authLoading } = useAuth()

  const userId = user?.id ?? null

  const [items, setItems] = useState<CartItem[]>([])

  /*
   * Whether the cart for the current user has been
   * loaded from localStorage. Saving is skipped until
   * the load completes so the stored cart is not
   * overwritten by the initial empty state.
   */
  const cartLoadedRef = useRef(false)

  /*
   * Load the correct cart whenever the logged-in
   * user changes.
   */
  useEffect(() => {
    if (authLoading) {
      return
    }

    cartLoadedRef.current = false

    const timeoutId = window.setTimeout(() => {
      setItems(loadCart(userId))
      cartLoadedRef.current = true
    }, 0)

    return () => {
      window.clearTimeout(timeoutId)
    }
  }, [userId, authLoading])

  /*
   * Save the cart belonging to the current user.
   */
  useEffect(() => {
    if (authLoading || !cartLoadedRef.current) {
      return
    }

    const key = getCartKey(userId)

    localStorage.setItem(key, JSON.stringify(items))
  }, [items, userId, authLoading])

  function addToCart(product: Product) {
    if (!product.is_active || product.stock_quantity < 1) {
      toast.error('This item is currently unavailable.')
      return
    }

    const existing = items.find((item) => item.product.id === product.id)
    if (existing && existing.quantity >= product.stock_quantity) {
      toast.error('You’ve reached the available stock for this item.')
      return
    }

    if (!existing) {
      toast.success(`${product.name} added to your cart.`)
    }

    setItems((currentItems) => {
      const existingItem = currentItems.find(
        (item) => item.product.id === product.id,
      )

      if (existingItem) {
        return currentItems.map((item) =>
          item.product.id === product.id
            ? {
                ...item,
                quantity: Math.min(
                  item.quantity + 1,
                  product.stock_quantity,
                ),
              }
            : item,
        )
      }

      return [
        ...currentItems,
        {
          product,
          quantity: 1,
        },
      ]
    })
  }

  function removeFromCart(productId: number) {
    setItems((currentItems) =>
      currentItems.filter((item) => item.product.id !== productId),
    )
  }

  function updateQuantity(productId: number, quantity: number) {
    setItems((currentItems) =>
      currentItems
        .map((item) => {
          if (item.product.id !== productId) {
            return item
          }

          const safeQuantity = Math.min(
            Math.max(quantity, 0),
            item.product.stock_quantity,
          )

          return {
            ...item,
            quantity: safeQuantity,
          }
        })
        .filter((item) => item.quantity > 0),
    )
  }

  function clearCart() {
    setItems([])
  }

  const totalItems = useMemo(
    () => items.reduce((total, item) => total + item.quantity, 0),
    [items],
  )

  const totalAmount = useMemo(
    () =>
      items.reduce(
        (total, item) => total + item.product.price * item.quantity,
        0,
      ),
    [items],
  )

  const value = {
    items,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    totalItems,
    totalAmount,
  }

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
