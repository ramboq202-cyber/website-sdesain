import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  LayoutDashboard, Package, ShoppingCart, Users, Calculator, CreditCard,
  Tag, FileText, ShieldCheck, LockKeyhole, LogOut, LoaderCircle,
  TrendingUp, Clock, CheckCircle2,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatRupiah } from '../data'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { AdminCatalog } from './AdminCatalog'
import { AdminOrders } from './AdminOrders'
import { AdminPricing } from './admin/AdminPricing'
import { AdminCustomers } from './admin/AdminCustomers'
import { AdminOperations } from './admin/AdminOperations'
import { AdminPromotions } from './admin/AdminPromotions'
import { AdminCms } from './admin/AdminCms'
import { AdminSecurity } from './admin/AdminSecurity'

type AdminAccess = 'checking' | 'allowed' | 'denied'
type AdminRecord = { role: string; is_active: boolean }
type SectionKey = 'dashboard' | 'catalog' | 'pricing' | 'orders' | 'customers' | 'operations' | 'promotions' | 'cms' | 'security'

type DashboardMetrics = {
  revenueVerified: number
  totalOrders: number
  pendingPayments: number
  inProduction: number
  completedOrders: number
  productsCount: number
  recentOrders: { id: string; order_number: string; customer_name: string; status: string; payment_status: string; total: number; created_at: string }[]
}

