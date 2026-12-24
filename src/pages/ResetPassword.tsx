import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { LockKeyhole, LoaderCircle } from 'lucide-react'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

export function ResetPassword() {
  const navigate = useNavigate()
  const [checking, setChecking] = useState(true)
  const [valid, setValid] = useState(false)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!supabase || !isSupabaseConfigured) {
      setError('Layanan autentikasi belum dikonfigurasi. Hubungi pengelola website.')
      setChecking(false)
      return
    }

    let active = true
    // Supabase JS memproses callback PKCE/hash dan menyimpan sesi pemulihan.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return
      if (event === 'PASSWORD_RECOVERY' && session) setValid(true)
      else if (session) setValid(true)
    })

    void supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return
      if (sessionError) setError('Tautan pemulihan tidak valid atau sudah kedaluwarsa. Minta email pemulihan baru.')
      setValid(Boolean(data.session))
      setChecking(false)
    }).catch(() => {
      if (active) {
        setError('Tautan pemulihan tidak dapat diverifikasi. Minta email pemulihan baru.')
        setChecking(false)
      }
    })

    return () => { active = false; subscription.unsubscribe() }
  }, [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase || busy) return
    setError('')
    setNotice('')
    if (password.length < 8) {
      setError('Password minimal 8 karakter.')
      return
    }
    if (password !== confirm) {
      setError('Konfirmasi password tidak sama.')
      return
    }

    setBusy(true)
    const { error: updateError } = await supabase.auth.updateUser({ password })
    setBusy(false)
    if (updateError) {
      setError(updateError.message.includes('Auth session') 
        ? 'Sesi pemulihan tidak ditemukan atau sudah kedaluwarsa. Minta email reset password baru.'
        : `Password gagal diperbarui: ${updateError.message}`)
      return
    }

    setPassword('')
    setConfirm('')
    setNotice('Password berhasil diperbarui. Silakan masuk melalui halaman admin.')
    await supabase.auth.signOut()
    window.setTimeout(() => navigate('/admin', { replace: true }), 1800)
  }

  return (
    <main className="admin-auth-page">
      <section className="admin-auth-card">
        <LockKeyhole size={30} />
        <span className="eyebrow">SDESAIN CONTROL CENTER</span>
        <h1>Buat Password Baru</h1>
        {checking ? (
          <div className="admin-auth-loading"><LoaderCircle className="spin" /> Memeriksa tautan pemulihan...</div>
        ) : !valid ? (
          <>
            <p>{error || 'Sesi pemulihan tidak ditemukan.'}</p>
            <p>Buka kembali email pemulihan terbaru dari Supabase. Pastikan tautan belum kedaluwarsa.</p>
            <Link to="/admin" className="btn btn-primary full">Kembali ke Login Admin</Link>
          </>
        ) : (
          <>
            <p>Masukkan password baru untuk akun SDESAIN kamu.</p>
            <form className="admin-login-form" onSubmit={handleSubmit}>
              <label htmlFor="new-password">Password baru</label>
              <input id="new-password" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={e => setPassword(e.target.value)} />
              <label htmlFor="confirm-password">Ulangi password baru</label>
              <input id="confirm-password" type="password" autoComplete="new-password" minLength={8} required value={confirm} onChange={e => setConfirm(e.target.value)} />
              {error && <p className="admin-login-error" role="alert">{error}</p>}
              {notice && <p className="admin-success" role="status">{notice}</p>}
              <button className="btn btn-primary full" type="submit" disabled={busy}>{busy ? 'Menyimpan...' : 'Simpan Password Baru'}</button>
            </form>
          </>
        )}
        <small className="admin-auth-footnote">Password baru tidak otomatis memberikan hak admin. Hak akses tetap diperiksa melalui daftar admin aktif di database.</small>
      </section>
    </main>
  )
}
