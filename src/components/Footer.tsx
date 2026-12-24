import { Link } from 'react-router-dom'
import { Instagram, Facebook, Youtube, MapPin, Mail, Phone, Clock } from 'lucide-react'
import { resolveWhatsappNumber, useSiteSettings } from '../lib/settings'

export function Footer() {
  const { settings } = useSiteSettings()
  const c = settings.contact_public
  const wa = resolveWhatsappNumber(c)

  return (
    <footer className="footer">
      <div className="footer-main">
        <div className="footer-brand">
          <Link to="/" className="brand footer-logo" aria-label="SDESAIN Percetakan — Beranda">
            <img
              className="brand-logo brand-logo-footer"
              src="/assets/brand/logo-horizontal.webp"
              alt="SDESAIN Percetakan"
              width="2048"
              height="512"
            />
          </Link>
          <p>{settings.site_general.tagline || 'Solusi cetak lengkap dan terpercaya untuk kebutuhan bisnis, promosi, dan event Anda.'}</p>
          <div className="socials">
            {c.instagram_url && <a href={c.instagram_url} target="_blank" rel="noopener noreferrer" aria-label="Instagram"><Instagram /></a>}
            {c.facebook_url && <a href={c.facebook_url} target="_blank" rel="noopener noreferrer" aria-label="Facebook"><Facebook /></a>}
            {c.youtube_url && <a href={c.youtube_url} target="_blank" rel="noopener noreferrer" aria-label="Youtube"><Youtube /></a>}
            {!c.instagram_url && !c.facebook_url && !c.youtube_url && (
              <span className="footer-social-note">Tautan media sosial diatur melalui Dashboard Admin.</span>
            )}
          </div>
        </div>
        <div>
          <h4>Produk</h4>
          <Link to="/produk?kategori=Stiker+%26+Label">Stiker & Label</Link>
          <Link to="/produk?kategori=Kemasan+%26+Packaging">Kemasan & Packaging</Link>
          <Link to="/produk?kategori=Kartu+Nama">Kartu Nama</Link>
          <Link to="/produk?kategori=Brosur+%26+Flyer">Brosur & Flyer</Link>
          <Link to="/produk?kategori=Banner+%26+Media+Promosi">Banner & Media Promosi</Link>
        </div>
        <div>
          <h4>Informasi</h4>
          <Link to="/tentang-kami">Tentang Kami</Link>
          <Link to="/portfolio">Portfolio</Link>
          <Link to="/blog">Blog & Artikel</Link>
          <Link to="/outlet">Outlet</Link>
          <Link to="/faq">FAQ</Link>
        </div>
        <div>
          <h4>Layanan</h4>
          <Link to="/custom">Kalkulator Cetak Custom</Link>
          <Link to="/lacak-pesanan">Lacak Pesanan</Link>
          <Link to="/ulasan-komplain">Ulasan & Komplain</Link>
          <Link to="/pembayaran">Info Pembayaran</Link>
          <Link to="/kontak">Hubungi Kami</Link>
        </div>
        <div>
          <h4>Hubungi Kami</h4>
          <p><Phone size={15} /> {c.phone || wa || 'Nomor kontak resmi menunggu konfirmasi'}</p>
          <p><Mail size={15} /> {c.email || 'Email resmi menunggu konfirmasi'}</p>
          <p><MapPin size={15} /> {c.address || 'Alamat outlet ditampilkan setelah diverifikasi'}</p>
          {c.opening_hours && <p><Clock size={15} /> {c.opening_hours}</p>}
        </div>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} {settings.site_general.brand_name || 'SDESAIN Percetakan'}. All rights reserved.</span>
        <span className="footer-legal-links">
          <Link to="/privasi">Kebijakan Privasi</Link>
          {' · '}
          <Link to="/syarat-ketentuan">Syarat & Ketentuan</Link>
        </span>
      </div>
    </footer>
  )
}
