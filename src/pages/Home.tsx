import { motion } from 'framer-motion'
import { ArrowRight, BadgeCheck, Truck, Headphones, ShieldCheck, Printer, Layers, Zap, MessageCircle, ChevronRight, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { categories, products, formatRupiah } from '../data'

const trustItems = [
  { Icon: Printer, title: 'Produksi Sendiri', sub: 'Kualitas & waktu terjamin' },
  { Icon: Layers, title: 'Pilihan Produk Lengkap', sub: 'Satu tempat, banyak solusi' },
  { Icon: Headphones, title: 'Layanan Responsif', sub: 'Siap bantu & konsultasi' },
  { Icon: ShieldCheck, title: 'Transaksi Aman', sub: 'Mudah, cepat, dan terpercaya' },
]

export function Home() {
  const featured = products.slice(0, 4)
  return <div className="home-page">
    <section className="hero wrap">
      <div className="hero-copy">
        <span className="eyebrow"><Sparkles size={14}/> PERCETAKAN PROFESIONAL & TERPERCAYA</span>
        <h1>Cetak Berkualitas<br/><span>untuk Semua Kebutuhan</span></h1>
        <p>Mulai dari stiker, label, kemasan, kartu nama, brosur, hingga media promosi bisnis Anda.</p>
        <div className="hero-points"><span><Zap/>Proses Cepat</span><span><BadgeCheck/>Hasil Berkualitas</span><span><Truck/>Kirim ke Seluruh Indonesia</span></div>
        <div className="hero-buttons"><Link className="btn btn-primary" to="/produk">Lihat Katalog Produk <ArrowRight size={17}/></Link><a className="btn btn-whatsapp" href="https://wa.me/" target="_blank" rel="noreferrer"><MessageCircle size={17}/> Konsultasi WhatsApp</a></div>
        <div className="hero-note">Partner cetak untuk brand yang ingin tampil lebih berkesan.</div>
      </div>
      <motion.div className="hero-art" initial={{opacity:0,y:22}} animate={{opacity:1,y:0}} transition={{duration:.7}}>
        <div className="hero-glow"/><div className="hero-product product-bag"><span>S</span><b>SDESAIN</b><small>PERCETAKAN</small></div><div className="hero-product product-box"><span>S</span><b>PRINT<br/>YOUR BRAND</b></div><div className="hero-product product-roll"><span>S</span><b>STICKER</b></div><div className="hero-product product-card"><b>S</b><span>CREATIVE PRINT</span></div><div className="hero-stamp">PRINT<br/><strong>BETTER.</strong></div>
      </motion.div>
    </section>
    <section className="trust-strip wrap">{trustItems.map(({Icon,title,sub})=><div className="trust-item" key={title}><Icon/><div><b>{title}</b><small>{sub}</small></div></div>)}</section>
    <section className="section wrap"><div className="section-heading"><span className="eyebrow">PILIH KEBUTUHAN CETAK</span><h2>Kategori Produk</h2><p>Temukan solusi cetak yang sesuai dengan kebutuhan Anda.</p></div><div className="category-grid">{categories.map(c=><Link to="/produk" className="category-card" key={c.name}><span className="category-symbol">{c.icon}</span><b>{c.name}</b><small>{c.description}</small><span className="category-arrow"><ArrowRight size={15}/></span></Link>)}</div></section>
    <section className="promo-band wrap"><div className="promo-icon">✦</div><div><b>Promo Spesial SDESAIN</b><span>Dapatkan penawaran menarik untuk berbagai produk pilihan.</span></div><Link to="/produk" className="btn btn-light">Lihat Produk <ArrowRight size={16}/></Link></section>
    <section className="section wrap"><div className="section-title-row"><div><span className="eyebrow">PILIHAN FAVORIT</span><h2>Produk Unggulan</h2><p>Produk pilihan untuk membuat brand Anda semakin dikenal.</p></div><Link className="text-link" to="/produk">Lihat Semua Produk <ChevronRight size={17}/></Link></div><div className="product-grid">{featured.map(p=><Link to={'/produk/'+p.id} className="product-card" key={p.id}><div className="product-image"><img src={p.image} alt={p.name}/>{p.badge&&<span className="product-badge">{p.badge}</span>}</div><div className="product-info"><small>{p.category}</small><b>{p.name}</b><strong>Mulai {formatRupiah(p.price)} <small>/ {p.unit}</small></strong><span className="product-cta">Lihat Detail <ArrowRight size={14}/></span></div></Link>)}</div></section>
    <section className="why-section"><div className="wrap why-grid"><div className="why-visual"><div className="why-sheet"><div className="sheet-logo">S</div><b>YOUR BRAND<br/>STARTS HERE</b><span>PRINT • DESIGN • CREATE</span></div><div className="why-orbit"/></div><div className="why-copy"><span className="eyebrow">KENAPA MEMILIH KAMI?</span><h2>Ide Anda, Kami Cetak dengan Sepenuh Hati.</h2><p>Kami membantu bisnis, komunitas, dan individu menghadirkan kebutuhan cetak yang berkualitas dengan proses yang mudah.</p><ul><li><BadgeCheck/> Kualitas cetak premium</li><li><BadgeCheck/> Pengerjaan cepat & tepat waktu</li><li><BadgeCheck/> Pilihan material dan finishing</li><li><BadgeCheck/> Dukungan tim profesional</li></ul><Link to="/tentang-kami" className="btn btn-primary">Kenali SDESAIN <ArrowRight size={16}/></Link></div><div className="help-card"><Headphones/><b>Butuh Bantuan?</b><span>Konsultasi kebutuhan cetak Anda.</span><a href="https://wa.me/" target="_blank" rel="noreferrer" className="btn btn-whatsapp">Chat via WhatsApp</a></div></div></section>
  </div>
}