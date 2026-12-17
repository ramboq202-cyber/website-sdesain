import { motion } from 'framer-motion'
import { ArrowRight, BadgeCheck, Truck, Headphones, ShieldCheck, Printer, Layers, Zap, ChevronRight, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { products as demoProducts, formatRupiah } from '../data'
import { useCatalog } from '../lib/catalog'

const trustItems = [
  { Icon: Printer, title: 'Pilihan Produk Beragam', sub: 'Berbagai kebutuhan dalam satu tempat' },
  { Icon: Layers, title: 'Bisa Custom', sub: 'Ukuran dan bahan sesuai kebutuhan' },
  { Icon: Headphones, title: 'Bantuan Pemesanan', sub: 'Konsultasikan kebutuhan cetak' },
  { Icon: ShieldCheck, title: 'Informasi Transparan', sub: 'Detail pesanan dikonfirmasi dahulu' },
]

export function Home() {
  const { products, categories, loading, error } = useCatalog()
  const featured = products.filter(p => p.priceKnown !== undefined || true).slice(0, 4)
  const heroImages = demoProducts.slice(0, 3)
  return <div className="home-page">
    <section className="hero wrap">
      <div className="hero-copy">
        <span className="eyebrow"><Sparkles size={14}/> SDESAIN PERCETAKAN</span>
        <h1>Buat Brand Lebih Berkesan <span>Lewat Hasil Cetak.</span></h1>
        <p>Dari stiker dan label hingga kemasan serta media promosi, temukan kebutuhan cetak untuk bisnis, event, dan aktivitas Anda.</p>
        <div className="hero-points"><span><Zap/>Pilihan produk beragam</span><span><BadgeCheck/>Opsi custom</span><span><Truck/>Konsultasi kebutuhan</span></div>
        <div className="hero-buttons"><Link className="btn btn-primary" to="/produk">Jelajahi Katalog <ArrowRight size={17}/></Link><Link className="btn btn-whatsapp" to="/kontak">Konsultasi Cetak <ChevronRight size={17}/></Link></div>
        <div className="hero-note">Ceritakan kebutuhan Anda — kami bantu temukan pilihan cetak yang sesuai.</div>
      </div>
      <motion.div className="hero-art hero-photo-art" initial={{opacity:0,y:22}} animate={{opacity:1,y:0}} transition={{duration:.7}} aria-label="Contoh produk percetakan">
        <div className="hero-photo-main"><img src={heroImages[0].image} alt="Contoh produk stiker dan label" fetchPriority="high"/><span>STICKER & LABEL</span></div>
        <div className="hero-photo-secondary"><img src={heroImages[1].image} alt="Contoh kemasan custom" loading="lazy"/><span>PACKAGING</span></div>
        <div className="hero-photo-tertiary"><img src={heroImages[2].image} alt="Contoh kartu nama" loading="lazy"/><span>BUSINESS PRINT</span></div>
        <div className="hero-photo-stamp"><strong>IDE</strong><span>JADI NYATA</span></div>
      </motion.div>
    </section>
    <section className="trust-strip wrap" aria-label="Keunggulan layanan">{trustItems.map(({Icon,title,sub})=><div className="trust-item" key={title}><Icon/><div><b>{title}</b><small>{sub}</small></div></div>)}</section>
    <section className="section wrap"><div className="section-heading"><span className="eyebrow">PILIH KEBUTUHAN CETAK</span><h2>Kategori Produk</h2><p>Temukan solusi cetak yang sesuai dengan kebutuhan Anda.</p></div><div className="category-grid">{categories.map(c=><Link to="/produk" className="category-card" key={c.name}><span className="category-symbol" aria-hidden="true">{c.icon}</span><b>{c.name}</b><small>{c.description}</small><span className="category-arrow"><ArrowRight size={15}/></span></Link>)}</div></section>
    <section className="promo-band wrap"><div className="promo-icon">✦</div><div><b>Punya kebutuhan cetak khusus?</b><span>Diskusikan ukuran, bahan, finishing, dan jumlah pesanan sebelum melakukan pemesanan.</span></div><Link to="/kontak" className="btn btn-light">Hubungi Kami <ArrowRight size={16}/></Link></section>
    <section className="section wrap"><div className="section-title-row"><div><span className="eyebrow">REFERENSI PRODUK</span><h2>Produk Pilihan</h2><p>Lihat beberapa contoh produk yang dapat disesuaikan.</p></div><Link className="text-link" to="/produk">Lihat Semua Produk <ChevronRight size={17}/></Link></div>{loading ? <div className="empty-state">Memuat produk pilihan...</div> : error ? <div className="empty-state" role="alert">{error}</div> : featured.length ? <div className="product-grid">{featured.map(p=><Link to={'/produk/'+p.id} className="product-card" key={p.id}><div className="product-image"><img src={p.image} alt={p.name} loading="lazy"/>{p.badge&&<span className="product-badge">{p.badge}</span>}</div><div className="product-info"><small>{p.category}</small><b>{p.name}</b><strong>{p.priceKnown === false ? "Hubungi untuk harga" : `Mulai ${formatRupiah(p.price)}`}</strong><span className="product-cta">Lihat Detail <ArrowRight size={14}/></span></div></Link>)}</div> : <div className="empty-state">Produk pilihan sedang disiapkan. Silakan kembali lagi.</div>}<p className="demo-disclaimer">Harga dan spesifikasi mengikuti data katalog SDESAIN. Produk dengan harga penawaran akan dikonfirmasi sebelum pesanan disetujui.</p></section>
    <section className="why-section"><div className="wrap why-grid"><div className="why-visual"><div className="why-sheet"><div className="sheet-logo">S</div><b>YOUR BRAND<br/>STARTS HERE</b><span>PRINT • DESIGN • CREATE</span></div><div className="why-orbit"/></div><div className="why-copy"><span className="eyebrow">KENAPA MEMILIH SDESAIN?</span><h2>Ide Anda, Kami Bantu Wujudkan.</h2><p>Setiap kebutuhan cetak punya karakter berbeda. Pilih produk, tentukan kebutuhan, lalu konsultasikan detailnya bersama tim SDESAIN.</p><ul><li><BadgeCheck/> Pilihan produk untuk berbagai kebutuhan</li><li><BadgeCheck/> Opsi ukuran, bahan, dan finishing</li><li><BadgeCheck/> Dapat konsultasi sebelum pemesanan</li><li><BadgeCheck/> Informasi pesanan dikonfirmasi terlebih dahulu</li></ul><Link to="/tentang-kami" className="btn btn-primary">Kenali SDESAIN <ArrowRight size={16}/></Link></div><div className="help-card"><Headphones/><b>Butuh Bantuan?</b><span>Ceritakan kebutuhan cetak Anda kepada kami.</span><Link to="/kontak" className="btn btn-whatsapp">Mulai Konsultasi</Link></div></div></section>
  </div>
}
