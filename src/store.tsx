import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import type { Product } from './data'
export type CartItem = { key:string; product:Product; quantity:number; variant:Record<string,string> }
type ShopContextValue = { cart:CartItem[]; wishlist:string[]; addToCart:(product:Product,quantity:number,variant:Record<string,string>)=>void; removeFromCart:(key:string)=>void; updateQuantity:(key:string,quantity:number)=>void; toggleWishlist:(id:string)=>void; cartCount:number; cartTotal:number }
const ShopContext = createContext<ShopContextValue | null>(null)
export function ShopProvider({children}:{children:ReactNode}) {
  const [cart,setCart] = useState<CartItem[]>(()=>JSON.parse(localStorage.getItem('sdesain-cart')||'[]'))
  const [wishlist,setWishlist] = useState<string[]>(()=>JSON.parse(localStorage.getItem('sdesain-wishlist')||'[]'))
  const persistCart=(items:CartItem[])=>{setCart(items);localStorage.setItem('sdesain-cart',JSON.stringify(items))}
  const addToCart=(product:Product,quantity:number,variant:Record<string,string>)=>{
    const key=product.id+'-'+Object.values(variant).join('-')
    const found=cart.find(x=>x.key===key)
    persistCart(found?cart.map(x=>x.key===key?{...x,quantity:x.quantity+quantity}:x):[...cart,{key,product,quantity,variant}])
  }
  const removeFromCart=(key:string)=>persistCart(cart.filter(x=>x.key!==key))
  const updateQuantity=(key:string,quantity:number)=>persistCart(cart.map(x=>x.key===key?{...x,quantity:Math.max(1,quantity)}:x))
  const toggleWishlist=(id:string)=>{const next=wishlist.includes(id)?wishlist.filter(x=>x!==id):[...wishlist,id];setWishlist(next);localStorage.setItem('sdesain-wishlist',JSON.stringify(next))}
  const value=useMemo(()=>({cart,wishlist,addToCart,removeFromCart,updateQuantity,toggleWishlist,cartCount:cart.reduce((n,x)=>n+x.quantity,0),cartTotal:cart.reduce((n,x)=>n+x.quantity*x.product.price,0)}),[cart,wishlist])
  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>
}
export function useShop(){const value=useContext(ShopContext);if(!value)throw new Error('useShop must be used inside ShopProvider');return value}
