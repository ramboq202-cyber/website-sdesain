import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, MessageCircle, ShoppingBag } from 'lucide-react'
import { calculateIndicativeLineTotal, formatRupiah } from '../data'
import { useShop } from '../store'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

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

const whatsappNumber = (import.meta.env.VITE_WHATSAPP_NUMBER as string | undefined || '6285721779589').replace(/\\D/g, '')
const turnstileSiteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined
const onlineCheckoutEnabled = Boolean(turnstileSiteKey && isSupabaseConfigured && supabase)

export function Checkout() {
  const { cart } = useShop()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [captchaToken, setCaptchaToken] = useState('')
  const [captchaReady, setCaptchaReady] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const captchaRef = useRef<HTMLDivElement>(null)
  const widgetIdRef = useRef<string | null>(null)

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
    if (!whatsappNumber) { setError('Nomor WhatsApp toko belum dikonfigurasi oleh admin.'); return }
    if (!cart.length) { setError('Keranjang masih kosong.'); return }
    if (submitting) return
    setError('')
    setNotice('')
    setSubmitting(true)

    let orderNumber = ''
    const whatsappWindow = window.open('about:blank', '_blank')
    if (onlineCheckoutEnabled) {
      if (!captchaToken) {
        whatsappWindow?.close()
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
          customer: { name: name.trim(), phone: phone.trim(), email: email.trim() || null, notes: notes.trim() || null },
          items,
          captchaToken,
        },
      })
      if (checkoutError || !data?.orderNumber) {
        whatsappWindow?.close()
        setSubmitting(false)
        setError(data?.error || 'Pesanan gagal disimpan. Silakan coba lagi atau lanjutkan melalui WhatsApp.')
        return
      }
      orderNumber = String(data.orderNumber)
      setNotice('Permintaan berhasil tersimpan dengan nomor ' + orderNumber + '. Tim SDESAIN akan menghubungi Anda untuk konfirmasi harga dan detail.')
    }

    const lines = cart.map((item, index) => {
      const choices = Object.entries(item.variant).map(([key, value]) => key + ': ' + value).join(', ')
      const price = item.product.priceKnown === false ? 'Perlu penawaran' : formatRupiah(calculateIndicativeLineTotal(item.product, item.quantity, item.variant)) + ' (estimasi)'
      return (index + 1) + '. ' + item.product.name + '\\n   ' + choices + '\\n   Jumlah: ' + item.quantity + ' ' + item.product.quantityUnit + '\\n   Subtotal: ' + price
    })
    const hasQuote = cart.some(item => item.product.priceKnown === false)
    const message = [
      'Halo SDESAIN Percetakan, saya ingin mengajukan permintaan pesanan:',
      orderNumber ? 'Nomor permintaan: ' + orderNumber : '',
      '',
      ...lines,
      '',
      'Nama: ' + name.trim(),
      'WhatsApp pelanggan: ' + phone.trim(),
      email.trim() ? 'Email: ' + email.trim() : '',
      notes.trim() ? 'Catatan: ' + notes.trim() : '',
      '',
      hasQuote ? 'Mohon informasikan penawaran harga untuk produk terkait.' : 'Mohon konfirmasi harga final, spesifikasi, dan ongkir.',
      'Catatan: harga yang tercantum masih berupa estimasi, bukan tagihan.'
    ].filter(Boolean).join('\\n')
    const whatsappUrl = 'https://wa.me/' + whatsappNumber + '?text=' + encodeURIComponent(message)
    if (whatsappWindow) whatsappWindow.location.href = whatsappUrl
    else window.location.href = whatsappUrl
    setSubmitting(false)
  }

  if (!cart.length) return <div className="wrap page-wrap"><div className="empty-cart"><ShoppingBag size={40}/><h1>Keranjang masih kosong</h1><p>Pilih produk terlebih dahulu sebelum mengirim permintaan pesanan.</p><Link className="btn btn-primary" to="/produk">Lihat Produk</Link></div></div>

  return <div className="wrap page-wrap">
    <div className="page-banner compact"><span className="eyebrow">PERMINTAAN PESANAN</span><h1>Checkout</h1><p>Isi kontak Anda untuk meneruskan rincian pesanan ke WhatsApp SDESAIN.</p></div>
    <div className="cart-layout">
      <form className="content-panel contact-form" onSubmit={submit}>
        <label>Nama lengkap<input required maxLength={100} value={name} onChange={event => setName(event.target.value)} placeholder="Nama Anda"/></label>
        <label>Nomor WhatsApp<input required type="tel" maxLength={24} value={phone} onChange={event => setPhone(event.target.value)} placeholder="08xxxxxxxxxx"/></label>
        <label>Email (opsional)<input type="email" maxLength={150} value={email} onChange={event => setEmail(event.target.value)} placeholder="email@contoh.com"/></label>
        <label>Catatan pesanan (opsional)<textarea rows={4} maxLength={1000} value={notes} onChange={event => setNotes(event.target.value)} placeholder="Ukuran khusus, tenggat, atau permintaan lainnya"/></label>
        {onlineCheckoutEnabled && <div className="checkout-captcha"><div ref={captchaRef}/>{!captchaReady && <small>Memuat verifikasi keamanan...</small>}</div>}
        {notice && <p className="admin-success" role="status">{notice}</p>}
        {error && <p className="admin-error" role="alert">{error}</p>}
        {!onlineCheckoutEnabled && <p className="demo-disclaimer">Checkout online belum diaktifkan. Permintaan tetap dapat dikirim melalui WhatsApp; pesanan belum tersimpan di dashboard admin.</p>}
        <button className="btn btn-primary full" type="submit" disabled={submitting || (onlineCheckoutEnabled && !captchaToken)}><MessageCircle size={17}/> {submitting ? 'Mengirim...' : onlineCheckoutEnabled ? 'Simpan Pesanan & Lanjut WhatsApp' : 'Kirim Permintaan via WhatsApp'}</button>
        <p className="demo-disclaimer">Ini adalah permintaan penawaran/pemesanan, bukan pembayaran atau konfirmasi pesanan otomatis. Tim SDESAIN akan mengonfirmasi harga final, ketersediaan, dan ongkos kirim.</p>
      </form>
      <aside className="summary-card content-panel"><h3>Ringkasan Produk</h3>{cart.map(item=><div key={item.key}><span>{item.product.name} × {item.quantity}<small>{Object.entries(item.variant).map(([key,value])=>key + ': ' + value).join(' · ')}</small></span><b>{item.product.priceKnown === false ? 'Penawaran' : formatRupiah(calculateIndicativeLineTotal(item.product,item.quantity,item.variant))}</b></div>)}<hr/><p><Link to="/keranjang"><ArrowLeft size={14}/> Kembali ke keranjang untuk mengubah pesanan</Link></p></aside>
    </div>
  </div>
}
