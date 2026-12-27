import { useEffect, useState, type ChangeEvent } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import {
  Heart, ShoppingCart, CheckCircle2, ChevronRight, Upload, Calculator,
  Truck, Sparkles, ArrowRight, MessageCircle,
} from 'lucide-react'
import { calculateIndicativeLineTotal, formatRupiah, getProductPriceLabel, isProductOrderable } from '../data'
import { useCatalog } from '../lib/catalog'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { useShop } from '../store'
import { usePageSeo } from '../lib/seo'
import { buildWhatsAppUrl, resolveWhatsappNumber, useSiteSettings } from '../lib/settings'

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
  const isStickerCustom = p?.name?.toLowerCase() === 'stiker custom'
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
  const [stickerSheet, setStickerSheet] = useState<'A4' | 'A3'>('A4')
  const [stickerSize, setStickerSize] = useState('5 × 5 cm')
  const [customWidth, setCustomWidth] = useState('')
  const [customHeight, setCustomHeight] = useState('')
  const [orderUnit, setOrderUnit] = useState<'pcs' | 'lembar'>('lembar')

  usePageSeo({
    title: p ? `${p.name} — ${settings.site_general.brand_name}` : `Detail Produk — ${settings.site_general.brand_name}`,
    description: p?.description || settings.seo_config.default_description,
    canonicalPath: id ? `/produk/${id}` : '/produk',
    baseUrl: settings.seo_config.canonical_base_url,
  })

  useEffect(() => {
    if (!p) return
    setQuantity(p.name.toLowerCase() === 'stiker custom' ? 1 : p.minOrder)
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

  if (loading) return <div className="wrap page-wrap product-detail-page"><div className="empty-state">Memuat detail produk...</div></div>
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

  const stickerSizeLabel = stickerSize === 'Custom' ? `${customWidth || '?'} × ${customHeight || '?'} cm (custom)` : stickerSize
  const selected = Object.fromEntries(p.options.map(o => [o.label, variant[o.label] || o.values[0]]))
  const stickerMaterialLabel = selected['Bahan Stiker'] || selected['Bahan'] || selected['Material'] || ''
  const stickerSizeValue = isStickerCustom ? stickerSizeLabel : (selected['Ukuran'] || selected['Ukuran stiker'] || '')
  const normalizeStickerSize = (value: string) => value.toLocaleLowerCase('id-ID').replace(/cm/g, '').replace(/\s+/g, '').replace(/x/g, '×').trim()
  const normalizedStickerSize = normalizeStickerSize(stickerSizeValue)
  const stickerSheetValue = isStickerCustom ? stickerSheet : 'A4'
  const stickerPriceRule = (settings.calculator_config.sticker.price_rules || []).find(rule =>
    rule.material.trim().toLocaleLowerCase('id-ID') === stickerMaterialLabel.trim().toLocaleLowerCase('id-ID') &&
    normalizeStickerSize(rule.size) === normalizedStickerSize &&
    rule.sheet === stickerSheetValue
  )
  const hasStickerPrice = Number(stickerPriceRule?.price_per_sheet) > 0
  const estimatedTotal = calculateIndicativeLineTotal(p, quantity, selected)
  const waNumber = resolveWhatsappNumber(settings.contact_public)
  const stickerSummary = `Permintaan Stiker Custom SDESAIN\\nBahan: ${stickerMaterialLabel || 'Belum dipilih'}\\nUkuran kertas: ${stickerSheet}\\nUkuran stiker: ${stickerSizeLabel}\\nJumlah: ${quantity} ${orderUnit}\\n${hasStickerPrice ? `Harga per lembar: ${formatRupiah(Number(stickerPriceRule?.price_per_sheet))}` : 'Harga: mohon konfirmasi admin.'}\\nKapasitas per lembar: mohon konfirmasi admin.`
  const stickerWaUrl = buildWhatsAppUrl(waNumber, stickerSummary)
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
    const cartVariant = isStickerCustom ? { ...selected, 'Ukuran kertas': stickerSheet, 'Ukuran stiker': stickerSizeLabel, 'Satuan pesanan': orderUnit } : selected
    const cartProduct = isStickerCustom ? { ...p, minOrder: 1, quantityUnit: orderUnit, unit: orderUnit, price: 0, priceKnown: false, pricingType: 'quote' as const } : p
    addToCart(cartProduct, quantity, cartVariant, {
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
      <div className="detail-layout detail-layout-reference">
        <div className="detail-media-column detail-media-column-reference">
          <div className={`detail-image detail-image-reference${isStickerCustom ? ' sticker-detail-image' : ''}`}>
            {(activeImage || p.image) ? <img src={activeImage || p.image} alt={`Contoh visual ${p.name}`} /> : <div className="detail-image-placeholder"><span className="catalog-placeholder-mark">S</span><b>{p.name}</b><small>Foto produk belum diunggah</small></div>}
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
          {p.videoUrl && <section className="product-video-panel"><div className="product-video-heading"><b>Video Produk</b><span>Kenali detail produk melalui video</span></div><video controls playsInline preload="metadata" src={p.videoUrl} aria-label={`Video produk ${p.name}`} /></section>}
          <div className="delivery-info-box">
            <Truck size={18} />
            <div>
              <b>Informasi Produksi &amp; Pengiriman</b>
              <p>Tersedia pengambilan di outlet, kurir instan, atau ekspedisi reguler. Estimasi waktu produksi dan ongkir dikonfirmasi bersama admin.</p>
            </div>
          </div>
        </div>

        <div className="detail-info detail-info-reference">
          <div className="product-order-steps" aria-label="Tahapan pemesanan">
            <span className="active"><i>1</i> Spesifikasi</span><span><i>2</i> Jumlah</span><span><i>3</i> Upload</span>
          </div>
          <span className="eyebrow">{p.category}</span>
          <h1>{p.name}</h1>
          <p>{p.description}</p>
          <strong className="detail-price">{p.category.toLocaleLowerCase('id-ID').includes('stiker') && hasStickerPrice
            ? `${formatRupiah(Number(stickerPriceRule?.price_per_sheet))} / lembar ${stickerSheetValue}`
            : isStickerCustom || p.category.toLocaleLowerCase('id-ID').includes('stiker')
              ? 'Konfirmasi harga ke admin'
              : getProductPriceLabel(p)}</strong>
          {!isStickerCustom && p.priceKnown !== false && (
            <p className="selected-price-estimate">
              Estimasi untuk {quantity} {p.quantityUnit}: <b>{formatRupiah(estimatedTotal)}</b>
              {p.options.some(o => Object.values(o.priceDeltas || {}).some(value => value !== 0)) ? ' (termasuk penyesuaian opsi)' : ''}
            </p>
          )}

          {isStickerCustom ? (
            <section className="sticker-config-panel configurator-panel-reference" aria-label="Konfigurasi Stiker Custom">
              <div className="sticker-config-heading"><span className="eyebrow">PILIH SPESIFIKASI</span><h2>Atur Stiker Custom</h2><p>Harga dan kapasitas produksi dikonfirmasi admin sebelum pesanan diproses.</p></div>
              <div className="sticker-material-grid">
                {p.options.flatMap(o => o.values.map(value => {
                  const image = o.valueImages?.[value]?.[0]
                  return <button type="button" key={value} className={selected[o.label] === value ? 'selected' : ''} onClick={() => setVariant(v => ({ ...v, [o.label]: value }))}>
                    {image ? <span className="material-photo"><img src={image} alt={value} loading="lazy" /></span> : <span className="material-swatch" aria-hidden="true">{value === 'Chromo' ? 'C' : value === 'Vinyl' ? 'V' : 'T'}</span>}
                    <b>{value}</b><small>{selected[o.label] === value ? 'Dipilih' : 'Pilih bahan'}</small>
                  </button>
                }))}
              </div>
              <div className="sticker-config-grid">
                <label>Ukuran kertas
                  <select value={stickerSheet} onChange={e => setStickerSheet(e.target.value as 'A4' | 'A3')}><option value="A4">A4 (21 × 29,7 cm)</option><option value="A3">A3 (29,7 × 42 cm)</option></select>
                </label>
                <label>Ukuran stiker
                  <select value={stickerSize} onChange={e => setStickerSize(e.target.value)}>{['2 × 2 cm','3 × 3 cm','4 × 4 cm','5 × 5 cm','6 × 6 cm','7 × 7 cm','8 × 8 cm','Custom'].map(v => <option key={v}>{v}</option>)}</select>
                </label>
                {stickerSize === 'Custom' && <><label>Lebar (cm)<input type="number" min="0.1" step="0.1" value={customWidth} onChange={e => setCustomWidth(e.target.value)} placeholder="Masukkan lebar" /></label><label>Tinggi (cm)<input type="number" min="0.1" step="0.1" value={customHeight} onChange={e => setCustomHeight(e.target.value)} placeholder="Masukkan tinggi" /></label></>}
                <label>Satuan pesanan
                  <select value={orderUnit} onChange={e => setOrderUnit(e.target.value as 'pcs' | 'lembar')}><option value="lembar">Lembar</option><option value="pcs">Pcs</option></select>
                </label>
                <label>Jumlah (minimal 1 lembar)
                  <input type="number" min="1" step="1" value={quantity} onChange={e => setQuantity(Math.max(1, Math.floor(Number(e.target.value) || 1)))} />
                </label>
              </div>
              <div className="sticker-admin-note"><MessageCircle size={18}/><div><b>Kapasitas dan harga dikonfirmasi admin</b><p>Jumlah pcs per lembar, kebutuhan lembar, dan harga belum ditampilkan sampai spesifikasi produksi diverifikasi.</p></div></div>
            </section>
          ) : (
            <>
              {p.options.length > 0 && <div className="variant-fields configurator-fields-reference">{p.options.map(o => (
                <div className="variant-option-field" key={o.label}>
                  {/bahan/i.test(o.label) ? (
                    <>
                    <label className="variant-option-title">{o.label}
                      <select className="variant-accessible-select" value={selected[o.label]} onChange={e => setVariant(v => ({ ...v, [o.label]: e.target.value }))}>
                        {o.values.map(value => <option key={value} value={value}>{value}</option>)}
                      </select>
                    </label>
                    <div className="variant-visual-grid">
                      {o.values.map(value => {
                        const image = o.valueImages?.[value]?.[0]
                        return <button type="button" key={value} className={selected[o.label] === value ? 'selected' : ''} onClick={() => setVariant(v => ({ ...v, [o.label]: value }))}>
                          <span className="variant-visual-image">{image ? <img src={image} alt={value} loading="lazy" /> : <span>{value.slice(0,1).toUpperCase()}</span>}</span>
                          <span className="variant-visual-name">{value}</span>
                          <small>{selected[o.label] === value ? 'Dipilih' : 'Pilih bahan'}</small>
                        </button>
                      })}
                    </div>
                    </>
                  ) : (
                    <>
                    <b className="variant-option-title">{o.label}</b>
                    <select className="variant-accessible-select" aria-label={o.label} value={selected[o.label]} onChange={e => setVariant(v => ({ ...v, [o.label]: e.target.value }))}>{o.values.map(v => <option key={v} value={v}>{v}</option>)}</select>
                    <div className="product-option-cards">
                      {o.values.map(value => (
                        <button type="button" key={value} className={selected[o.label] === value ? 'selected' : ''} onClick={() => setVariant(v => ({ ...v, [o.label]: value }))}>
                          <span>{value}</span>
                          {Number(o.priceDeltas?.[value] || 0) > 0 && <small>+ {formatRupiah(Number(o.priceDeltas?.[value]))}</small>}
                          {Number(o.priceDeltas?.[value] || 0) < 0 && <small>{formatRupiah(Number(o.priceDeltas?.[value]))}</small>}
                        </button>
                      ))}
                    </div>
                    </>
                  )}
                </div>
              ))}</div>}
              <label className="quantity-field">Jumlah (minimum {p.minOrder} {p.quantityUnit})<input type="number" min={p.minOrder} step="1" value={quantity} onChange={e => setQuantity(Math.max(p.minOrder, Math.floor(Number(e.target.value) || p.minOrder)))}/></label>
            </>
          )}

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

          <div className="design-upload-box design-upload-box-reference">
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

          <section className="product-order-summary product-order-summary-reference" aria-label="Ringkasan pesanan">
            <div><small>Ringkasan pesanan</small><b>{quantity} {isStickerCustom ? orderUnit : p.quantityUnit}</b></div>
            <div className="product-order-summary-options">{Object.entries(selected).map(([label, value]) => <span key={label}>{label}: <b>{value}</b></span>)}</div>
            <strong>{isStickerCustom ? (hasStickerPrice ? formatRupiah(Number(stickerPriceRule?.price_per_sheet)) : 'Harga dikonfirmasi admin') : p.priceKnown === false ? 'Harga dikonfirmasi admin' : formatRupiah(estimatedTotal)}</strong>
          </section>
          <div className="detail-actions detail-actions-reference">
            {isStickerCustom && stickerWaUrl ? <a className="btn btn-whatsapp" href={stickerWaUrl} target="_blank" rel="noopener noreferrer"><MessageCircle size={17}/> Konfirmasi ke Admin</a> : null}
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
