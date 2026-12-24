import { useCallback, useEffect, useState } from 'react'
import { RefreshCw, ShieldCheck } from 'lucide-react'
import { supabase } from '../../lib/supabase'

type AdminUserRow = { user_id: string; role: string; is_active: boolean; created_at: string }
type LogRow = { id: string; action: string; entity_type: string | null; details: Record<string, unknown>; created_at: string }

export function AdminSecurity() {
  const [admins, setAdmins] = useState<AdminUserRow[]>([])
  const [logs, setLogs] = useState<LogRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!supabase) return
    setLoading(true); setError('')
    const [aRes, lRes] = await Promise.all([
      supabase.from('admin_users').select('user_id,role,is_active,created_at').order('created_at', { ascending: false }),
      supabase.from('activity_logs').select('id,action,entity_type,details,created_at').order('created_at', { ascending: false }).limit(50),
    ])
    if (aRes.error && lRes.error) setError('Data keamanan gagal dimuat.')
    else {
      setAdmins((aRes.data || []) as AdminUserRow[])
      setLogs((lRes.data || []) as LogRow[])
    }
    setLoading(false)
  }, [])

  useEffect(() => { void load() }, [load])

  return (
    <section className="admin-catalog">
      <div className="admin-catalog-head">
        <div>
          <span className="eyebrow">KEAMANAN &amp; AUDIT</span>
          <h2>Manajemen User Admin &amp; Log Aktivitas</h2>
          <p>Hak akses dikontrol langsung oleh PostgreSQL RLS (`private.is_admin()` dan `private.is_owner()`).</p>
        </div>
        <button type="button" className="admin-secondary" onClick={() => void load()}><RefreshCw size={14} /> Muat ulang</button>
      </div>
      {error && <p className="admin-error">{error}</p>}
      <div className="admin-editor">
        <h3><ShieldCheck size={16} style={{ verticalAlign: 'middle' }} /> Daftar Admin Terdaftar</h3>
        {loading ? <p>Memuat...</p> : (
          <div className="admin-table-scroll">
            <table>
              <thead><tr><th>User ID</th><th>Peran</th><th>Status</th><th>Terdaftar</th></tr></thead>
              <tbody>
                {admins.map(a => (
                  <tr key={a.user_id}>
                    <td><code>{a.user_id.slice(0, 8)}...{a.user_id.slice(-4)}</code></td>
                    <td><b>{a.role.toUpperCase()}</b></td>
                    <td><span className={a.is_active ? 'admin-pill published' : 'admin-pill'}>{a.is_active ? 'Aktif' : 'Nonaktif'}</span></td>
                    <td>{new Date(a.created_at).toLocaleDateString('id-ID')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="demo-disclaimer">Untuk keamanan, penambahan akun owner/admin baru dilakukan secara eksplisit melalui Supabase Auth + tabel `admin_users` oleh pemilik proyek.</p>
      </div>

      <div className="admin-data-table">
        <h3>Log Aktivitas Admin (50 terbaru)</h3>
        {!logs.length ? <p>Belum ada catatan log aktivitas.</p> : (
          <div className="admin-table-scroll">
            <table>
              <thead><tr><th>Waktu</th><th>Aksi</th><th>Entitas</th></tr></thead>
              <tbody>
                {logs.map(l => (
                  <tr key={l.id}>
                    <td>{new Date(l.created_at).toLocaleString('id-ID')}</td>
                    <td><b>{l.action}</b></td>
                    <td>{l.entity_type || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  )
}
