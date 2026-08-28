import { createContext } from 'react'
import type { Product } from '../api/types'

export type { Product }

export interface CartItem {
  product: Product
  quantity: number
}

export interface CartContextValue {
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

export const CartContext = createContext<CartContextValue | undefined>(undefined)