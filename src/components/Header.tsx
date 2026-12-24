import { Heart, Search, ShoppingCart, UserRound, Menu, X, ChevronDown, PackageSearch } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useShop } from '../store'
import { useSiteSettings } from '../lib/settings'

export function Header() {
  const { cartCount, wishlist } = useShop()
  const { settings } = useSiteSettings()
  const [open, setOpen] = useState(false)
  const links = settings.navigation_config.links?.length
    ? settings.navigation_config.links
    : [
        { label: 'Home', path: '/' },
        { label: 'Produk', path: '/produk' },
        { label: 'Kalkulator', path: '/custom' },
        { label: 'Portfolio', path: '/portfolio' },
        { label: 'Blog', path: '/blog' },
        { label: 'Tentang Kami', path: '/tentang-kami' },
        { label: 'FAQ', path: '/faq' },
        { label: 'Kontak', path: '/kontak' },
      ]

  return (
    <header className="site-header">
      <div className="header-inner">
        <Link to="/" className="brand" aria-label="SDESAIN Percetakan — Beranda">
          <img
            className="brand-logo brand-logo-header"
            src="/assets/brand/logo-horizontal.webp"
            alt="SDESAIN Percetakan"
            width="2048"
            height="512"
          />
          <i />
          <span className="brand-tagline">
            Solusi Cetak Lengkap<br />untuk Bisnis, Event, dan Kebutuhan Anda
          </span>
        </Link>
        <button
          className="mobile-menu"
          onClick={() => setOpen(!open)}
          aria-label={open ? 'Tutup menu' : 'Buka menu'}
          aria-expanded={open}
        >
          {open ? <X /> : <Menu />}
        </button>
        <nav className={open ? 'nav-links open' : 'nav-links'} aria-label="Navigasi utama">
          {links.map(link => (
            <NavLink onClick={() => setOpen(false)} key={link.path + link.label} to={link.path} end={link.path === '/'}>
              {link.label}
              {link.path === '/produk' && <ChevronDown size={12} />}
            </NavLink>
          ))}
        </nav>
        <div className="header-actions">
          <Link to="/produk" aria-label="Cari produk"><Search /></Link>
          <Link to="/lacak-pesanan" aria-label="Lacak pesanan"><PackageSearch /></Link>
          <Link to="/wishlist" aria-label={`Wishlist, ${wishlist.length} item`} className="action-count">
            <Heart /><em>{wishlist.length}</em>
          </Link>
          <Link to="/keranjang" aria-label={`Keranjang, ${cartCount} item`} className="action-count">
            <ShoppingCart /><em>{cartCount}</em>
          </Link>
          <Link to="/akun" aria-label="Akun"><UserRound /></Link>
        </div>
      </div>
    </header>
  )
}
