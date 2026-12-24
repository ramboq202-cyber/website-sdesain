import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowRight, BadgeCheck, Truck, Headphones, ShieldCheck, Printer, Layers,
  Zap, ChevronRight, ChevronLeft, Sparkles, Calculator, Upload, CheckCircle2,
  Package, Star, ChevronDown, MessageCircle,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { getProductPriceLabel } from '../data'
import { useCatalog } from '../lib/catalog'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { buildWhatsAppUrl, resolveWhatsappNumber, useSiteSettings } from '../lib/settings'
import { usePageSeo } from '../lib/seo'

const trustItems = [
  { Icon: Printer, title: 'Pilihan Produk Beragam', sub: 'Stiker, packaging, offset & large format' },
  { Icon: Layers, title: 'Kustomisasi Penuh', sub: 'Ukuran, bahan, dan finishing fleksibel' },
  { Icon: Headphones, title: 'Pendampingan Desain', sub: 'Review file & konsultasi sebelum cetak' },
  { Icon: ShieldCheck, title: 'Transparan & Aman', sub: 'Spesifikasi & harga dikonfirmasi resmi' },
]

const printingServices = [
  { Icon: Sparkles, title: 'Custom Sticker & Label', desc: 'Die cut, kiss cut, label roll dengan bahan vinyl, anti air, transparan, hingga chrome.', to: '/custom?tab=sticker', tag: 'Terfavorit' },
  { Icon: Layers, title: 'Large Format Printing', desc: 'Banner flexi, vinyl outdoor, sticker meteran, backlit, dan media promosi skala besar.', to: '/custom?tab=large-format', tag: 'Hitung m²' },
  { Icon: Package, title: 'Packaging & Offset', desc: 'Box kemasan custom, kartu nama, brosur, katalog, agenda, dan kebutuhan branding.', to: '/produk', tag: 'Bisnis' },
  { Icon: Calculator, title: 'Kalkulator Estimasi', desc: 'Simulasikan ukuran, bahan, finishing, dan diskon volume sebelum mengajukan pesanan.', to: '/custom', tag: 'Instan' },
]

const processSteps = [
  { step: '01', Icon: Calculator, title: 'Pilih & Hitung', desc: 'Tentukan produk dari katalog atau gunakan kalkulator custom untuk estimasi ukuran dan jumlah.' },
  { step: '02', Icon: Upload, title: 'Kirim Desain', desc: 'Unggah file siap cetak atau minta bantuan penyesuaian desain bersama tim SDESAIN.' },
  { step: '03', Icon: CheckCircle2, title: 'Konfirmasi & Produksi', desc: 'Pesanan masuk ke antrean produksi setelah detail spesifikasi dan pembayaran diverifikasi.' },
  { step: '04', Icon: Truck, title: 'QC & Pengiriman', desc: 'Setiap pesanan melalui pemeriksaan kualitas lalu dikirim atau siap diambil di outlet.' },
]

type PortfolioPreview = { id: string; title: string; slug: string; description: string | null; images: string[] }
type BlogPreview = { id: string; title: string; slug: string; excerpt: string | null; published_at: string | null; cover_image_path: string | null }
type ReviewPreview = { id: string; rating: number; review_text: string | null; created_at: string }
type FaqPreview = { id: string; category: string; question: string; answer: string }

