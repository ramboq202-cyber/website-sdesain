import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, MessageCircle, ShoppingBag } from 'lucide-react'
import { calculateIndicativeLineTotal, formatRupiah } from '../data'
import { useShop } from '../store'

const whatsappNumber = (import.meta.env.VITE_WHATSAPP_NUMBER as string | undefined || '6285721779589').replace(/\D/g, '')

export function Checkout() {
  const { cart } = useShop()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!whatsappNumber) { setError('Nomor WhatsApp toko belum dikonfigurasi oleh admin.'); return }
    if (!cart.length) { setError('Keranjang masih kosong.'); return }
    const lines = cart.map((item, index) => {
      const choices = Object.entries(item.variant).map(([key, value]) => key + ': ' + value).join(', ')
      const price = item.product.priceKnown === false ? 'Perlu penawaran' : formatRupiah(calculateIndicativeLineTotal(item.product, item.quantity, item.variant)) + ' (estimasi)'
      return (index + 1) + '. ' + item.product.name + '\n   ' + choices + '\n   Jumlah: ' + item.quantity + ' ' + item.product.quantityUnit + '\n   Subtotal: ' + price
    })
    const hasQuote = cart.some(item => item.product.priceKnown === false)
    const message = [
      'Halo SDESAIN Percetakan, saya ingin mengajukan permintaan pesanan:',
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
    ].filter(Boolean).join('\n')
    window.open('https://wa.me/' + whatsappNumber + '?text=' + encodeURIComponent(message), '_blank', 'noopener,noreferrer')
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
        {error && <p className="admin-error" role="alert">{error}</p>}
        {!whatsappNumber && <p className="demo-disclaimer">Admin perlu mengisi VITE_WHATSAPP_NUMBER pada environment hosting sebelum tombol kirim dapat digunakan.</p>}
        <button className="btn btn-primary full" type="submit" disabled={!whatsappNumber}><MessageCircle size={17}/> Kirim Permintaan via WhatsApp</button>
        <p className="demo-disclaimer">Ini adalah permintaan penawaran/pemesanan, bukan pembayaran atau konfirmasi pesanan otomatis. Tim SDESAIN akan mengonfirmasi harga final, ketersediaan, dan ongkos kirim.</p>
      </form>
      <aside className="summary-card content-panel"><h3>Ringkasan Produk</h3>{cart.map(item=><div key={item.key}><span>{item.product.name} × {item.quantity}<small>{Object.entries(item.variant).map(([key,value])=>key + ': ' + value).join(' · ')}</small></span><b>{item.product.priceKnown === false ? 'Penawaran' : formatRupiah(calculateIndicativeLineTotal(item.product,item.quantity,item.variant))}</b></div>)}<hr/><p><Link to="/keranjang"><ArrowLeft size={14}/> Kembali ke keranjang untuk mengubah pesanan</Link></p></aside>
    </div>
  </div>
}