const navItems: { key: SectionKey; icon: typeof LayoutDashboard; label: string }[] = [
  { key: 'dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { key: 'catalog', icon: Package, label: 'Produk & Media' },
  { key: 'pricing', icon: Calculator, label: 'Harga & Kalkulator' },
  { key: 'orders', icon: ShoppingCart, label: 'Pesanan' },
  { key: 'customers', icon: Users, label: 'Pelanggan' },
  { key: 'operations', icon: CreditCard, label: 'Pembayaran & Ongkir' },
  { key: 'promotions', icon: Tag, label: 'Promo & Kupon' },
  { key: 'cms', icon: FileText, label: 'CMS & Konten' },
  { key: 'security', icon: ShieldCheck, label: 'User & Log' },
]

export function Admin() {
  const [user, setUser] = useState<{ id: string; email?: string } | null>(null)
  const [authReady, setAuthReady] = useState(false)
  const [access, setAccess] = useState<AdminAccess>('checking')
  const [role, setRole] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [forgotPassword, setForgotPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState<'error' | 'success'>('error')
  const [section, setSection] = useState<SectionKey>('dashboard')
  const [metricsError, setMetricsError] = useState('')
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    revenueVerified: 0, totalOrders: 0, pendingPayments: 0, inProduction: 0,
    completedOrders: 0, productsCount: 0, recentOrders: [],
  })

  useEffect(() => {
    if (!supabase || !isSupabaseConfigured) {
      setAuthReady(true)
      setAccess('denied')
      return
    }
    let active = true
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) {
        setUser(session?.user ? { id: session.user.id, email: session.user.email } : null)
        setAuthReady(true)
      }
    })
    void supabase.auth.getUser().then(({ data, error }) => {
      if (!active) return
      setUser(!error && data.user ? { id: data.user.id, email: data.user.email } : null)
      setAuthReady(true)
    }, () => {
      if (active) { setUser(null); setAuthReady(true) }
    })
    return () => { active = false; subscription.unsubscribe() }
  }, [])

  useEffect(() => {
    if (!authReady) return
    if (!user || !supabase || !isSupabaseConfigured) {
      setAccess('denied')
      return
    }
    let active = true
    setAccess('checking')
    void supabase
      .from('admin_users')
      .select('role,is_active')
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return
        const record = data as AdminRecord | null
        const ok = !error && record?.is_active === true && ['owner', 'admin', 'staff'].includes(record.role)
        setRole(record?.role || '')
        setAccess(ok ? 'allowed' : 'denied')
      }, () => {
        if (active) setAccess('denied')
      })
    return () => { active = false }
  }, [authReady, user])

  const loadMetrics = useCallback(async () => {
    if (!supabase || access !== 'allowed') return
    const productsRes = await supabase.from('products').select('id', { count: 'exact', head: true })
    if (productsRes.error) {
      setMetricsError('Metrik produk gagal dimuat. Periksa izin akses admin.')
      return
    }

    // Read all orders in bounded pages so the dashboard does not silently stop at 200 rows.
    const pageSize = 1000
    let offset = 0
    let totalOrders = 0
    let revenueVerified = 0
    let pendingPayments = 0
    let inProduction = 0
    let completedOrders = 0
    let recentOrders: DashboardMetrics['recentOrders'] = []

    while (true) {
      const { data: rows, error: ordersError } = await supabase
        .from('orders')
        .select('id,order_number,customer_name,status,payment_status,total,created_at')
        .order('created_at', { ascending: false })
        .range(offset, offset + pageSize - 1)

      if (ordersError) {
        setMetricsError('Metrik pesanan gagal dimuat lengkap. Periksa izin akses admin dan coba muat ulang.')
        return
      }

      const page = rows || []
      if (offset === 0) recentOrders = page.slice(0, 6)
      totalOrders += page.length
      revenueVerified += page.filter(r => r.payment_status === 'paid').reduce((sum, r) => sum + Number(r.total || 0), 0)
      pendingPayments += page.filter(r => r.payment_status === 'unpaid' || r.payment_status === 'pending_verification').length
      inProduction += page.filter(r => r.status === 'production_queue' || r.status === 'in_production').length
      completedOrders += page.filter(r => r.status === 'completed').length

      if (page.length < pageSize) break
      offset += pageSize
    }

    setMetricsError('')
    setMetrics({
      revenueVerified,
      totalOrders,
      pendingPayments,
      inProduction,
      completedOrders,
      productsCount: productsRes.count || 0,
      recentOrders,
    })
  }, [access])

  useEffect(() => {
    if (access === 'allowed' && section === 'dashboard') {
      void loadMetrics()
    }
  }, [access, section, loadMetrics])

  async function handleSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase || busy) return
    setBusy(true); setMessage('')
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setBusy(false)
    if (error) setMessage('Email atau kata sandi tidak sesuai. Silakan periksa kembali.')
    else {
      setPassword('')
      const { data } = await supabase.auth.getUser()
      setUser(data.user ? { id: data.user.id, email: data.user.email } : null)
      setAuthReady(true)
    }
  }

  async function handlePasswordReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase || busy) return
    const normalizedEmail = email.trim()
    if (!normalizedEmail) {
      setMessage('Masukkan email admin terlebih dahulu.')
      setMessageType('error')
      return
    }
    setBusy(true)
    setMessage('')
    const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    setBusy(false)
    if (error) {
      setMessage('Email pemulihan gagal dikirim. Periksa alamat email dan konfigurasi Supabase.')
      setMessageType('error')
    } else {
      setMessage('Jika email terdaftar, instruksi pemulihan password akan dikirim. Periksa kotak masuk dan folder spam.')
      setMessageType('success')
    }
  }

  async function handleSignOut() {
    if (!supabase) return
    setBusy(true)
    await supabase.auth.signOut()
    setUser(null); setAccess('denied'); setBusy(false)
  }

  if (!isSupabaseConfigured || !supabase) {
    return (
      <main className="admin-auth-page">
        <section className="admin-auth-card">
          <LockKeyhole size={30} />
          <span className="eyebrow">SDESAIN ADMIN</span>
          <h1>Konfigurasi belum tersedia</h1>
          <p>Hubungkan URL Supabase dan publishable key melalui environment hosting sebelum masuk ke dashboard.</p>
          <Link to="/" className="btn btn-primary">Kembali ke website</Link>
        </section>
      </main>
    )
  }

  if (!authReady || (user && access === 'checking')) {
    return <main className="admin-auth-page"><div className="admin-auth-loading"><LoaderCircle className="spin" /> Memeriksa akses admin...</div></main>
  }

  if (!user) {
    return (
      <main className="admin-auth-page">
        <section className="admin-auth-card">
          <Link to="/" className="admin-auth-back">← Kembali ke website</Link>
          <img src="/assets/brand/logo-bulat.webp" alt="Logo SDESAIN" className="account-avatar" width="54" height="54" />
          <span className="eyebrow">SDESAIN CONTROL CENTER</span>
          <h1>Masuk Admin</h1>
          <p>Gunakan akun admin yang terdaftar pada Supabase untuk mengelola platform SDESAIN.</p>
          {forgotPassword ? (
            <form className="admin-login-form" onSubmit={handlePasswordReset}>
              <label htmlFor="admin-email">Email Admin</label>
              <input id="admin-email" type="email" autoComplete="username" required value={email} onChange={event => setEmail(event.target.value)} />
              {message && <p className={messageType === 'success' ? 'admin-success' : 'admin-login-error'} role={messageType === 'success' ? 'status' : 'alert'}>{message}</p>}
              <button className="btn btn-primary full" type="submit" disabled={busy}>{busy ? 'Mengirim...' : 'Kirim Link Reset Password'}</button>
              <button className="admin-secondary" type="button" onClick={() => { setForgotPassword(false); setMessage('') }}>Kembali ke login</button>
            </form>
          ) : (
            <form className="admin-login-form" onSubmit={handleSignIn}>
              <label htmlFor="admin-email">Email Admin</label>
              <input id="admin-email" type="email" autoComplete="username" required value={email} onChange={event => setEmail(event.target.value)} />
              <label htmlFor="admin-password">Kata sandi</label>
              <input id="admin-password" type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} />
              {message && <p className="admin-login-error" role="alert">{message}</p>}
              <button className="btn btn-primary full" type="submit" disabled={busy}>{busy ? 'Memeriksa...' : 'Masuk ke Dashboard'}</button>
              <button className="admin-secondary" type="button" onClick={() => { setForgotPassword(true); setMessage('') }}>Lupa password?</button>
            </form>
          )}
          <small className="admin-auth-footnote">Akses dibatasi berdasarkan daftar admin aktif di database. Pendaftaran publik tidak memberikan hak admin.</small>
        </section>
      </main>
    )
  }

  if (access === 'denied') {
    return (
      <main className="admin-auth-page">
        <section className="admin-auth-card">
          <LockKeyhole size={30} />
          <span className="eyebrow">AKSES DIBATASI</span>
          <h1>Akun bukan admin</h1>
          <p>Akun ini tidak memiliki hak akses admin atau status admin sedang tidak aktif.</p>
          <button className="btn btn-primary full" onClick={handleSignOut} disabled={busy}>Keluar dari akun</button>
        </section>
      </main>
    )
  }

  const maxStatusCount = Math.max(1, metrics.pendingPayments, metrics.inProduction, metrics.completedOrders)

  return (
    <div className="admin-gate">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <img src="/assets/brand/logo-bulat.webp" alt="Logo SDESAIN" width="36" height="36" style={{ borderRadius: '50%' }} />
          <b>SDESAIN<small>ADMIN PANEL</small></b>
        </div>
        {navItems.map(({ key, icon: Icon, label }) => (
          <button
            key={key}
            type="button"
            className={section === key ? 'active' : ''}
            onClick={() => setSection(key)}
          >
            <Icon size={17} /> {label}
          </button>
        ))}
        <Link to="/" className="admin-back">← Kembali ke Website</Link>
      </aside>
      <section className="admin-content">
        <div className="admin-top">
          <span>Dashboard Admin · {role.toUpperCase()}</span>
          <button className="admin-signout" onClick={handleSignOut} disabled={busy}><LogOut size={15} /> Keluar</button>
        </div>

        {section === 'catalog' ? <AdminCatalog /> :
         section === 'pricing' ? <AdminPricing /> :
         section === 'orders' ? <AdminOrders /> :
         section === 'customers' ? <AdminCustomers /> :
         section === 'operations' ? <AdminOperations /> :
         section === 'promotions' ? <AdminPromotions /> :
         section === 'cms' ? <AdminCms /> :
         section === 'security' ? <AdminSecurity /> : (
          <>
            <div className="admin-welcome">
              <span className="eyebrow">CONTROL CENTER</span>
              <h1>Dashboard Admin</h1>
              <p>Ringkasan performa bisnis real-time dari database Supabase SDESAIN.</p>
            </div>
            {metricsError && <p className="admin-error" role="alert">{metricsError}</p>}

            <div className="admin-kpi-grid">
              <div className="kpi-card">
                <TrendingUp size={20} />
                <small>Pendapatan Terverifikasi</small>
                <b>{formatRupiah(metrics.revenueVerified)}</b>
              </div>
              <div className="kpi-card">
                <ShoppingCart size={20} />
                <small>Total Pesanan</small>
                <b>{metrics.totalOrders}</b>
              </div>
              <div className="kpi-card">
                <Clock size={20} />
                <small>Menunggu Pembayaran</small>
                <b>{metrics.pendingPayments}</b>
              </div>
              <div className="kpi-card">
                <Package size={20} />
                <small>Dalam Produksi</small>
                <b>{metrics.inProduction}</b>
              </div>
              <div className="kpi-card">
                <CheckCircle2 size={20} />
                <small>Selesai</small>
                <b>{metrics.completedOrders}</b>
              </div>
            </div>

            <div className="admin-editor">
              <h3>Grafik Status Pesanan</h3>
              <div className="mini-bar-chart">
                <div className="bar-row"><span>Menunggu Bayar</span><div><i style={{ width: `${(metrics.pendingPayments / maxStatusCount) * 100}%` }} /></div><b>{metrics.pendingPayments}</b></div>
                <div className="bar-row"><span>Dalam Produksi</span><div><i style={{ width: `${(metrics.inProduction / maxStatusCount) * 100}%`, background: '#1e2a78' }} /></div><b>{metrics.inProduction}</b></div>
                <div className="bar-row"><span>Selesai</span><div><i style={{ width: `${(metrics.completedOrders / maxStatusCount) * 100}%`, background: '#2de2e6' }} /></div><b>{metrics.completedOrders}</b></div>
              </div>
            </div>

            <div className="admin-notice">
              <ShieldCheck />
              <div>
                <b>Akses {role || 'admin'} terverifikasi</b>
                <p>{user.email || 'Akun admin'} memiliki akses aktif. Total produk terdaftar di database: <b>{metrics.productsCount}</b>.</p>
              </div>
            </div>

            <div className="admin-module-grid">
              <button type="button" onClick={() => setSection('catalog')}><Package /><b>Produk &amp; Media</b><span>Atur katalog, bahan, foto, galeri, dan video produk.</span></button>
              <button type="button" onClick={() => setSection('pricing')}><Calculator /><b>Harga &amp; Kalkulator</b><span>Kelola harga stiker dan large format dari satu halaman.</span></button>
              <button type="button" onClick={() => setSection('orders')}><ShoppingCart /><b>Pesanan</b><span>Verifikasi pembayaran, status produksi, resi &amp; CSV.</span></button>
              <button type="button" onClick={() => setSection('promotions')}><Tag /><b>Promo &amp; Kupon</b><span>Buat promo persentase/nominal &amp; kode kupon.</span></button>
              <button type="button" onClick={() => setSection('cms')}><FileText /><b>CMS &amp; Konten</b><span>Homepage, carousel, blog, portfolio, FAQ, kontak &amp; SEO.</span></button>
              <button type="button" onClick={() => setSection('operations')}><CreditCard /><b>Pembayaran &amp; Ongkir</b><span>Rekening bank, gateway readiness &amp; ekspedisi.</span></button>
            </div>

            {metrics.recentOrders.length > 0 && (
              <div className="admin-data-table">
                <h3>Transaksi Terbaru</h3>
                <div className="admin-table-scroll">
                  <table>
                    <thead><tr><th>Nomor</th><th>Pelanggan</th><th>Status</th><th>Pembayaran</th><th>Total</th></tr></thead>
                    <tbody>
                      {metrics.recentOrders.map(o => (
                        <tr key={o.id}>
                          <td><b>{o.order_number}</b></td>
                          <td>{o.customer_name}</td>
                          <td>{o.status}</td>
                          <td>{o.payment_status}</td>
                          <td>{Number(o.total) > 0 ? formatRupiah(Number(o.total)) : 'Konfirmasi'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  )
}
