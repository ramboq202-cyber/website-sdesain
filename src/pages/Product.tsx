import { useEffect, useState, type ChangeEvent } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import {
  Heart, ShoppingCart, CheckCircle2, ChevronRight, Upload, Calculator,
  Truck, Sparkles, ArrowRight,
} from 'lucide-react'
import { calculateIndicativeLineTotal, formatRupiah, getProductPriceLabel, isProductOrderable } from '../data'
import { useCatalog } from '../lib/catalog'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { useShop } from '../store'
import { usePageSeo } from '../lib/seo'
import { useSiteSettings } from '../lib/settings'

const ALLOWED_DESIGN_TYPES = [
  'image/jpeg', 'image/png', 'image/webp', 'application/pdf',
  'application/postscript', 'image/svg+xml', 'application/zip', 'application/x-zip-compressed',
]
const MAX_DESIGN_BYTES = 25 * 1024 * 1024

export function ProductDetail() {
  const { id } = useParams()
  const { settings } = useSiteSettings()
  const { products, loading, error } = useCatalog()
  const p = products.find(x => x.id === id)
  const { addToCart, toggleWishlist, wishlist } = useShop()
  const nav = useNavigate()
  const [quantity, setQuantity] = useState(p?.minOrder || 1)
  const [variant, setVariant] = useState<Record<string, string>>({})
  const [activeImage, setActiveImage] = useState('')
  const [gallery, setGallery] = useState<string[]>([])
  const [designNote, setDesignNote] = useState('')
  const [requestDesignHelp, setRequestDesignHelp] = useState(false)
  const [designFileName, setDesignFileName] = useState('')
  const [designStoragePath, setDesignStoragePath] = useState('')
  const [uploadStatus, setUploadStatus] = useState('')
  const [uploadError, setUploadError] = useState('')
  const [uploading, setUploading] = useState(false)

  usePageSeo({
    title: p ? `${p.name} — ${settings.site_general.brand_name}` : `Detail Produk — ${settings.site_general.brand_name}`,
    description: p?.description || settings.seo_config.default_description,
    canonicalPath: id ? `/produk/${id}` : '/produk',
    baseUrl: settings.seo_config.canonical_base_url,
  })

  useEffect(() => {
    if (!p) return
    setQuantity(p.minOrder)
    setActiveImage(p.image)
    setGallery([p.image])
    if (!supabase || !isSupabaseConfigured || !/^[0-9a-f-]{36}$/i.test(p.id)) return
    let active = true
    void supabase
      .from('product_images')
      .select('storage_path,sort_order')
      .eq('product_id', p.id)
      .order('sort_order')
      .then(({ data }) => {
        if (!active || !data?.length) return
        const urls = data.map(item => supabase!.storage.from('product-images').getPublicUrl(item.storage_path).data.publicUrl)
        const combined = Array.from(new Set([p.image, ...urls]))
        setGallery(combined)
      }, () => {})
    return () => { active = false }
  }, [p?.id, p?.image])

  useEffect(() => {
    if (!p) return
    const selectedValues = Object.fromEntries(p.options.map(option => [option.label, variant[option.label] || option.values[0]]))
    const imageOption = p.options.find(option => (option.valueImages?.[selectedValues[option.label]] || []).length > 0)
    const selectedImages = imageOption?.valueImages?.[selectedValues[imageOption.label]] || []
    setActiveImage(selectedImages[0] || gallery[0] || p.image)
  }, [p?.id, variant, gallery])

  if (loading) return <div className="wrap page-wrap"><div className="empty-state">Memuat detail produk...</div></div>
  if (!p) {
    return (
      <div className="wrap page-wrap">
        <div className="empty-state" role="status">
          <h1>{error ? 'Katalog belum tersedia' : 'Produk tidak ditemukan'}</h1>
          <p>{error || 'Produk mungkin sudah tidak tersedia atau alamat halaman tidak tepat.'}</p>
          <Link className="btn btn-primary" to="/produk">Kembali ke katalog</Link>
        </div>
      </div>
    )
  }

  const selected = Object.fromEntries(p.options.map(o => [o.label, variant[o.label] || o.values[0]]))
  const estimatedTotal = calculateIndicativeLineTotal(p, quantity, selected)
  const selectedImageGroup = p.options.find(option => (option.valueImages?.[selected[option.label]] || []).length > 0)
  const displayGallery = selectedImageGroup ? (selectedImageGroup.valueImages?.[selected[selectedImageGroup.label]] || []) : gallery
  const related = products.filter(item => item.id !== p.id && item.category === p.category).slice(0, 4)

  async function handleDesignFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    setUploadError('')
    setUploadStatus('')
    if (!file) return
    if (!ALLOWED_DESIGN_TYPES.includes(file.type) && !/\.(ai|eps|cdr|psd|pdf|png|jpg|jpeg|webp|svg|zip)$/i.test(file.name)) {
      setUploadError('Format file belum didukung. Gunakan PDF, PNG, JPG, WEBP, SVG, AI, EPS, atau ZIP.')
      return
    }
    if (file.size > MAX_DESIGN_BYTES) {
      setUploadError('Ukuran file maksimal 25 MB.')
      return
    }
    setDesignFileName(file.name)
    if (!supabase || !isSupabaseConfigured) {
      setUploadStatus(`File "${file.name}" dicatat untuk dikirim saat konfirmasi WhatsApp.`)
      return
    }
    setUploading(true)
    try {
      const { data: userData } = await supabase.auth.getUser()
      if (!userData.user) {
        setUploadStatus(`File "${file.name}" siap dicatat. Masuk ke Akun Pelanggan untuk unggah langsung ke server aman, atau kirimkan saat konfirmasi WhatsApp.`)
        return
      }
      const ext = file.name.split('.').pop()?.toLowerCase() || 'bin'
      const path = `${userData.user.id}/${crypto.randomUUID()}.${ext}`
      const { error: upErr } = await supabase.storage.from('design-files').upload(path, file, {
        upsert: false,
        contentType: file.type || 'application/octet-stream',
      })
      if (upErr) throw upErr
      setDesignStoragePath(path)
      setUploadStatus(`File "${file.name}" berhasil diunggah dengan aman.`)
    } catch {
      setUploadError('Gagal mengunggah file ke server. Anda tetap dapat mengirim file melalui WhatsApp setelah checkout.')
    } finally {
      setUploading(false)
    }
  }

  function handleAdd(goToCheckout: boolean) {
    if (!p) return
    addToCart(p, quantity, selected, {
      designNote: designNote.trim() || undefined,
      designFileName: designFileName || undefined,
      designStoragePath: designStoragePath || undefined,
      requestDesignHelp,
    })
    nav(goToCheckout ? '/checkout' : '/keranjang')
  }

  return (
    <div className="wrap page-wrap">
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link to="/">Beranda</Link><ChevronRight size={14} />
        <Link to="/produk">Produk</Link><ChevronRight size={14} />
        <span aria-current="page">{p.name}</span>
      </nav>
      <div className="detail-layout">
        <div className="detail-media-column">
          <div className="detail-image">
            <img src={activeImage || p.image} alt={`Contoh visual ${p.name}`} />
            <span className="image-caption">{selectedImageGroup ? `Varian: ${selected[selectedImageGroup.label]}` : 'Referensi visual produk'}</span>
          </div>
          {displayGallery.length > 1 && (
            <div className="detail-thumbs">
              {displayGallery.map((img, i) => (
                <button
                  type="button"
                  key={img + i}
                  className={img === activeImage ? 'active' : ''}
                  onClick={() => setActiveImage(img)}
                  aria-label={`Tampilkan foto ${i + 1}`}
                >
                  <img src={img} alt={`${p.name} ${i + 1}`} />
                </button>
              ))}
            </div>
          )}
          <div className="delivery-info-box">
            <Truck size={18} />
            <div>
              <b>Informasi Produksi &amp; Pengiriman</b>
              <p>Tersedia pengambilan di outlet, kurir instan, atau ekspedisi reguler. Estimasi waktu produksi dan ongkir dikonfirmasi bersama admin.</p>
            </div>
          </div>
        </div>

        <div className="detail-info">
          <span className="eyebrow">{p.category}</span>
          <h1>{p.name}</h1>
          <p>{p.description}</p>
          <strong className="detail-price">{getProductPriceLabel(p)}</strong>
          {p.priceKnown !== false && (
            <p className="selected-price-estimate">
              Estimasi untuk {quantity} {p.quantityUnit}: <b>{formatRupiah(estimatedTotal)}</b>
              {p.options.some(o => Object.values(o.priceDeltas || {}).some(value => value !== 0)) ? ' (termasuk penyesuaian opsi)' : ''}
            </p>
          )}

          {p.options.length > 0 && (
            <div className="variant-fields">
              {p.options.map(o => (
                <label key={o.label}>
                  {o.label}
                  <select
                    value={selected[o.label]}
                    onChange={e => setVariant(v => ({ ...v, [o.label]: e.target.value }))}
                  >
                    {o.values.map(v => <option key={v} value={v}>{v}</option>)}
                  </select>
                </label>
              ))}
            </div>
          )}

          <label className="quantity-field">
            Jumlah (minimum {p.minOrder} {p.quantityUnit})
            <input
              type="number"
              min={p.minOrder}
              step="1"
              value={quantity}
              onChange={e => setQuantity(Math.max(p.minOrder, Math.floor(Number(e.target.value) || p.minOrder)))}
            />
          </label>

          {p.pricingType === 'calculator' && (
            <Link to="/custom" className="calc-inline-banner">
              <Calculator size={18} />
              <div>
                <b>Butuh hitung ukuran custom?</b>
                <small>Gunakan Kalkulator Stiker &amp; Large Format SDESAIN</small>
              </div>
              <ArrowRight size={16} />
            </Link>
          )}

          <div className="design-upload-box">
            <label className="upload-label">
              <Upload size={16} />
              <span>Unggah Desain (opsional — PDF, PNG, JPG, WEBP, SVG, ZIP; maks. 25 MB)</span>
              <input type="file" onChange={handleDesignFile} disabled={uploading} />
            </label>
            {uploading && <small className="upload-status">Mengunggah file desain...</small>}
            {uploadStatus && <small className="upload-status ok">{uploadStatus}</small>}
            {uploadError && <small className="upload-status err">{uploadError}</small>}
            <label className="checkbox-inline">
              <input type="checkbox" checked={requestDesignHelp} onChange={e => setRequestDesignHelp(e.target.checked)} />
              <span><Sparkles size={13} /> Saya butuh bantuan desain dari tim SDESAIN</span>
            </label>
            <textarea
              rows={2}
              maxLength={500}
              value={designNote}
              onChange={e => setDesignNote(e.target.value)}
              placeholder="Catatan desain (nama toko, kode warna, teks yang dicantumkan, dll.)"
            />
          </div>

          <div className="detail-actions">
            {isProductOrderable(p) ? (
              <>
                <button type="button" className="btn btn-primary" onClick={() => handleAdd(false)}>
                  <ShoppingCart size={17} /> Tambah ke Keranjang
                </button>
                <button type="button" className="btn btn-cyan" onClick={() => handleAdd(true)}>
                  Pesan Sekarang <ArrowRight size={16} />
                </button>
              </>
            ) : (
              <button type="button" className="btn btn-primary" disabled>
                {p.availability === 'coming_soon' ? 'Segera Hadir' : p.availability === 'whatsapp_only' ? 'Perlu Konsultasi' : 'Tidak Tersedia'}
              </button>
            )}
            <button
              type="button"
              className="icon-button"
              onClick={() => toggleWishlist(p.id)}
              aria-label={wishlist.includes(p.id) ? 'Hapus dari wishlist' : 'Simpan ke wishlist'}
              aria-pressed={wishlist.includes(p.id)}
            >
              <Heart fill={wishlist.includes(p.id) ? 'currentColor' : 'none'} />
            </button>
          </div>
          <div className="safe-note">
            <CheckCircle2 /> Keranjang menyimpan konfigurasi di perangkat Anda. Harga final dan file cetak dikonfirmasi sebelum pembayaran.
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="section related-section">
          <div className="section-title-row">
            <div>
              <span className="eyebrow">REKOMENDASI</span>
              <h2>Produk Terkait</h2>
            </div>
            <Link className="text-link" to={`/produk?kategori=${encodeURIComponent(p.category)}`}>
              Lihat Kategori <ChevronRight size={16} />
            </Link>
          </div>
          <div className="product-grid">
            {related.map(item => (
              <Link to={'/produk/' + item.id} className="product-card" key={item.id}>
                <div className="product-image"><img src={item.image} alt={item.name} loading="lazy" /></div>
                <div className="product-info">
                  <small>{item.category}</small>
                  <b>{item.name}</b>
                  <strong>{getProductPriceLabel(item)}</strong>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
