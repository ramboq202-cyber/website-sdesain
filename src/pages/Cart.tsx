import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Minus, Plus, Trash2, ArrowRight, ShoppingBag, Tag, X } from 'lucide-react'
import { useShop } from '../store'
import { calculateIndicativeLineTotal, formatRupiah } from '../data'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { usePageSeo } from '../lib/seo'
import { useSiteSettings } from '../lib/settings'

export function Cart() {
  const { settings } = useSiteSettings()
  const { cart, removeFromCart, updateQuantity, cartTotal, coupon, setCoupon } = useShop()
  const [couponInput, setCouponInput] = useState(coupon?.code || '')
  const [couponMessage, setCouponMessage] = useState('')
  const [couponError, setCouponError] = useState('')
  const [checkingCoupon, setCheckingCoupon] = useState(false)

  usePageSeo({
    title: `Keranjang Belanja — ${settings.site_general.brand_name}`,
    description: 'Periksa produk, varian, jumlah, dan kupon diskon sebelum checkout di SDESAIN Percetakan.',
    canonicalPath: '/keranjang',
    baseUrl: settings.seo_config.canonical_base_url,
  })

  const hasQuote = cart.some(item => item.product.priceKnown === false)
  const discountAmount = !hasQuote && coupon ? Math.min(cartTotal, coupon.discountAmount) : 0
  const grandTotal = Math.max(0, cartTotal - discountAmount)

  async function applyCoupon(event: FormEvent) {
    event.preventDefault()
    setCouponMessage('')
    setCouponError('')
    const code = couponInput.trim().toUpperCase()
    if (!code) { setCouponError('Masukkan kode kupon.'); return }
    if (!supabase || !isSupabaseConfigured) {
      setCouponError('Validasi kupon membutuhkan koneksi Supabase aktif.')
      return
    }
    setCheckingCoupon(true)
    const { data, error } = await supabase.rpc('validate_coupon_public', {
      p_code: code,
      p_subtotal: cartTotal,
    })
    setCheckingCoupon(false)
    if (error || !data?.valid) {
      setCoupon(null)
      setCouponError(data?.error || 'Kupon tidak dapat digunakan.')
      return
    }
    setCoupon({
      code: data.code,
      name: data.name,
      discountAmount: Number(data.discount_amount || 0),
      discountType: data.discount_type,
      discountValue: Number(data.discount_value || 0),
    })
    setCouponMessage(`Kupon ${data.code} diterapkan (${data.name}).`)
  }

  return (
    <div className="wrap page-wrap">
      <div className="page-banner compact">
        <span className="eyebrow">PESANAN ANDA</span>
        <h1>Keranjang Belanja</h1>
        <p>Periksa kembali produk, varian, catatan desain, dan jumlah pesanan Anda.</p>
      </div>
      {!cart.length ? (
        <div className="empty-cart">
          <ShoppingBag size={42} />
          <h2>Keranjang masih kosong</h2>
          <p>Yuk, temukan produk cetak atau hitung estimasi ukuran custom yang Anda butuhkan.</p>
          <div className="hero-buttons" style={{ justifyContent: 'center' }}>
            <Link className="btn btn-primary" to="/produk">Jelajahi Produk</Link>
            <Link className="btn btn-outline-dark" to="/custom">Buka Kalkulator</Link>
          </div>
        </div>
      ) : (
        <div className="cart-layout">
          <div className="cart-list">
            {cart.map(item => {
              const lineTotal = typeof item.customEstimate === 'number' && item.customEstimate > 0
                ? item.customEstimate
                : calculateIndicativeLineTotal(item.product, item.quantity, item.variant)
              return (
                <article className="cart-row" key={item.key}>
                  <img src={item.product.image} alt={item.product.name} />
                  <div className="cart-row-info">
                    <b>{item.product.name}</b>
                    <small>{Object.entries(item.variant).map(([k, v]) => k + ': ' + v).join(' · ')}</small>
                    {item.designFileName && <small className="cart-meta">File desain: {item.designFileName}</small>}
                    {item.requestDesignHelp && <small className="cart-meta">Minta bantuan desain SDESAIN</small>}
                    {item.designNote && <small className="cart-meta">Catatan: {item.designNote}</small>}
                    <span>
                      {item.product.priceKnown === false
                        ? 'Harga perlu dikonfirmasi'
                        : `${formatRupiah(item.product.price)} / ${item.product.unit}`}
                    </span>
                    <strong>
                      {item.product.priceKnown === false ? 'Menunggu penawaran' : formatRupiah(lineTotal)}{' '}
                      <small>estimasi baris</small>
                    </strong>
                  </div>
                  <div className="cart-quantity">
                    <span className="cart-quantity-label">Jumlah ({item.product.quantityUnit})</span>
                    <div className="quantity-stepper">
                      <button type="button" onClick={() => updateQuantity(item.key, item.quantity - 1)} aria-label={`Kurangi ${item.product.name}`}>
                        <Minus size={14} />
                      </button>
                      <span aria-live="polite">{item.quantity}</span>
                      <button type="button" onClick={() => updateQuantity(item.key, item.quantity + 1)} aria-label={`Tambah ${item.product.name}`}>
                        <Plus size={14} />
                      </button>
                    </div>
                    <small>Minimum {item.product.minOrder} {item.product.quantityUnit}</small>
                  </div>
                  <button type="button" className="remove-button" onClick={() => removeFromCart(item.key)} aria-label={`Hapus ${item.product.name}`}>
                    <Trash2 />
                  </button>
                </article>
              )
            })}
          </div>

          <aside className="summary-card">
            <h3>Ringkasan Pesanan</h3>
            {!hasQuote && (
              <form className="coupon-form" onSubmit={applyCoupon}>
                <label htmlFor="coupon-code"><Tag size={13} /> Kode Kupon</label>
                <div className="coupon-input-row">
                  <input
                    id="coupon-code"
                    value={couponInput}
                    onChange={e => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Masukkan kode"
                  />
                  <button type="submit" className="admin-secondary" disabled={checkingCoupon}>
                    {checkingCoupon ? '...' : 'Pakai'}
                  </button>
                </div>
                {couponMessage && <small className="upload-status ok">{couponMessage}</small>}
                {couponError && <small className="upload-status err">{couponError}</small>}
                {coupon && (
                  <button type="button" className="clear-coupon" onClick={() => { setCoupon(null); setCouponInput(''); setCouponMessage('') }}>
                    <X size={12} /> Hapus kupon {coupon.code}
                  </button>
                )}
              </form>
            )}
            <div><span>Subtotal estimasi</span><b>{hasQuote ? 'Menunggu penawaran' : formatRupiah(cartTotal)}</b></div>
            {discountAmount > 0 && <div><span>Diskon ({coupon?.code})</span><b>-{formatRupiah(discountAmount)}</b></div>}
            <div><span>Ongkos kirim</span><span>Dihitung saat konfirmasi</span></div>
            <hr />
            <div className="summary-total"><span>Total sementara</span><b>{hasQuote ? 'Menunggu penawaran' : formatRupiah(grandTotal)}</b></div>
            <p>
              {hasQuote
                ? 'Sebagian produk memerlukan penawaran. Total akhir akan dikonfirmasi oleh admin SDESAIN.'
                : 'Subtotal dihitung dari harga katalog/kalkulator. Harga final, spesifikasi, dan ongkos kirim tetap dikonfirmasi SDESAIN.'}
            </p>
            <Link to="/checkout" className="btn btn-primary full">Lanjut ke Checkout <ArrowRight size={16} /></Link>
            <small className="checkout-disabled-note">
              Pesanan tidak langsung dianggap lunas sebelum verifikasi pembayaran resmi dari admin SDESAIN.
            </small>
          </aside>
        </div>
      )}
    </div>
  )
}