export function Home() {
  const { settings } = useSiteSettings()
  const { products, categories, loading, error } = useCatalog()
  const [slideIndex, setSlideIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [openFaq, setOpenFaq] = useState<string | null>(null)
  const [portfolio, setPortfolio] = useState<PortfolioPreview[]>([])
  const [blogs, setBlogs] = useState<BlogPreview[]>([])
  const [reviews, setReviews] = useState<ReviewPreview[]>([])
  const [faqs, setFaqs] = useState<FaqPreview[]>([])

  usePageSeo({
    title: settings.seo_config.default_title,
    description: settings.seo_config.default_description,
    canonicalPath: '/',
    baseUrl: settings.seo_config.canonical_base_url,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'LocalBusiness',
      name: settings.site_general.brand_name,
      description: settings.seo_config.default_description,
      url: settings.seo_config.canonical_base_url,
    },
  })

  const slides = settings.homepage_config.slides?.length ? settings.homepage_config.slides : []

  useEffect(() => {
    if (paused || slides.length <= 1) return
    const timer = window.setInterval(() => {
      setSlideIndex(current => (current + 1) % slides.length)
    }, 6000)
    return () => window.clearInterval(timer)
  }, [paused, slides.length])

  useEffect(() => {
    if (!supabase || !isSupabaseConfigured) return
    let active = true
    void Promise.all([
      supabase.from('portfolio_projects').select('id,title,slug,description,images').eq('is_published', true).order('is_featured', { ascending: false }).order('created_at', { ascending: false }).limit(4),
      supabase.from('blog_posts').select('id,title,slug,excerpt,published_at,cover_image_path').eq('status', 'published').order('published_at', { ascending: false }).limit(3),
      supabase.from('reviews').select('id,rating,review_text,created_at').eq('is_visible', true).order('created_at', { ascending: false }).limit(3),
      supabase.from('faqs').select('id,category,question,answer').eq('is_published', true).order('sort_order').limit(4),
    ]).then(([pRes, bRes, rRes, fRes]) => {
      if (!active) return
      if (!pRes.error && pRes.data) setPortfolio(pRes.data as PortfolioPreview[])
      if (!bRes.error && bRes.data) setBlogs(bRes.data as BlogPreview[])
      if (!rRes.error && rRes.data) setReviews(rRes.data as ReviewPreview[])
      if (!fRes.error && fRes.data) setFaqs(fRes.data as FaqPreview[])
    }, () => {})
    return () => { active = false }
  }, [])

  const featured = products.filter(p => p.badge).slice(0, 4)
  const displayProducts = featured.length ? featured : products.slice(0, 4)
  const activeSlide = slides[slideIndex] || slides[0]
  const waUrl = buildWhatsAppUrl(
    resolveWhatsappNumber(settings.contact_public),
    'Halo SDESAIN Percetakan, saya ingin mulai konsultasi pemesanan cetak.',
  )

  return (
    <div className="home-page">
      {/* Futuristic Hero with Carousel */}
      <section
        className="hero hero-futuristic wrap"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        aria-label="Sorotan SDESAIN Percetakan"
      >
        <div className="hero-grid-bg" aria-hidden="true" />
        <div className="hero-copy">
          <AnimatePresence mode="wait">
            <motion.div
              key={slideIndex}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.38 }}
            >
              <span className="eyebrow">
                <Sparkles size={14} /> {activeSlide?.eyebrow || settings.homepage_config.hero_eyebrow}
              </span>
              <h1>
                {activeSlide?.title || settings.homepage_config.hero_title}
              </h1>
              <p>{activeSlide?.subtitle || settings.homepage_config.hero_subtitle}</p>
            </motion.div>
          </AnimatePresence>

          <div className="hero-points">
            <span><Zap /> Kalkulator custom</span>
            <span><BadgeCheck /> Bahan & finishing lengkap</span>
            <span><Truck /> Pengiriman seluruh Indonesia</span>
          </div>
          <div className="hero-buttons">
            <Link className="btn btn-primary btn-cta-glow" to={settings.homepage_config.primary_cta_url || '/produk'}>
              {settings.homepage_config.primary_cta_label || 'START YOUR ORDER'} <ArrowRight size={17} />
            </Link>
            <Link className="btn btn-outline-light" to={settings.homepage_config.secondary_cta_url || '/custom'}>
              <Calculator size={16} /> {settings.homepage_config.secondary_cta_label || 'Kalkulator Harga'}
            </Link>
          </div>
          {slides.length > 1 && (
            <div className="hero-carousel-controls" aria-label="Navigasi slide hero">
              <button
                type="button"
                className="carousel-arrow"
                aria-label="Slide sebelumnya"
                onClick={() => setSlideIndex(current => (current - 1 + slides.length) % slides.length)}
              >
                <ChevronLeft size={16} />
              </button>
              <div className="carousel-dots">
                {slides.map((s, idx) => (
                  <button
                    key={s.title + idx}
                    type="button"
                    className={idx === slideIndex ? 'active' : ''}
                    aria-label={`Tampilkan slide ${idx + 1}: ${s.title}`}
                    aria-pressed={idx === slideIndex}
                    onClick={() => setSlideIndex(idx)}
                  />
                ))}
              </div>
              <button
                type="button"
                className="carousel-arrow"
                aria-label="Slide berikutnya"
                onClick={() => setSlideIndex(current => (current + 1) % slides.length)}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </div>

        <motion.div
          className="hero-art hero-showcase"
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6 }}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={slideIndex}
              className="hero-showcase-frame"
              initial={{ opacity: 0, scale: 1.03 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45 }}
            >
              <img
                src={activeSlide?.image_url || 'https://images.unsplash.com/photo-1614036634955-ae5e4b7a6b3b?auto=format&fit=crop&w=1200&q=85'}
                alt={activeSlide?.title || 'Contoh hasil cetak SDESAIN'}
                fetchPriority="high"
              />
              <span className="hero-showcase-badge">{activeSlide?.badge || 'SDESAIN STUDIO'}</span>
            </motion.div>
          </AnimatePresence>
          <div className="hero-floating-stat">
            <strong>01</strong>
            <span>Digital &amp; Large Format</span>
          </div>
          <div className="hero-photo-stamp">
            <strong>PRO</strong>
            <span>PRINT QUALITY</span>
          </div>
        </motion.div>
      </section>

      {/* Trust strip */}
      <section className="trust-strip wrap" aria-label="Keunggulan layanan">
        {trustItems.map(({ Icon, title, sub }) => (
          <div className="trust-item" key={title}>
            <Icon />
            <div><b>{title}</b><small>{sub}</small></div>
          </div>
        ))}
      </section>

      {/* Featured Categories */}
      <section className="section wrap">
        <div className="section-heading">
          <span className="eyebrow">PILIH KEBUTUHAN CETAK</span>
          <h2>Kategori Produk</h2>
          <p>Temukan solusi cetak yang sesuai dengan kebutuhan bisnis, event, dan personal Anda.</p>
        </div>
        <div className="category-grid">
          {categories.map(c => (
            <Link to={`/produk?kategori=${encodeURIComponent(c.name)}`} className="category-card" key={c.name}>
              <span className="category-symbol" aria-hidden="true">{c.icon}</span>
              <b>{c.name}</b>
              <small>{c.description}</small>
              <span className="category-arrow"><ArrowRight size={15} /></span>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Printing Services */}
      <section className="section wrap">
        <div className="section-title-row">
          <div>
            <span className="eyebrow">LAYANAN UTAMA</span>
            <h2>Layanan Percetakan &amp; Kalkulator</h2>
            <p>Mulai dari label produk hingga media promosi luar ruang dengan spesifikasi presisi.</p>
          </div>
          <Link className="text-link" to="/custom">Buka Kalkulator <ChevronRight size={17} /></Link>
        </div>
        <div className="services-grid">
          {printingServices.map(({ Icon, title, desc, to, tag }, index) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.4, delay: index * 0.06 }}
            >
              <Link to={to} className="service-card">
                <div className="service-card-top">
                  <span className="service-icon"><Icon size={20} /></span>
                  <span className="service-tag">{tag}</span>
                </div>
                <h3>{title}</h3>
                <p>{desc}</p>
                <span className="service-link">Mulai sekarang <ArrowRight size={14} /></span>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Promo banner */}
      <section className="promo-band promo-band-dark wrap">
        <div className="promo-icon">✦</div>
        <div>
          <b>{settings.homepage_config.promo_title}</b>
          <span>{settings.homepage_config.promo_subtitle}</span>
        </div>
        <div className="promo-actions">
          <Link to="/custom" className="btn btn-cyan">Hitung Estimasi <Calculator size={16} /></Link>
          <Link to="/kontak" className="btn btn-light">Hubungi Kami <ArrowRight size={16} /></Link>
        </div>
      </section>

      {/* Best-selling / Featured Products */}
      <section className="section wrap">
        <div className="section-title-row">
          <div>
            <span className="eyebrow">REFERENSI PRODUK</span>
            <h2>Produk Pilihan</h2>
            <p>Produk unggulan SDESAIN yang siap dikonfigurasi sesuai kebutuhan Anda.</p>
          </div>
          <Link className="text-link" to="/produk">Lihat Semua Produk <ChevronRight size={17} /></Link>
        </div>
        {loading ? (
          <div className="empty-state">Memuat produk pilihan...</div>
        ) : error ? (
          <div className="empty-state" role="alert">{error}</div>
        ) : displayProducts.length ? (
          <div className="product-grid">
            {displayProducts.map(p => (
              <Link to={'/produk/' + p.id} className="product-card" key={p.id}>
                <div className="product-image">
                  <img src={p.image} alt={p.name} loading="lazy" />
                  {p.badge && <span className="product-badge">{p.badge}</span>}
                </div>
                <div className="product-info">
                  <small>{p.category}</small>
                  <b>{p.name}</b>
                  <strong>{getProductPriceLabel(p)}</strong>
                  <span className="product-cta">Lihat Detail <ArrowRight size={14} /></span>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            Produk pilihan sedang disiapkan di Dashboard Admin. Sementara itu Anda dapat mencoba{' '}
            <Link to="/custom" className="inline-link">Kalkulator Cetak Custom</Link>.
          </div>
        )}
        <p className="demo-disclaimer">
          Harga dan spesifikasi mengikuti data katalog SDESAIN. Produk dengan harga penawaran akan dikonfirmasi sebelum pesanan disetujui.
        </p>
      </section>

      {/* Printing Process Explanation */}
      <section className="section process-section">
        <div className="wrap">
          <div className="section-heading">
            <span className="eyebrow">ALUR PEMESANAN</span>
            <h2>Cara Kerja Cetak di SDESAIN</h2>
            <p>Proses transparan dari simulasi hingga hasil cetak tiba di tangan Anda.</p>
          </div>
          <div className="process-grid">
            {processSteps.map(({ step, Icon, title, desc }, i) => (
              <motion.div
                className="process-card"
                key={step}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: i * 0.08 }}
              >
                <span className="process-step">{step}</span>
                <span className="process-icon"><Icon size={20} /></span>
                <h3>{title}</h3>
                <p>{desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose SDESAIN */}
      <section className="why-section">
        <div className="wrap why-grid">
          <div className="why-visual">
            <div className="why-sheet">
              <img src="/assets/brand/logo-bulat.webp" alt="Logo SDESAIN Percetakan" className="why-logo-img" width="76" height="76" />
              <b>YOUR BRAND<br />STARTS HERE</b>
              <span>PRINT • DESIGN • CREATE</span>
            </div>
            <div className="why-orbit" />
          </div>
          <div className="why-copy">
            <span className="eyebrow">KENAPA MEMILIH SDESAIN?</span>
            <h2>Ide Anda, Kami Bantu Wujudkan.</h2>
            <p>Setiap kebutuhan cetak punya karakter berbeda. Pilih produk, atur spesifikasi, lalu konfirmasikan detailnya bersama tim SDESAIN sebelum masuk produksi.</p>
            <ul>
              <li><BadgeCheck /> Pilihan produk untuk UMKM, brand &amp; korporasi</li>
              <li><BadgeCheck /> Opsi ukuran, bahan, dan finishing lengkap</li>
              <li><BadgeCheck /> Bisa unggah desain atau minta bantuan desain</li>
              <li><BadgeCheck /> Pelacakan status pembayaran, produksi &amp; pengiriman</li>
            </ul>
            <Link to="/tentang-kami" className="btn btn-primary">Kenali SDESAIN <ArrowRight size={16} /></Link>
          </div>
          <div className="help-card">
            <Headphones />
            <b>Butuh Bantuan?</b>
            <span>Ceritakan kebutuhan cetak Anda kepada tim kami untuk rekomendasi bahan dan estimasi terbaik.</span>
            {waUrl ? (
              <a href={waUrl} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp">
                <MessageCircle size={16} /> Chat WhatsApp
              </a>
            ) : (
              <Link to="/kontak" className="btn btn-whatsapp">Mulai Konsultasi</Link>
            )}
          </div>
        </div>
      </section>

      {/* Portfolio Preview */}
      {portfolio.length > 0 && (
        <section className="section wrap">
          <div className="section-title-row">
            <div>
              <span className="eyebrow">PORTFOLIO &amp; GALERI</span>
              <h2>Hasil Karya SDESAIN</h2>
            </div>
            <Link className="text-link" to="/portfolio">Lihat Semua <ChevronRight size={17} /></Link>
          </div>
          <div className="product-grid">
            {portfolio.map(item => {
              const firstImg = Array.isArray(item.images) && item.images[0] ? item.images[0] : '/assets/brand/logo-bulat.webp'
              return (
                <Link to="/portfolio" className="product-card" key={item.id}>
                  <div className="product-image"><img src={firstImg} alt={item.title} loading="lazy" /></div>
                  <div className="product-info">
                    <b>{item.title}</b>
                    {item.description && <small>{item.description.slice(0, 90)}</small>}
                  </div>
                </Link>
              )
            })}
          </div>
        </section>
      )}

      {/* Testimonials Preview */}
      {reviews.length > 0 && (
        <section className="section wrap">
          <div className="section-title-row">
            <div>
              <span className="eyebrow">TESTIMONI PELANGGAN</span>
              <h2>Apa Kata Pelanggan Kami</h2>
            </div>
            <Link className="text-link" to="/ulasan-komplain">Lihat Semua <ChevronRight size={17} /></Link>
          </div>
          <div className="reviews-grid">
            {reviews.map(review => (
              <article className="review-card" key={review.id}>
                <div className="review-stars" aria-label={`Rating ${review.rating} dari 5`}>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} size={15} fill={i < review.rating ? '#2de2e6' : 'none'} color={i < review.rating ? '#2de2e6' : '#cbd5e1'} />
                  ))}
                </div>
                <p>{review.review_text || 'Pelanggan memberikan penilaian positif untuk pesanan ini.'}</p>
                <small>{new Date(review.created_at).toLocaleDateString('id-ID')}</small>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Blog Preview */}
      {blogs.length > 0 && (
        <section className="section wrap">
          <div className="section-title-row">
            <div>
              <span className="eyebrow">BLOG &amp; PANDUAN CETAK</span>
              <h2>Artikel Terbaru</h2>
            </div>
            <Link className="text-link" to="/blog">Baca Semua <ChevronRight size={17} /></Link>
          </div>
          <div className="blog-grid">
            {blogs.map(post => (
              <Link to={`/blog/${post.slug}`} className="blog-card" key={post.id}>
                {post.cover_image_path && (
                  <div className="blog-cover"><img src={post.cover_image_path} alt={post.title} loading="lazy" /></div>
                )}
                <div className="blog-card-body">
                  <small>{post.published_at ? new Date(post.published_at).toLocaleDateString('id-ID') : 'Artikel'}</small>
                  <h3>{post.title}</h3>
                  {post.excerpt && <p>{post.excerpt}</p>}
                  <span className="product-cta">Baca Artikel <ArrowRight size={13} /></span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* FAQ Preview */}
      {faqs.length > 0 && (
        <section className="section wrap">
          <div className="section-title-row">
            <div>
              <span className="eyebrow">BANTUAN &amp; INFORMASI</span>
              <h2>Pertanyaan Umum (FAQ)</h2>
            </div>
            <Link className="text-link" to="/faq">Lihat Semua FAQ <ChevronRight size={17} /></Link>
          </div>
          <div className="faq-list">
            {faqs.map(faq => (
              <div className={openFaq === faq.id ? 'faq-item open' : 'faq-item'} key={faq.id}>
                <button type="button" onClick={() => setOpenFaq(openFaq === faq.id ? null : faq.id)} aria-expanded={openFaq === faq.id}>
                  <span>{faq.question}</span>
                  <ChevronDown size={17} />
                </button>
                {openFaq === faq.id && <p>{faq.answer}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Contact CTA Section */}
      <section className="section wrap">
        <div className="contact-cta-card">
          <div>
            <span className="eyebrow">SIAP MEMULAI PROYEK CETAK?</span>
            <h2>Mulai Pesanan atau Diskusikan Spesifikasi Anda</h2>
            <p>Kirim spesifikasi ukuran, bahan, finishing, dan file desain Anda. Tim SDESAIN siap membantu memastikan hasil cetak terbaik.</p>
          </div>
          <div className="hero-buttons">
            <Link to="/produk" className="btn btn-cyan">START YOUR ORDER <ArrowRight size={16} /></Link>
            <Link to="/kontak" className="btn btn-outline-light">Hubungi SDESAIN</Link>
          </div>
        </div>
      </section>
    </div>
  )
}
