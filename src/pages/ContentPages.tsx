import { useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ChevronDown, MapPin, Phone, Mail, Clock, Star, Search, MessageCircle, ShieldCheck, ArrowRight } from 'lucide-react'
import { useShop } from '../store'
import { getProductPriceLabel } from '../data'
import { useCatalog } from '../lib/catalog'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { buildWhatsAppUrl, resolveWhatsappNumber, useSiteSettings } from '../lib/settings'
import { usePageSeo } from '../lib/seo'

type PortfolioItem = { id: string; title: string; slug: string; description: string | null; images: string[]; specifications: Record<string, unknown> }
type BlogPost = {
  id: string; title: string; slug: string; excerpt: string | null; body: { html?: string; text?: string } | string
  cover_image_path: string | null; published_at: string | null; category_id: string | null
  seo_title: string | null; seo_description: string | null
}
type BlogCategory = { id: string; name: string; slug: string }
type FaqItem = { id: string; category: string; question: string; answer: string }
type OutletItem = { id: string; name: string; address: string; phone: string | null; whatsapp: string | null; map_url: string | null }
type ReviewItem = { id: string; rating: number; review_text: string | null; admin_reply: string | null; created_at: string }

function BlogDetail({ slug }: { slug: string }) {
  const { settings } = useSiteSettings()
  const [post, setPost] = useState<BlogPost | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!supabase || !isSupabaseConfigured) { setLoading(false); return }
    let active = true
    void supabase
      .from('blog_posts')
      .select('id,title,slug,excerpt,body,cover_image_path,published_at,category_id,seo_title,seo_description')
      .eq('slug', slug)
      .eq('status', 'published')
      .maybeSingle()
      .then(({ data }) => {
        if (!active) return
        setPost((data as BlogPost) || null)
        setLoading(false)
      }, () => { if (active) setLoading(false) })
    return () => { active = false }
  }, [slug])

  usePageSeo({
    title: post?.seo_title || (post ? `${post.title} — Blog SDESAIN` : 'Artikel — Blog SDESAIN'),
    description: post?.seo_description || post?.excerpt || settings.seo_config.default_description,
    canonicalPath: `/blog/${slug}`,
    baseUrl: settings.seo_config.canonical_base_url,
  })

  if (loading) return <div className="wrap page-wrap"><div className="empty-state">Memuat artikel...</div></div>
  if (!post) {
    return (
      <div className="wrap page-wrap">
        <div className="empty-state">
          <h1>Artikel tidak ditemukan</h1>
          <Link to="/blog" className="btn btn-primary">Kembali ke Blog</Link>
        </div>
      </div>
    )
  }

  const textBody = typeof post.body === 'string' ? post.body : (post.body?.text || post.body?.html || '')

  return (
    <article className="wrap page-wrap">
      <div className="page-banner compact">
        <span className="eyebrow">BLOG SDESAIN</span>
        <h1>{post.title}</h1>
        <p>{post.published_at ? new Date(post.published_at).toLocaleDateString('id-ID', { dateStyle: 'long' }) : ''}</p>
      </div>
      <div className="content-panel blog-article">
        {post.cover_image_path && <img src={post.cover_image_path} alt={post.title} className="blog-article-cover" />}
        {post.excerpt && <p className="blog-lead">{post.excerpt}</p>}
        <div className="blog-body-text">
          {textBody.split('\n').filter(Boolean).map((para, i) => <p key={i}>{para}</p>)}
        </div>
        <Link to="/blog" className="text-link" style={{ marginTop: 24 }}>← Kembali ke Daftar Artikel</Link>
      </div>
    </article>
  )
}

