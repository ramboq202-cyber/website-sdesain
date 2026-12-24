import { Link } from 'react-router-dom'
import { ArrowLeft, SearchX } from 'lucide-react'

export function NotFound(){
  return <section className="wrap page-wrap not-found-page">
    <div className="not-found-card">
      <span className="not-found-icon"><SearchX size={34}/></span>
      <span className="eyebrow">HALAMAN TIDAK TERSEDIA</span>
      <h1>Halaman tidak ditemukan</h1>
      <p>Alamat yang Anda buka tidak tersedia atau mungkin sudah berubah. Silakan kembali ke beranda atau jelajahi katalog produk.</p>
      <div className="hero-buttons">
        <Link className="btn btn-primary" to="/"><ArrowLeft size={16}/> Kembali ke Beranda</Link>
        <Link className="btn btn-whatsapp" to="/produk">Lihat Katalog</Link>
      </div>
    </div>
  </section>
}
