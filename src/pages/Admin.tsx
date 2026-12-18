import { useEffect, useState, type FormEvent } from 'react'
import {
  LayoutDashboard, Package, ShoppingCart, Users, Image, FileText,
  Settings, ShieldCheck, LockKeyhole, LogOut, LoaderCircle,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { AdminCatalog } from './AdminCatalog'
import { AdminOrders } from './AdminOrders'

type AdminAccess = 'checking' | 'allowed' | 'denied'
type AdminRecord = { role: string; is_active: boolean }

const items = [
  [LayoutDashboard, 'Dashboard'],
  [Package, 'Produk'],
  [ShoppingCart, 'Pesanan'],
  [Users, 'Pelanggan'],
  [Image, 'Media & Portfolio'],
  [FileText, 'Halaman & Blog'],
  [Settings, 'Pengaturan'],
  [ShieldCheck, 'Keamanan'],
] as const

export function Admin() {
  const [user, setUser] = useState<{ id: string; email?: string } | null>(null)
  const [authReady, setAuthReady] = useState(false)
  const [access, setAccess] = useState<AdminAccess>('checking')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [section, setSection] = useState<'dashboard' | 'catalog' | 'orders'>('dashboard')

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
      if (active) {
        setUser(null)
        setAuthReady(true)
      }
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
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
        setAccess(!error && record?.is_active === true && ['owner', 'admin'].includes(record.role) ? 'allowed' : 'denied')
      }, () => {
        if (active) setAccess('denied')
      })

    return () => { active = false }
  }, [authReady, user])

  async function handleSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase || busy) return
    setBusy(true)
    setMessage('')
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

  async function handleSignOut() {
    if (!supabase) return
    setBusy(true)
    await supabase.auth.signOut()
    setUser(null)
    setAccess('denied')
    setBusy(false)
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
          <div className="admin-auth-icon"><ShieldCheck size={27} /></div>
          <span className="eyebrow">SDESAIN CONTROL CENTER</span>
          <h1>Masuk Admin</h1>
          <p>Gunakan akun pemilik yang terdaftar pada Supabase untuk melanjutkan.</p>
          <form className="admin-login-form" onSubmit={handleSignIn}>
            <label htmlFor="admin-email">Email Admin</label>
            <input id="admin-email" type="email" autoComplete="username" required value={email} onChange={event => setEmail(event.target.value)} />
            <label htmlFor="admin-password">Kata sandi</label>
            <input id="admin-password" type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} />
            {message && <p className="admin-login-error" role="alert">{message}</p>}
            <button className="btn btn-primary full" type="submit" disabled={busy}>{busy ? 'Memeriksa...' : 'Masuk ke Dashboard'}</button>
          </form>
          <small className="admin-auth-footnote">Akses dibatasi berdasarkan daftar admin aktif di database. Pendaftaran publik tidak digunakan untuk memberikan hak admin.</small>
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

  return (
    <div className="admin-gate">
      <aside className="admin-sidebar">
        <div className="admin-brand"><b>SDESAIN<small>ADMIN PANEL</small></b></div>
        {items.map(([Icon, label], index) => (
          <button className={(index === 0 && section === 'dashboard') || (index === 1 && section === 'catalog') || (index === 2 && section === 'orders') ? 'active' : ''} key={label} type="button" disabled={index > 2} onClick={() => { if (index === 0) setSection('dashboard'); if (index === 1) setSection('catalog'); if (index === 2) setSection('orders') }}>
            <Icon size={17} />{label}
          </button>
        ))}
        <Link to="/" className="admin-back">← Kembali ke Website</Link>
      </aside>
      <section className="admin-content">
        <div className="admin-top">
          <span>Dashboard Admin</span>
          <button className="admin-signout" onClick={handleSignOut} disabled={busy}><LogOut size={15} /> Keluar</button>
        </div>
        {section === 'catalog' ? <AdminCatalog /> : section === 'orders' ? <AdminOrders /> : <>
          <div className="admin-welcome">
            <span className="eyebrow">CONTROL CENTER</span>
            <h1>Dashboard Admin</h1>
            <p>Selamat datang. Autentikasi dan status admin aktif telah diverifikasi.</p>
          </div>
          <div className="admin-notice">
            <ShieldCheck />
            <div><b>Akses admin terverifikasi</b><p>{user.email || 'Akun admin'} memiliki status admin aktif.</p><small>Kelola katalog melalui menu Produk.</small></div>
          </div>
          <div className="admin-module-grid">
            <button type="button" onClick={() => setSection('catalog')}><Package /><b>Produk & Kategori</b><span>Tambah, edit, publikasikan, dan kelola foto produk.</span></button>
            <button type="button" onClick={() => setSection('orders')}><ShoppingCart /><b>Pesanan</b><span>Lihat permintaan yang sudah masuk dan perbarui status penanganannya.</span></button>
            <div><FileText /><b>Konten Website</b><span>Halaman dan blog belum diaktifkan.</span></div>
          </div>
        </>}
      </section>
    </div>
  )
}
