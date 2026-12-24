import { useCallback, useEffect, useState } from 'react'
import { RefreshCw, Search, Users } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { formatRupiah } from '../../data'

type CustomerSummary = {
  key: string; name: string; phone: string; email: string | null; ordersCount: number; totalSpent: number; lastOrder: string
}

export function AdminCustomers() {
  const [customers, setCustomers] = useState<CustomerSummary[]>([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!supabase) return
    setLoading(true); setError('')
    const { data, error: err } = await supabase
      .from('orders')
      .select('customer_name,customer_phone,customer_email,total,payment_status,created_at')
      .order('created_at', { ascending: false })
      .limit(500)
    if (err) { setError('Data pelanggan gagal dimuat.'); setLoading(false); return }
    const map = new Map<string, CustomerSummary>()
    for (const row of data || []) {
      const key = (row.customer_phone || row.customer_name).replace(/\D/g, '') || row.customer_name
      const prev = map.get(key)
      const spent = row.payment_status === 'paid' ? Number(row.total || 0) : 0
      if (!prev) {
        map.set(key, {
          key,
          name: row.customer_name,
          phone: row.customer_phone,
          email: row.customer_email,
          ordersCount: 1,
          totalSpent: spent,
          lastOrder: row.created_at,
        })
      } else {
        prev.ordersCount += 1
        prev.totalSpent += spent
      }
    }
    setCustomers(Array.from(map.values()))
    setLoading(false)
  }, [])

  useEffect(() => { void load() }, [load])

  const filtered = customers.filter(c => {
    const q = query.trim().toLowerCase()
    return !q || c.name.toLowerCase().includes(q) || c.phone.includes(q) || (c.email || '').toLowerCase().includes(q)
  })

  return (
    <section className="admin-catalog">
      <div className="admin-catalog-head">
        <div>
          <span className="eyebrow">CRM PELANGGAN</span>
          <h2>Pelanggan</h2>
          <p>Ringkasan pelanggan berdasarkan transaksi yang tercatat di database.</p>
        </div>
        <button type="button" className="admin-secondary" onClick={() => void load()}><RefreshCw size={14} /> Muat ulang</button>
      </div>
      {error && <p className="admin-error">{error}</p>}
      <div className="admin-editor">
        <div className="catalog-toolbar" style={{ marginBottom: 14 }}>
          <label><Search size={15} /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Cari nama, WhatsApp, atau email..." /></label>
        </div>
        {loading ? <p>Memuat pelanggan...</p> : !filtered.length ? (
          <div className="empty-state"><Users size={30} /><p>Belum ada data pelanggan tercatat.</p></div>
        ) : (
          <div className="admin-table-scroll">
            <table>
              <thead><tr><th>Nama</th><th>WhatsApp</th><th>Email</th><th>Jumlah Order</th><th>Total Terverifikasi</th><th>Terakhir</th></tr></thead>
              <tbody>
                {filtered.map(c => (
                  <tr key={c.key}>
                    <td><b>{c.name}</b></td>
                    <td>{c.phone}</td>
                    <td>{c.email || '-'}</td>
                    <td>{c.ordersCount}</td>
                    <td>{formatRupiah(c.totalSpent)}</td>
                    <td>{new Date(c.lastOrder).toLocaleDateString('id-ID')}</td>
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
