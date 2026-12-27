import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import type { Product } from './data'
import { calculateIndicativeLineTotal } from './data'

export type CartItem = {
  key: string
  product: Product
  quantity: number
  variant: Record<string, string>
  designNote?: string
  designFileName?: string
  designStoragePath?: string
  requestDesignHelp?: boolean
  customEstimate?: number
}

export type AppliedCoupon = {
  code: string
  name: string
  discountAmount: number
  discountType: string
  discountValue: number
}

type ShopContextValue = {
  cart: CartItem[]
  wishlist: string[]
  coupon: AppliedCoupon | null
  addToCart: (product: Product, quantity: number, variant: Record<string, string>, meta?: Partial<Pick<CartItem, 'designNote' | 'designFileName' | 'designStoragePath' | 'requestDesignHelp' | 'customEstimate'>>) => void
  removeFromCart: (key: string) => void
  updateQuantity: (key: string, quantity: number) => void
  updateItemNote: (key: string, designNote: string) => void
  clearCart: () => void
  setCoupon: (coupon: AppliedCoupon | null) => void
  toggleWishlist: (id: string) => void
  cartCount: number
  cartTotal: number
}

const ShopContext = createContext<ShopContextValue | null>(null)

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function makeCartKey(product: Product, variant: Record<string, string>, customEstimate?: number) {
  const normalizedVariant = Object.fromEntries(Object.entries(variant).sort(([a], [b]) => a.localeCompare(b)))
  return JSON.stringify([product.id, normalizedVariant, customEstimate ?? null])
}

export function ShopProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>(() => readStorage<CartItem[]>('sdesain-cart', []))
  const [wishlist, setWishlist] = useState<string[]>(() => readStorage<string[]>('sdesain-wishlist', []))
  const [coupon, setCouponState] = useState<AppliedCoupon | null>(null)

  const persistCart = (items: CartItem[]) => {
    setCart(items)
    try { localStorage.setItem('sdesain-cart', JSON.stringify(items)) } catch { /* ignore quota */ }
  }

  const addToCart: ShopContextValue['addToCart'] = (product, quantity, variant, meta) => {
    const key = makeCartKey(product, variant, meta?.customEstimate)
    const safeQuantity = Math.max(product.minOrder, Math.floor(Number(quantity) || product.minOrder))
    const found = cart.find(x => x.key === key)
    if (found) {
      persistCart(cart.map(x => x.key === key ? { ...x, quantity: x.quantity + safeQuantity, ...meta } : x))
    } else {
      persistCart([...cart, { key, product, quantity: safeQuantity, variant, ...meta }])
    }
  }

  const removeFromCart = (key: string) => persistCart(cart.filter(x => x.key !== key))

  const updateQuantity = (key: string, quantity: number) =>
    persistCart(cart.map(x => x.key === key ? { ...x, quantity: Math.max(x.product.minOrder, Math.floor(Number(quantity) || x.product.minOrder)) } : x))

  const updateItemNote = (key: string, designNote: string) =>
    persistCart(cart.map(x => x.key === key ? { ...x, designNote } : x))

  const clearCart = () => {
    persistCart([])
    setCouponState(null)
  }

  const toggleWishlist = (id: string) => {
    const next = wishlist.includes(id) ? wishlist.filter(x => x !== id) : [...wishlist, id]
    setWishlist(next)
    try { localStorage.setItem('sdesain-wishlist', JSON.stringify(next)) } catch { /* ignore */ }
  }

  const value = useMemo(() => ({
    cart,
    wishlist,
    coupon,
    addToCart,
    removeFromCart,
    updateQuantity,
    updateItemNote,
    clearCart,
    setCoupon: setCouponState,
    toggleWishlist,
    cartCount: cart.length,
    cartTotal: cart.reduce((n, x) => {
      if (typeof x.customEstimate === 'number' && x.customEstimate > 0) return n + x.customEstimate
      return n + calculateIndicativeLineTotal(x.product, x.quantity, x.variant)
    }, 0),
  }), [cart, wishlist, coupon])

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>
}

export function useShopOptional() {
  return useContext(ShopContext)
}

export function useShop() {
  const value = useShopOptional()
  if (!value) throw new Error('useShop must be used inside ShopProvider')
  return value
}
