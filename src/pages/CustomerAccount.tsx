import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { LogOut, Package, Save, Upload, UserRound, Heart } from 'lucide-react'
import { formatRupiah } from '../data'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { usePageSeo } from '../lib/seo'
import { useSiteSettings } from '../lib/settings'

type UserOrder = {
  id: string; order_number: string; status: string; payment_status: string; total: number; created_at: string
}

export function CustomerAccount() {
  const { settings } = useSiteSettings()
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [user, setUser] = useState<{ id: string; email?: string } | null>(null)
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [orders, setOrders] = useState<UserOrder[]>([])
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  usePageSeo({
    title: `Akun Pelanggan — ${settings.site_general.brand_name}`,
    description: 'Kelola profil, riwayat pesanan, dan unggah bukti pembayaran atau file desain di SDESAIN Percetakan.',
    canonicalPath: '/akun',
    baseUrl: settings.seo_config.canonical_base_url,
  })

  const loadAccountData = useCallback(async (userId: string) => {
    if (!supabase) return
    const [profileRes, orderRes] = await Promise.all([
      supabase.from('profiles').select('full_name,phone').eq('id', userId).maybeSingle(),
      supabase.from('orders').select('id,order_number,status,payment_status,total,created_at').eq('customer_id', userId).order('created_at', { ascending: false }).limit(50),
    ])
    if (profileRes.data) {
      setFullName(profileRes.data.full_name || '')
      setPhone(profileRes.data.phone || '')
    }
    if (orderRes.data) setOrders(orderRes.data as UserOrder[])
  }, [])

  useEffect(() => {
    if (!supabase || !isSupabaseConfigured) { setLoading(false); return }
    let active = true
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_ev, session) => {
      if (!active) return
      const next = session?.user ? { id: session.user.id, email: session.user.email } : null
      setUser(next)
      if (next) void loadAccountData(next.id)
      setLoading(false)
    })
    void supabase.auth.getUser().then(({ data }) => {
      if (!active) return
      const next = data.user ? { id: data.user.id, email: data.user.email } : null
      setUser(next)
      if (next) void loadAccountData(next.id)
      setLoading(false)
    }, () => { if (active) setLoading(false) })
    return () => { active = false; subscription.unsubscribe() }
  }, [loadAccountData])

  async function handleAuth(event: FormEvent) {
    event.preventDefault()
    if (!supabase || busy) return
    setBusy(true); setError(''); setNotice('')
    if (mode === 'login') {
      const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
      if (err) setError('Email atau kata sandi tidak sesuai.')
      else { setPassword(''); setNotice('Berhasil masuk ke akun Anda.') }
    } else {
      const { error: err } = await supabase.auth.signUp({ email: email.trim(), password })
      if (err) setError(err.message || 'Pendaftaran gagal. Periksa email dan kata sandi (min. 6 karakter).')
      else { setPassword(''); setNotice('Akun dibuat! Silakan cek email untuk verifikasi jika diaktifkan.') }
    }
    setBusy(false)
  }

  async function saveProfile(event: FormEvent) {
    event.preventDefault()
    if (!supabase || !user || busy) return
    setBusy(true); setError(''); setNotice('')
    const { error: err } = await supabase.from('profiles').upsert({
      id: user.id,
      full_name: fullName.trim() || null,
      phone: phone.trim() || null,
    })
    setBusy(false)
    if (err) setError('Profil gagal disimpan.')
    else setNotice('Profil berhasil diperbarui.')
  }

  async function uploadProof(order: UserOrder, event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file || !supabase || !user) return
    if (!['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setError('Bukti transfer harus JPG, PNG, WEBP, atau PDF maksimal 5 MB.')
      return
    }
    setBusy(true); setError(''); setNotice('')
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
    const path = `${user.id}/${order.order_number}-${crypto.randomUUID()}.${ext}`
    const { error: upErr } = await supabase.storage.from('payment-proofs').upload(path, file, {
      upsert: false, contentType: file.type,
    })
    setBusy(false)
    if (upErr) setError('Gagal mengunggah bukti pembayaran.')
    else setNotice(`Bukti pembayaran untuk ${order.order_number} berhasil diunggah. Admin akan memverifikasi secara manual.`)
  }

  async function handleLogout() {
    if (!supabase) return
    await supabase.auth.signOut()
    setUser(null); setOrders([]); setNotice('')
  }

  if (!isSupabaseConfigured || !supabase) {
    return (
      <div className="wrap page-wrap">
        <div className="content-panel"><p>Akun pelanggan membutuhkan konfigurasi Supabase.</p></div>
      </div>
    )
  }

  if (loading) {
    return <div className="wrap page-wrap"><div className="empty-state">Memuat akun...</div></div>
  }

  if (!user) {
    return (
      <div className="wrap page-wrap">
        <div className="content-panel account-auth-card">
          <img src="/assets/brand/logo-bulat.webp" alt="Logo SDESAIN" className="account-avatar" width="56" height="56" />
          <span className="eyebrow">AKUN PELANGGAN</span>
          <h1>{mode === 'login' ? 'Masuk Akun' : 'Daftar Akun Baru'}</h1>
          <p>Simpan riwayat pesanan, kelola profil, dan unggah file desain langsung ke server aman.</p>
          <div className="calc-tabs" style={{ marginBottom: 14 }}>
            <button type="button" className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>Masuk</button>
            <button type="button" className={mode === 'signup' ? 'active' : ''} onClick={() => setMode('signup')}>Daftar</button>
          </div>
          <form className="contact-form" onSubmit={handleAuth}>
            <label>Email<input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="email@contoh.com" /></label>
            <label>Kata sandi<input type="password" required minLength={6} value={password} onChange={e => setPassword(e.target.value)} placeholder="Minimal 6 karakter" /></label>
            {notice && <p className="admin-success" role="status">{notice}</p>}
            {error && <p className="admin-error" role="alert">{error}</p>}
            <button className="btn btn-primary full" type="submit" disabled={busy}>
              <UserRound size={16} /> {busy ? 'Memproses...' : mode === 'login' ? 'Masuk' : 'Buat Akun'}
            </button>
          </form>
        </div>
      </div>
    )
  }

  return (
    <div className="wrap page-wrap">
      <div className="page-banner compact account-banner">
        <div className="account-banner-left">
          <img src="/assets/brand/logo-bulat.webp" alt="Avatar pelanggan" className="account-avatar" width="56" height="56" />
          <div>
            <span className="eyebrow">AKUN PELANGGAN</span>
            <h1>{fullName || user.email || 'Pelanggan SDESAIN'}</h1>
            <p>{user.email}</p>
          </div>
        </div>
        <div className="hero-buttons">
          <Link to="/wishlist" className="btn btn-light"><Heart size={15} /> Wishlist</Link>
          <button type="button" className="btn btn-outline-light" onClick={handleLogout}><LogOut size={15} /> Keluar</button>
        </div>
      </div>

      {notice && <p className="admin-success" role="status" style={{ marginTop: 18 }}>{notice}</p>}
      {error && <p className="admin-error" role="alert" style={{ marginTop: 18 }}>{error}</p>}

      <div className="account-grid">
        <form className="content-panel contact-form" onSubmit={saveProfile} style={{ margin: 0 }}>
          <h3>Profil Saya</h3>
          <label>Nama lengkap<input value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Nama Anda" /></label>
          <label>Nomor WhatsApp<input value={phone} onChange={e => setPhone(e.target.value)} placeholder="08xxxxxxxxxx" /></label>
          <button className="btn btn-primary" type="submit" disabled={busy}><Save size={15} /> Simpan Profil</button>
        </form>

        <section className="content-panel" style={{ margin: 0, maxWidth: 'none' }}>
          <h3><Package size={17} style={{ verticalAlign: 'middle' }} /> Riwayat Pesanan Saya</h3>
          {!orders.length ? (
            <p>Belum ada pesanan yang terhubung ke akun ini. Gunakan <Link to="/lacak-pesanan" className="inline-link">Lacak Pesanan</Link> jika Anda memesan sebagai tamu.</p>
          ) : (
            <div className="admin-order-list">
              {orders.map(order => (
                <article className="admin-editor" key={order.id} style={{ margin: '10px 0' }}>
                  <div className="admin-order-heading">
                    <div><b>{order.order_number}</b><small>{new Date(order.created_at).toLocaleString('id-ID')}</small></div>
                    <span className="admin-order-status">{order.status}</span>
                  </div>
                  <div className="admin-order-total" style={{ marginTop: 10 }}>
                    <span>Pembayaran: {order.payment_status}</span>
                    <b>{Number(order.total) > 0 ? formatRupiah(Number(order.total)) : 'Konfirmasi Admin'}</b>
                  </div>
                  {order.payment_status !== 'paid' && (
                    <label className="upload-label" style={{ marginTop: 10 }}>
                      <Upload size={14} /> <span>Unggah Bukti Transfer (JPG/PNG/PDF, maks 5 MB)</span>
                      <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={e => void uploadProof(order, e)} />
                    </label>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
