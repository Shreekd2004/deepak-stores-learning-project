import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

import type { Product } from '../api/types'
import { useAuth } from './AuthContext'

export interface CartItem {
  product: Product
  quantity: number
}

interface CartContextValue {
  items: CartItem[]
  addToCart: (product: Product) => void
  removeFromCart: (productId: number) => void
  updateQuantity: (
    productId: number,
    quantity: number,
  ) => void
  clearCart: () => void
  totalItems: number
  totalAmount: number
}

const CartContext = createContext<
  CartContextValue | undefined
>(undefined)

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
   * Load the correct cart whenever the logged-in
   * user changes.
   */
  useEffect(() => {
    if (authLoading) {
      return
    }

    setItems(loadCart(userId))
  }, [userId, authLoading])

  /*
   * Save the cart belonging to the current user.
   */
  useEffect(() => {
    if (authLoading) {
      return
    }

    const key = getCartKey(userId)

    localStorage.setItem(
      key,
      JSON.stringify(items),
    )
  }, [items, userId, authLoading])

  function addToCart(product: Product) {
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
      currentItems.filter(
        (item) => item.product.id !== productId,
      ),
    )
  }

  function updateQuantity(
    productId: number,
    quantity: number,
  ) {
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
    () =>
      items.reduce(
        (total, item) => total + item.quantity,
        0,
      ),
    [items],
  )

  const totalAmount = useMemo(
    () =>
      items.reduce(
        (total, item) =>
          total +
          item.product.price * item.quantity,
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

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const context = useContext(CartContext)

  if (!context) {
    throw new Error(
      'useCart must be used inside CartProvider',
    )
  }

  return context
}