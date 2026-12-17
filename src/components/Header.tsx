import { Heart, Search, ShoppingCart, UserRound, Menu, X, ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useShop } from '../store'
export function Header(){
 const {cartCount,wishlist}=useShop();const [open,setOpen]=useState(false)
 const links=[['Home','/'],['Produk','/produk'],['Portfolio','/portfolio'],['Tentang Kami','/tentang-kami'],['Blog','/blog'],['Outlet','/outlet'],['FAQ','/faq'],['Kontak','/kontak']]
 return <header className="site-header"><div className="header-inner"><Link to="/" className="brand"><span className="brand-mark">S</span><span className="brand-name">SDESAIN<small>PERCETAKAN</small></span><i></i><span className="brand-tagline">Solusi Cetak Lengkap<br/>untuk Bisnis, Event, dan Kebutuhan Anda</span></Link>
 <button className="mobile-menu" onClick={()=>setOpen(!open)} aria-label="Buka menu">{open?<X/>:<Menu/>}</button>
 <nav className={open?'nav-links open':'nav-links'}>{links.map(([label,path])=><NavLink onClick={()=>setOpen(false)} key={path} to={path} end={path==='/'}>{label}{label==='Produk'&&<ChevronDown size={12}/>}</NavLink>)}</nav>
 <div className="header-actions"><Link to="/produk" aria-label="Cari produk"><Search/></Link><Link to="/wishlist" aria-label="Wishlist" className="action-count"><Heart/><em>{wishlist.length}</em></Link><Link to="/keranjang" aria-label="Keranjang" className="action-count"><ShoppingCart/><em>{cartCount}</em></Link><Link to="/akun" aria-label="Akun"><UserRound/></Link></div>
 </div></header>
}