export function ContentPage({ kind }: { kind: string }) {
  const { slug } = useParams()
  const { settings } = useSiteSettings()
  const { wishlist } = useShop()
  const { products } = useCatalog()
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>([])
  const [blogs, setBlogs] = useState<BlogPost[]>([])
  const [blogCats, setBlogCats] = useState<BlogCategory[]>([])
  const [selectedBlogCat, setSelectedBlogCat] = useState('all')
  const [faqs, setFaqs] = useState<FaqItem[]>([])
  const [faqQuery, setFaqQuery] = useState('')
  const [openFaq, setOpenFaq] = useState<string | null>(null)
  const [outlets, setOutlets] = useState<OutletItem[]>([])
  const [reviews, setReviews] = useState<ReviewItem[]>([])
  const [contactName, setContactName] = useState('')
  const [contactEmail, setContactEmail] = useState('')
  const [contactMsg, setContactMsg] = useState('')
  const [contactStatus, setContactStatus] = useState('')
  const [dataLoading, setDataLoading] = useState(false)

  usePageSeo({
    title: `${kind.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())} — ${settings.site_general.brand_name}`,
    description: settings.seo_config.default_description,
    canonicalPath: `/${kind}`,
    baseUrl: settings.seo_config.canonical_base_url,
  })

  useEffect(() => {
    if (!supabase || !isSupabaseConfigured) return
    let active = true
    if (kind === 'portfolio') {
      setDataLoading(true)
      void supabase.from('portfolio_projects').select('id,title,slug,description,images,specifications').eq('is_published', true).order('is_featured', { ascending: false }).order('created_at', { ascending: false }).then(({ data }) => {
        if (active) { setPortfolio((data || []) as PortfolioItem[]); setDataLoading(false) }
      }, () => { if (active) setDataLoading(false) })
    } else if (kind === 'blog' && !slug) {
      setDataLoading(true)
      void Promise.all([
        supabase.from('blog_posts').select('id,title,slug,excerpt,body,cover_image_path,published_at,category_id,seo_title,seo_description').eq('status', 'published').order('published_at', { ascending: false }),
        supabase.from('blog_categories').select('id,name,slug').eq('is_active', true).order('sort_order'),
      ]).then(([pRes, cRes]) => {
        if (active) {
          setBlogs((pRes.data || []) as BlogPost[])
          setBlogCats((cRes.data || []) as BlogCategory[])
          setDataLoading(false)
        }
      }, () => { if (active) setDataLoading(false) })
    } else if (kind === 'faq') {
      setDataLoading(true)
      void supabase.from('faqs').select('id,category,question,answer').eq('is_published', true).order('sort_order').then(({ data }) => {
        if (active) { setFaqs((data || []) as FaqItem[]); setDataLoading(false) }
      }, () => { if (active) setDataLoading(false) })
    } else if (kind === 'outlet') {
      setDataLoading(true)
      void supabase.from('outlets').select('id,name,address,phone,whatsapp,map_url').eq('is_active', true).then(({ data }) => {
        if (active) { setOutlets((data || []) as OutletItem[]); setDataLoading(false) }
      }, () => { if (active) setDataLoading(false) })
    } else if (kind === 'ulasan-komplain') {
      setDataLoading(true)
      void supabase.from('reviews').select('id,rating,review_text,admin_reply,created_at').eq('is_visible', true).order('created_at', { ascending: false }).then(({ data }) => {
        if (active) { setReviews((data || []) as ReviewItem[]); setDataLoading(false) }
      }, () => { if (active) setDataLoading(false) })
    }
    return () => { active = false }
  }, [kind, slug])

  if (kind === 'blog' && slug) return <BlogDetail slug={slug} />

  if (kind === 'wishlist') {
    const saved = products.filter(p => wishlist.includes(p.id))
    return (
      <div className="wrap page-wrap">
        <div className="page-banner compact"><span className="eyebrow">SIMPANAN ANDA</span><h1>Wishlist</h1><p>Produk yang Anda simpan untuk dilihat kembali.</p></div>
        {saved.length ? (
          <div className="product-grid" style={{ marginTop: 24 }}>
            {saved.map(p => (
              <Link to={'/produk/' + p.id} className="product-card" key={p.id}>
                <div className="product-image"><img src={p.image} alt={p.name} /></div>
                <div className="product-info"><b>{p.name}</b><strong>{getProductPriceLabel(p)}</strong></div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="empty-state">Belum ada produk di wishlist. <Link to="/produk" className="inline-link">Jelajahi katalog</Link></div>
        )}
      </div>
    )
  }

  if (kind === 'portfolio') {
    return (
      <div className="wrap page-wrap">
        <div className="page-banner compact"><span className="eyebrow">GALERI KARYA</span><h1>Portfolio Hasil Cetak</h1><p>Dokumentasi proyek stiker, kemasan, digital printing, dan large format dari SDESAIN Percetakan.</p></div>
        {dataLoading ? <div className="empty-state">Memuat portfolio...</div> : !portfolio.length ? (
          <div className="empty-state">Galeri portfolio sedang diperbarui oleh tim SDESAIN melalui Dashboard Admin.</div>
        ) : (
          <div className="product-grid" style={{ marginTop: 24 }}>
            {portfolio.map(item => (
              <article className="product-card" key={item.id}>
                <div className="product-image">
                  <img src={(Array.isArray(item.images) && item.images[0]) || '/assets/brand/logo-bulat.webp'} alt={item.title} loading="lazy" />
                </div>
                <div className="product-info">
                  <b>{item.title}</b>
                  {item.description && <small>{item.description}</small>}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    )
  }

  if (kind === 'blog') {
    const filtered = blogs.filter(b => selectedBlogCat === 'all' || b.category_id === selectedBlogCat)
    return (
      <div className="wrap page-wrap">
        <div className="page-banner compact"><span className="eyebrow">EDUKASI &amp; INSPIRASI</span><h1>Blog &amp; Artikel</h1><p>Panduan bahan cetak, tips persiapan file desain, dan insight branding untuk bisnis Anda.</p></div>
        {blogCats.length > 0 && (
          <div className="calc-tabs" style={{ marginTop: 22 }}>
            <button type="button" className={selectedBlogCat === 'all' ? 'active' : ''} onClick={() => setSelectedBlogCat('all')}>Semua</button>
            {blogCats.map(cat => (
              <button key={cat.id} type="button" className={selectedBlogCat === cat.id ? 'active' : ''} onClick={() => setSelectedBlogCat(cat.id)}>{cat.name}</button>
            ))}
          </div>
        )}
        {dataLoading ? <div className="empty-state">Memuat artikel...</div> : !filtered.length ? (
          <div className="empty-state">Artikel sedang disiapkan oleh tim editorial SDESAIN.</div>
        ) : (
          <div className="blog-grid" style={{ marginTop: 24 }}>
            {filtered.map(post => (
              <Link to={`/blog/${post.slug}`} className="blog-card" key={post.id}>
                {post.cover_image_path && <div className="blog-cover"><img src={post.cover_image_path} alt={post.title} loading="lazy" /></div>}
                <div className="blog-card-body">
                  <small>{post.published_at ? new Date(post.published_at).toLocaleDateString('id-ID') : 'Artikel'}</small>
                  <h3>{post.title}</h3>
                  {post.excerpt && <p>{post.excerpt}</p>}
                  <span className="product-cta">Baca Artikel <ArrowRight size={13} /></span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    )
  }

  if (kind === 'faq') {
    const q = faqQuery.trim().toLowerCase()
    const filtered = faqs.filter(f => !q || f.question.toLowerCase().includes(q) || f.answer.toLowerCase().includes(q) || f.category.toLowerCase().includes(q))
    return (
      <div className="wrap page-wrap">
        <div className="page-banner compact"><span className="eyebrow">PUSAT BANTUAN</span><h1>Pertanyaan Umum (FAQ)</h1><p>Jawaban singkat seputar pemesanan, file desain, produksi, dan pengiriman.</p></div>
        <div className="catalog-toolbar" style={{ maxWidth: 800, margin: '24px auto 0' }}>
          <label><Search size={16} /><input value={faqQuery} onChange={e => setFaqQuery(e.target.value)} placeholder="Cari pertanyaan..." /></label>
        </div>
        <div className="faq-list" style={{ maxWidth: 800, margin: '18px auto 0' }}>
          {dataLoading ? <div className="empty-state">Memuat FAQ...</div> : !filtered.length ? (
            <div className="empty-state">Belum ada FAQ yang cocok. Silakan hubungi tim kami melalui halaman <Link to="/kontak" className="inline-link">Kontak</Link>.</div>
          ) : filtered.map(faq => (
            <div className={openFaq === faq.id ? 'faq-item open' : 'faq-item'} key={faq.id}>
              <button type="button" onClick={() => setOpenFaq(openFaq === faq.id ? null : faq.id)} aria-expanded={openFaq === faq.id}>
                <span><small className="faq-cat">{faq.category}</small>{faq.question}</span>
                <ChevronDown size={17} />
              </button>
              {openFaq === faq.id && <p>{faq.answer}</p>}
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (kind === 'outlet') {
    return (
      <div className="wrap page-wrap">
        <div className="page-banner compact"><span className="eyebrow">LOKASI LAYANAN</span><h1>Outlet &amp; Cabang</h1><p>Temukan lokasi SDESAIN Percetakan untuk konsultasi dan pengambilan pesanan.</p></div>
        {dataLoading ? <div className="empty-state">Memuat outlet...</div> : !outlets.length ? (
          <div className="empty-state">Informasi outlet resmi sedang diverifikasi oleh admin.</div>
        ) : (
          <div className="services-grid" style={{ marginTop: 24 }}>
            {outlets.map(o => (
              <div className="service-card" key={o.id}>
                <h3>{o.name}</h3>
                <p><MapPin size={14} /> {o.address}</p>
                {o.phone && <p><Phone size={14} /> {o.phone}</p>}
                {o.map_url && <a href={o.map_url} target="_blank" rel="noopener noreferrer" className="service-link">Buka Peta <ArrowRight size={14} /></a>}
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  if (kind === 'ulasan-komplain') {
    return (
      <div className="wrap page-wrap">
        <div className="page-banner compact"><span className="eyebrow">TESTIMONI &amp; LAYANAN PURNA JUAL</span><h1>Ulasan &amp; Komplain</h1><p>Penilaian terverifikasi dari pelanggan SDESAIN Percetakan.</p></div>
        {dataLoading ? <div className="empty-state">Memuat ulasan...</div> : !reviews.length ? (
          <div className="empty-state">Belum ada testimoni yang dipublikasikan. Untuk kendala pesanan, silakan hubungi tim SDESAIN melalui <Link to="/kontak" className="inline-link">Kontak</Link>.</div>
        ) : (
          <div className="reviews-grid" style={{ marginTop: 24 }}>
            {reviews.map(r => (
              <article className="review-card" key={r.id}>
                <div className="review-stars">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} size={15} fill={i < r.rating ? '#2de2e6' : 'none'} color={i < r.rating ? '#2de2e6' : '#cbd5e1'} />
                  ))}
                </div>
                <p>{r.review_text}</p>
                {r.admin_reply && <div className="admin-reply"><b>Balasan SDESAIN:</b> {r.admin_reply}</div>}
                <small>{new Date(r.created_at).toLocaleDateString('id-ID')}</small>
              </article>
            ))}
          </div>
        )}
      </div>
    )
  }

  if (kind === 'pembayaran') {
    const pay = settings.payment_instructions_public
    return (
      <div className="wrap page-wrap">
        <div className="page-banner compact"><span className="eyebrow">INFORMASI PEMBAYARAN</span><h1>Metode Pembayaran</h1><p>Seluruh pembayaran diverifikasi secara resmi oleh tim admin SDESAIN.</p></div>
        <div className="content-panel">
          <div className="safe-note" style={{ marginTop: 0 }}>
            <ShieldCheck size={18} /> <span>{pay.note}</span>
          </div>
          <h3>Transfer Bank Manual</h3>
          {pay.banks.length ? (
            <div className="bank-list">
              {pay.banks.map((b, i) => (
                <div className="bank-card" key={i}>
                  <b>{b.bank_name}</b>
                  <strong>{b.account_number}</strong>
                  <small>a.n. {b.account_holder}</small>
                </div>
              ))}
            </div>
          ) : (
            <p>Rekening bank resmi sedang disiapkan oleh admin SDESAIN. Mohon tunggu instruksi pembayaran resmi setelah pesanan ditinjau.</p>
          )}
          <h3>Payment Gateway (Siap Integrasi)</h3>
          <p>Arsitektur sistem sudah mendukung integrasi payment gateway Indonesia (Midtrans / Xendit) di tahap berikutnya. Pembayaran tidak pernah disimulasikan otomatis lunas.</p>
        </div>
      </div>
    )
  }

  if (kind === 'kontak') {
    const c = settings.contact_public
    const waUrl = buildWhatsAppUrl(
      resolveWhatsappNumber(c),
      `Halo SDESAIN Percetakan,\nNama: ${contactName}\nEmail: ${contactEmail}\nPesan: ${contactMsg}`,
    )
    function submitContact(event: FormEvent) {
      event.preventDefault()
      if (waUrl) {
        window.open(waUrl, '_blank', 'noopener,noreferrer')
        setContactStatus('Pesan dibuka di WhatsApp SDESAIN.')
      } else {
        setContactStatus('Pertanyaan Anda sudah siap. Silakan hubungi admin SDESAIN melalui kanal kontak yang tersedia.')
      }
    }
    return (
      <div className="wrap page-wrap">
        <div className="page-banner compact"><span className="eyebrow">HUBUNGI KAMI</span><h1>Kontak SDESAIN Percetakan</h1><p>Ceritakan kebutuhan cetak Anda. Tim kami siap membantu memilih bahan, ukuran, dan finishing terbaik.</p></div>
        <div className="account-grid">
          <div className="content-panel" style={{ margin: 0 }}>
            <h3>Informasi Kontak</h3>
            {(() => {
              const phone = c.phone || resolveWhatsappNumber(c)
              const hasContact = Boolean(phone || c.email || c.address || c.opening_hours)
              return hasContact ? (
                <>
                  {phone && <p><Phone size={15} /> {buildWhatsAppUrl(resolveWhatsappNumber(c), 'Halo SDESAIN Percetakan, saya ingin bertanya tentang layanan cetak.') ? <a href={buildWhatsAppUrl(resolveWhatsappNumber(c), 'Halo SDESAIN Percetakan, saya ingin bertanya tentang layanan cetak.') || undefined} target="_blank" rel="noopener noreferrer">{phone}</a> : phone}</p>}
                  {c.email && <p><Mail size={15} /> <a href={`mailto:${c.email}`}>{c.email}</a></p>}
                  {c.address && <p><MapPin size={15} /> {c.address}</p>}
                  {c.opening_hours && <p><Clock size={15} /> {c.opening_hours}</p>}
                </>
              ) : (
                <p className="form-note">Informasi kontak sedang diperbarui. Silakan kirim pertanyaan melalui formulir ini.</p>
              )
            })()}
          </div>
          <form className="content-panel contact-form" onSubmit={submitContact} style={{ margin: 0 }}>
            <h3>Kirim Pertanyaan</h3>
            <label>Nama<input required value={contactName} onChange={e => setContactName(e.target.value)} placeholder="Nama Anda" /></label>
            <label>Email<input type="email" required value={contactEmail} onChange={e => setContactEmail(e.target.value)} placeholder="email@contoh.com" /></label>
            <label>Pesan / Spesifikasi<textarea required rows={4} value={contactMsg} onChange={e => setContactMsg(e.target.value)} placeholder="Ceritakan produk, ukuran, bahan, dan jumlah..." /></label>
            <button className="btn btn-primary" type="submit"><MessageCircle size={16} /> Kirim Pertanyaan</button>
            {contactStatus && <p className="form-note">{contactStatus}</p>}
          </form>
        </div>
      </div>
    )
  }

  const staticContent: Record<string, { title: string; subtitle: string; paragraphs: string[] }> = {
    'tentang-kami': {
      title: 'Tentang SDESAIN Percetakan',
      subtitle: 'Partner cetak modern untuk bisnis, UMKM, event, dan kebutuhan personal Anda.',
      paragraphs: [
        'SDESAIN Percetakan menghadirkan layanan percetakan digital, custom sticker & label, packaging, serta large format printing dalam satu platform e-commerce terintegrasi.',
        'Setiap pesanan melalui alur verifikasi spesifikasi, pengecekan file desain, konfirmasi harga resmi, produksi berstandar kualitas, hingga pelacakan pengiriman.',
        'Mulai dari kebutuhan label kemasan produk hingga banner skala besar, tim kami siap mendampingi Anda.',
      ],
    },
    konfirmasi: {
      title: 'Konfirmasi Pesanan',
      subtitle: 'Pantau status dan detail pesanan Anda.',
      paragraphs: ['Gunakan halaman Lacak Pesanan untuk memeriksa status pembayaran, produksi, dan pengiriman menggunakan nomor pesanan Anda.'],
    },
    privasi: {
      title: 'Kebijakan Privasi',
      subtitle: 'Komitmen SDESAIN dalam melindungi data pelanggan.',
      paragraphs: [
        'Data kontak pelanggan (nama, nomor WhatsApp, email, dan alamat pengiriman) hanya digunakan untuk memproses pesanan, konfirmasi spesifikasi, serta pengiriman barang.',
        'File desain dan bukti pembayaran disimpan pada penyimpanan privat dengan akses terbatas hanya bagi pelanggan terkait dan admin berwenang.',
        'SDESAIN tidak menjual atau membagikan data pribadi pelanggan kepada pihak ketiga di luar kebutuhan pemenuhan pesanan dan pengiriman.',
      ],
    },
    'syarat-ketentuan': {
      title: 'Syarat & Ketentuan',
      subtitle: 'Ketentuan pemesanan dan produksi SDESAIN Percetakan.',
      paragraphs: [
        'Harga pada kalkulator atau katalog yang berstatus penawaran/estimasi akan dikonfirmasi secara resmi sebelum produksi dimulai.',
        'Pesanan hanya masuk antrean produksi setelah spesifikasi desain disetujui dan pembayaran diverifikasi oleh admin SDESAIN.',
        'Pelanggan bertanggung jawab atas hak cipta serta kebenaran konten pada file desain yang dikirim untuk dicetak.',
      ],
    },
  }

  const c = staticContent[kind] || staticContent['tentang-kami']
  return (
    <div className="wrap page-wrap">
      <div className="page-banner compact"><span className="eyebrow">SDESAIN PERCETAKAN</span><h1>{c.title}</h1><p>{c.subtitle}</p></div>
      <div className="content-panel">
        {c.paragraphs.map((p, i) => <p key={i}>{p}</p>)}
        {kind === 'konfirmasi' && <Link to="/lacak-pesanan" className="btn btn-primary">Buka Lacak Pesanan <ArrowRight size={16} /></Link>}
      </div>
    </div>
  )
}
