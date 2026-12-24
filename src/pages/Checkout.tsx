import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, MessageCircle, ShoppingBag, CheckCircle2, ShieldCheck } from 'lucide-react'
import { calculateIndicativeLineTotal, formatRupiah } from '../data'
import { useShop } from '../store'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { buildWhatsAppUrl, resolveWhatsappNumber, useSiteSettings } from '../lib/settings'
import { usePageSeo } from '../lib/seo'

declare global {
  interface Window {
    turnstile?: {
      render: (container: HTMLElement, options: {
        sitekey: string
        callback: (token: string) => void
        'expired-callback'?: () => void
        'error-callback'?: () => void
      }) => string
      remove: (widgetId: string) => void
    }
    onTurnstileLoad?: () => void
  }
}

const turnstileSiteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined
const onlineCheckoutEnabled = Boolean(turnstileSiteKey && isSupabaseConfigured && supabase)

export function Checkout() {
  const { settings } = useSiteSettings()
  const { cart, cartTotal, coupon, clearCart } = useShop()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [address, setAddress] = useState('')
  const [city, setCity] = useState('')
  const [shippingMethod, setShippingMethod] = useState(
    settings.shipping_config.methods.find(m => m.is_active)?.id || 'courier',
  )
  const [paymentMethod, setPaymentMethod] = useState('bank_transfer')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')
  const [confirmedOrder, setConfirmedOrder] = useState<{ number: string; waUrl: string | null } | null>(null)
  const [captchaToken, setCaptchaToken] = useState('')
  const [captchaReady, setCaptchaReady] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const captchaRef = useRef<HTMLDivElement>(null)
  const widgetIdRef = useRef<string | null>(null)

  usePageSeo({
    title: `Checkout — ${settings.site_general.brand_name}`,
    description: 'Lengkapi detail kontak, alamat, pengiriman, dan metode pembayaran untuk mengajukan pesanan cetak di SDESAIN.',
    canonicalPath: '/checkout',
    baseUrl: settings.seo_config.canonical_base_url,
  })

  const whatsappNumber = resolveWhatsappNumber(settings.contact_public)
  const activeShippingMethods = settings.shipping_config.methods.filter(m => m.is_active)
  const selectedShipping = activeShippingMethods.find(m => m.id === shippingMethod)
  const hasQuote = cart.some(item => item.product.priceKnown === false)
  const discountAmount = !hasQuote && coupon ? Math.min(cartTotal, coupon.discountAmount) : 0
  const shippingCost = Number(selectedShipping?.base_cost || 0)
  const estimatedGrandTotal = Math.max(0, cartTotal - discountAmount + shippingCost)

  useEffect(() => {
    if (!onlineCheckoutEnabled || !turnstileSiteKey || !captchaRef.current) return
    let active = true
    const render = () => {
      if (!active || !window.turnstile || !captchaRef.current || widgetIdRef.current) return
      widgetIdRef.current = window.turnstile.render(captchaRef.current, {
        sitekey: turnstileSiteKey,
        callback: token => setCaptchaToken(token),
        'expired-callback': () => setCaptchaToken(''),
        'error-callback': () => { setCaptchaToken(''); setError('Verifikasi keamanan gagal dimuat. Muat ulang halaman.') },
      })
      setCaptchaReady(true)
    }
    if (window.turnstile) render()
    else {
      window.onTurnstileLoad = render
      const existing = document.querySelector<HTMLScriptElement>('script[data-turnstile-script]')
      if (!existing) {
        const script = document.createElement('script')
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?onload=onTurnstileLoad&render=explicit'
        script.async = true
        script.defer = true
        script.dataset.turnstileScript = 'true'
        document.head.appendChild(script)
      }
    }
    return () => {
      active = false
      if (widgetIdRef.current && window.turnstile) window.turnstile.remove(widgetIdRef.current)
      widgetIdRef.current = null
      window.onTurnstileLoad = undefined
    }
  }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!cart.length) { setError('Keranjang masih kosong.'); return }
    if (submitting) return
    setError('')
    setSubmitting(true)

    let orderNumber = ''
    const designRefs = cart
      .filter(item => item.designStoragePath || item.designFileName || item.requestDesignHelp)
      .map(item => `${item.product.name}: ${[
        item.designStoragePath ? `storage=${item.designStoragePath}` : '',
        item.designFileName ? `file=${item.designFileName}` : '',
        item.requestDesignHelp ? 'butuh bantuan desain' : '',
        item.designNote ? `catatan=${item.designNote}` : '',
      ].filter(Boolean).join(' | ')}`)
    const combinedNotes = [
      notes.trim(),
      `Pengiriman: ${selectedShipping?.label || shippingMethod}`,
      shippingMethod !== 'pickup' && address.trim() ? `Alamat: ${address.trim()}${city.trim() ? ', ' + city.trim() : ''}` : '',
      `Pembayaran: ${paymentMethod === 'bank_transfer' ? 'Transfer Bank Manual' : paymentMethod === 'qris' ? 'QRIS' : 'Bayar di Outlet'}`,
      coupon ? `Kupon: ${coupon.code}` : '',
      designRefs.length ? `Desain:\n${designRefs.join('\n')}` : '',
    ].filter(Boolean).join('\n')

    if (onlineCheckoutEnabled) {
      if (!captchaToken) {
        setSubmitting(false)
        setError('Selesaikan verifikasi keamanan terlebih dahulu.')
        return
      }
      const items = cart.map(item => ({
        product_id: item.product.id,
        quantity: item.quantity,
        options: item.variant,
      }))
      const { data, error: checkoutError } = await supabase!.functions.invoke('create-guest-order', {
        body: {
          customer: {
            name: name.trim(),
            phone: phone.trim(),
            email: email.trim() || null,
            notes: combinedNotes || null,
          },
          items,
          captchaToken,
        },
      })
      if (checkoutError || !data?.orderNumber) {
        setSubmitting(false)
        setError(data?.error || 'Pesanan gagal disimpan ke server. Periksa kembali koneksi atau gunakan konfirmasi manual.')
        return
      }
      orderNumber = String(data.orderNumber)
      clearCart()
    }

    const lines = cart.map((item, index) => {
      const choices = Object.entries(item.variant).map(([key, value]) => `${key}: ${value}`).join(', ')
      const lineTotal = typeof item.customEstimate === 'number' && item.customEstimate > 0
        ? item.customEstimate
        : calculateIndicativeLineTotal(item.product, item.quantity, item.variant)
      const price = item.product.priceKnown === false ? 'Perlu penawaran' : `${formatRupiah(lineTotal)} (estimasi)`
      return `${index + 1}. ${item.product.name}\n   ${choices}\n   Jumlah: ${item.quantity} ${item.product.quantityUnit}\n   Subtotal: ${price}${item.designFileName ? `\n   File desain: ${item.designFileName}` : ''}${item.requestDesignHelp ? '\n   Minta bantuan desain SDESAIN' : ''}`
    })

    const message = [
      'Halo SDESAIN Percetakan, saya ingin mengajukan permintaan pesanan:',
      orderNumber ? `Nomor pesanan: ${orderNumber}` : '',
      '',
      ...lines,
      '',
      `Nama: ${name.trim()}`,
      `WhatsApp pelanggan: ${phone.trim()}`,
      email.trim() ? `Email: ${email.trim()}` : '',
      `Pengiriman: ${selectedShipping?.label || shippingMethod}`,
      shippingMethod !== 'pickup' && address.trim() ? `Alamat: ${address.trim()}${city.trim() ? ', ' + city.trim() : ''}` : '',
      `Pembayaran: ${paymentMethod === 'bank_transfer' ? 'Transfer Bank Manual' : paymentMethod === 'qris' ? 'QRIS' : 'Bayar di Outlet'}`,
      coupon ? `Kupon: ${coupon.code} (-${formatRupiah(discountAmount)})` : '',
      notes.trim() ? `Catatan: ${notes.trim()}` : '',
      '',
      hasQuote
        ? 'Mohon informasikan penawaran harga resmi untuk produk terkait.'
        : `Total estimasi sementara: ${formatRupiah(estimatedGrandTotal)}. Mohon konfirmasi harga final, ketersediaan, dan ongkir.`,
      'Catatan: Pembayaran hanya sah setelah verifikasi resmi admin SDESAIN.',
    ].filter(Boolean).join('\n')

    const waUrl = buildWhatsAppUrl(whatsappNumber, message)
    setConfirmedOrder({ number: orderNumber || 'DRAFT-WA', waUrl })
    setSubmitting(false)
    if (waUrl && !onlineCheckoutEnabled) {
      window.open(waUrl, '_blank', 'noopener,noreferrer')
    }
  }

  if (confirmedOrder) {
    return (
      <div className="wrap page-wrap">
        <div className="content-panel order-confirmed-card">
          <CheckCircle2 size={44} className="confirmed-icon" />
          <span className="eyebrow">PERMINTAAN DITERIMA</span>
          <h1>{confirmedOrder.number !== 'DRAFT-WA' ? `Pesanan ${confirmedOrder.number}` : 'Rincian Pesanan Siap Dikirim'}</h1>
          <p>
            Status pembayaran saat ini: <b>Menunggu Konfirmasi &amp; Verifikasi Admin</b>. Jangan melakukan transfer sebelum menerima instruksi pembayaran resmi SDESAIN.
          </p>
          <div className="hero-buttons" style={{ justifyContent: 'center' }}>
            {confirmedOrder.waUrl && (
              <a className="btn btn-whatsapp" href={confirmedOrder.waUrl} target="_blank" rel="noopener noreferrer">
                <MessageCircle size={17} /> Kirim ke WhatsApp SDESAIN
              </a>
            )}
            {confirmedOrder.number !== 'DRAFT-WA' && (
              <Link className="btn btn-primary" to={`/lacak-pesanan?nomor=${encodeURIComponent(confirmedOrder.number)}`}>
                Lacak Pesanan
              </Link>
            )}
            <Link className="btn btn-outline-dark" to="/produk">Kembali ke Katalog</Link>
          </div>
          {!confirmedOrder.waUrl && (
            <p className="demo-disclaimer">
              Nomor WhatsApp resmi SDESAIN belum diatur oleh admin (`contact_public` / `VITE_WHATSAPP_NUMBER`). Silakan hubungi melalui halaman <Link to="/kontak" className="inline-link">Kontak</Link>.
            </p>
          )}
        </div>
      </div>
    )
  }

  if (!cart.length) {
    return (
      <div className="wrap page-wrap">
        <div className="empty-cart">
          <ShoppingBag size={40} />
          <h1>Keranjang masih kosong</h1>
          <p>Pilih produk terlebih dahulu sebelum mengirim permintaan pesanan.</p>
          <Link className="btn btn-primary" to="/produk">Lihat Produk</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="wrap page-wrap">
      <div className="page-banner compact">
        <span className="eyebrow">PERMINTAAN PESANAN</span>
        <h1>Checkout</h1>
        <p>Lengkapi informasi pelanggan, pengiriman, dan metode pembayaran. Pembayaran hanya diverifikasi secara resmi oleh admin.</p>
      </div>
      <div className="cart-layout">
        <form className="content-panel contact-form checkout-form" onSubmit={submit}>
          <h3>1. Informasi Pelanggan</h3>
          <div className="admin-form-grid">
            <label>Nama lengkap<input required maxLength={100} value={name} onChange={e => setName(e.target.value)} placeholder="Nama Anda" /></label>
            <label>Nomor WhatsApp<input required type="tel" maxLength={24} value={phone} onChange={e => setPhone(e.target.value)} placeholder="08xxxxxxxxxx" /></label>
            <label className="admin-span-2">Email (opsional)<input type="email" maxLength={150} value={email} onChange={e => setEmail(e.target.value)} placeholder="email@contoh.com" /></label>
          </div>

          <h3>2. Pengiriman</h3>
          <div className="radio-card-group">
            {activeShippingMethods.map(m => (
              <label key={m.id} className={shippingMethod === m.id ? 'radio-card active' : 'radio-card'}>
                <input type="radio" name="shipping" value={m.id} checked={shippingMethod === m.id} onChange={() => setShippingMethod(m.id)} />
                <div>
                  <b>{m.label}</b>
                  <small>{m.description}</small>
                </div>
                <strong>{m.base_cost > 0 ? formatRupiah(m.base_cost) : 'Konfirmasi'}</strong>
              </label>
            ))}
          </div>
          {shippingMethod !== 'pickup' && (
            <div className="admin-form-grid">
              <label className="admin-span-2">Alamat lengkap pengiriman<textarea rows={2} required value={address} onChange={e => setAddress(e.target.value)} placeholder="Jalan, nomor, RT/RW, kecamatan, kode pos" /></label>
              <label className="admin-span-2">Kota / Kabupaten<input required value={city} onChange={e => setCity(e.target.value)} placeholder="Contoh: Bandung / Jakarta Selatan" /></label>
            </div>
          )}

          <h3>3. Metode Pembayaran</h3>
          <div className="radio-card-group">
            <label className={paymentMethod === 'bank_transfer' ? 'radio-card active' : 'radio-card'}>
              <input type="radio" name="payment" value="bank_transfer" checked={paymentMethod === 'bank_transfer'} onChange={() => setPaymentMethod('bank_transfer')} />
              <div>
                <b>Transfer Bank Manual</b>
                <small>Verifikasi manual setelah admin mengirim total final &amp; nomor rekening resmi</small>
              </div>
            </label>
            <label className={paymentMethod === 'qris' ? 'radio-card active' : 'radio-card'}>
              <input type="radio" name="payment" value="qris" checked={paymentMethod === 'qris'} onChange={() => setPaymentMethod('qris')} />
              <div>
                <b>QRIS (Konfirmasi Admin)</b>
                <small>Kode pembayaran resmi dikirim setelah pesanan diverifikasi</small>
              </div>
            </label>
            <label className={paymentMethod === 'cash_at_outlet' ? 'radio-card active' : 'radio-card'}>
              <input type="radio" name="payment" value="cash_at_outlet" checked={paymentMethod === 'cash_at_outlet'} onChange={() => setPaymentMethod('cash_at_outlet')} />
              <div>
                <b>Bayar di Outlet</b>
                <small>Tersedia untuk pengambilan langsung</small>
              </div>
            </label>
          </div>
          <p className="demo-disclaimer">
            <ShieldCheck size={14} style={{ verticalAlign: 'middle' }} />{' '}
            {settings.payment_instructions_public.gateway_ready
              ? 'Integrasi payment gateway aktif.'
              : 'Arsitektur siap diintegrasikan dengan payment gateway Indonesia (Midtrans / Xendit). Saat ini seluruh pembayaran diverifikasi manual dan tidak pernah ditandai lunas otomatis.'}
          </p>

          <label>Catatan pesanan (opsional)<textarea rows={3} maxLength={1000} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Ukuran khusus, tenggat waktu, atau permintaan lainnya" /></label>
          {onlineCheckoutEnabled && (
            <div className="checkout-captcha">
              <div ref={captchaRef} />
              {!captchaReady && <small>Memuat verifikasi keamanan...</small>}
            </div>
          )}
          {error && <p className="admin-error" role="alert">{error}</p>}
          {!onlineCheckoutEnabled && (
            <p className="demo-disclaimer">
              Checkout server otomatis memerlukan `VITE_TURNSTILE_SITE_KEY` &amp; Edge Function `create-guest-order`. Anda tetap dapat mengajukan pesanan untuk dikonfirmasi admin.
            </p>
          )}
          <button
            className="btn btn-primary full"
            type="submit"
            disabled={submitting || (onlineCheckoutEnabled && !captchaToken)}
          >
            <MessageCircle size={17} />{' '}
            {submitting
              ? 'Memproses...'
              : onlineCheckoutEnabled
              ? 'Ajukan Pesanan Sekarang'
              : whatsappNumber
              ? 'Buat Ringkasan & Kirim WhatsApp'
              : 'Buat Ringkasan Pesanan'}
          </button>
        </form>

        <aside className="summary-card content-panel">
          <h3>Ringkasan Produk</h3>
          {cart.map(item => {
            const lineTotal = typeof item.customEstimate === 'number' && item.customEstimate > 0
              ? item.customEstimate
              : calculateIndicativeLineTotal(item.product, item.quantity, item.variant)
            return (
              <div key={item.key}>
                <span>
                  {item.product.name} × {item.quantity}
                  <small style={{ display: 'block', color: '#7b879c' }}>
                    {Object.entries(item.variant).map(([key, value]) => `${key}: ${value}`).join(' · ')}
                  </small>
                </span>
                <b>{item.product.priceKnown === false ? 'Penawaran' : formatRupiah(lineTotal)}</b>
              </div>
            )
          })}
          <hr />
          {!hasQuote && (
            <>
              <div><span>Subtotal</span><b>{formatRupiah(cartTotal)}</b></div>
              {discountAmount > 0 && <div><span>Diskon ({coupon?.code})</span><b>-{formatRupiah(discountAmount)}</b></div>}
              <div><span>Ongkir ({selectedShipping?.label})</span><b>{shippingCost > 0 ? formatRupiah(shippingCost) : 'Konfirmasi'}</b></div>
              <div className="summary-total"><span>Total Estimasi</span><b>{formatRupiah(estimatedGrandTotal)}</b></div>
            </>
          )}
          <p><Link to="/keranjang"><ArrowLeft size={14} /> Kembali ke keranjang untuk mengubah pesanan</Link></p>
        </aside>
      </div>
    </div>
  )
}
