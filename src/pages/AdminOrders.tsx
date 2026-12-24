import { useCallback, useEffect, useState } from 'react'
import { Download, RefreshCw, Save, Search, ShoppingCart } from 'lucide-react'
import { formatRupiah } from '../data'
import { supabase } from '../lib/supabase'

type OrderStatus = 'submitted' | 'admin_review' | 'awaiting_payment' | 'payment_verified' | 'production_queue' | 'in_production' | 'production_completed' | 'shipped' | 'completed' | 'cancelled'
type PaymentStatus = 'unpaid' | 'pending_verification' | 'paid' | 'failed' | 'refunded' | 'partially_refunded'

type OrderRow = {
  id: string
  order_number: string
  customer_name: string
  customer_email: string | null
  customer_phone: string
  status: OrderStatus
  payment_status: PaymentStatus
  subtotal: number
  shipping_cost: number
  total: number
  customer_notes: string | null
  admin_notes: string | null
  created_at: string
}
type ItemRow = {
  id: string; order_id: string; product_name_snapshot: string; variant_name_snapshot: string | null
  specifications_snapshot: Record<string, unknown>; quantity: number; unit_price: number; line_total: number
}
type DraftState = { status: OrderStatus; payment_status: PaymentStatus; admin_notes: string; tracking_number: string; courier: string }

const statusLabels: Record<OrderStatus, string> = {
  submitted: 'Pesanan masuk',
  admin_review: 'Ditinjau admin',
  awaiting_payment: 'Menunggu pembayaran',
  payment_verified: 'Pembayaran terverifikasi',
  production_queue: 'Antrean produksi',
  in_production: 'Sedang diproduksi',
  production_completed: 'Produksi selesai',
  shipped: 'Dikirim',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
}
const paymentLabels: Record<PaymentStatus, string> = {
  unpaid: 'Belum dibayar',
  pending_verification: 'Menunggu verifikasi',
  paid: 'Lunas (terverifikasi)',
  failed: 'Gagal',
  refunded: 'Refund',
  partially_refunded: 'Refund sebagian',
}

const statuses = Object.keys(statusLabels) as OrderStatus[]
const paymentStatuses = Object.keys(paymentLabels) as PaymentStatus[]

export function AdminOrders() {
  const [orders, setOrders] = useState<OrderRow[]>([])
  const [items, setItems] = useState<ItemRow[]>([])
  const [drafts, setDrafts] = useState<Record<string, DraftState>>({})
  const [query, setQuery] = useState('')
  const [filterStatus, setFilterStatus] = useState<string>('all')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    if (!supabase) return
    setLoading(true)
    setError('')
    const { data, error: orderError } = await supabase.from('orders')
      .select('id,order_number,customer_name,customer_email,customer_phone,status,payment_status,subtotal,shipping_cost,total,customer_notes,admin_notes,created_at')
      .order('created_at', { ascending: false }).limit(200)
    if (orderError) {
      setError('Daftar pesanan gagal dimuat. Pastikan akun admin memiliki izin akses.')
      setLoading(false)
      return
    }
    const rows = (data || []) as OrderRow[]
    setOrders(rows)
    setDrafts(Object.fromEntries(rows.map(order => [order.id, {
      status: order.status,
      payment_status: order.payment_status,
      admin_notes: order.admin_notes || '',
      tracking_number: '',
      courier: '',
    }])))
    if (rows.length) {
      const { data: itemData, error: itemError } = await supabase.from('order_items')
        .select('id,order_id,product_name_snapshot,variant_name_snapshot,specifications_snapshot,quantity,unit_price,line_total')
        .in('order_id', rows.map(order => order.id))
      if (itemError) setError('Pesanan termuat, tetapi rincian produk gagal dimuat.')
      setItems((itemData || []) as ItemRow[])
    } else setItems([])
    setLoading(false)
  }, [])

  useEffect(() => { void load() }, [load])

  async function save(order: OrderRow) {
    if (!supabase || saving) return
    const draft = drafts[order.id]
    if (!draft) return
    setSaving(order.id); setError(''); setNotice('')
    const { error: updateError } = await supabase.from('orders')
      .update({
        status: draft.status,
        payment_status: draft.payment_status,
        admin_notes: draft.admin_notes.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', order.id)
    if (updateError) {
      setSaving(null)
      setError('Perubahan pesanan gagal disimpan.')
      return
    }
    const warnings: string[] = []
    if (draft.status !== order.status) {
      const { error: histErr } = await supabase.from('order_status_history').insert({
        order_id: order.id,
        old_status: order.status,
        new_status: draft.status,
        note: draft.admin_notes.trim() || null,
      })
      if (histErr) warnings.push('riwayat status gagal dicatat')
    }
    if (draft.tracking_number.trim()) {
      const { error: shipErr } = await supabase.from('shipments').insert({
        order_id: order.id,
        courier: draft.courier.trim() || null,
        tracking_number: draft.tracking_number.trim(),
        shipping_status: draft.status === 'completed' ? 'delivered' : 'in_transit',
        shipped_at: new Date().toISOString(),
      })
      if (shipErr) warnings.push('data resi gagal disimpan')
    }
    await supabase.from('activity_logs').insert({
      action: 'update_order',
      entity_type: 'orders',
      entity_id: order.id,
      details: { order_number: order.order_number, status: draft.status, payment_status: draft.payment_status },
    })
    setSaving(null)
    if (warnings.length) {
      setError(`Pesanan ${order.order_number} tersimpan, namun: ${warnings.join(', ')}.`)
    } else {
      setNotice('Pesanan ' + order.order_number + ' berhasil diperbarui.')
    }
    await load()
  }

  function exportCsv() {
    const header = ['Nomor Order', 'Tanggal', 'Pelanggan', 'WhatsApp', 'Status', 'Pembayaran', 'Total']
    const rows = filtered.map(o => [
      o.order_number,
      new Date(o.created_at).toISOString(),
      `"${o.customer_name.replace(/"/g, '""')}"`,
      o.customer_phone,
      o.status,
      o.payment_status,
      String(o.total || 0),
    ])
    const csv = [header.join(','), ...rows.map(r => r.join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `sdesain-orders-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const filtered = orders.filter(order => {
    const q = query.trim().toLowerCase()
    const matchText = !q || order.order_number.toLowerCase().includes(q) || order.customer_name.toLowerCase().includes(q) || order.customer_phone.includes(q)
    const matchStatus = filterStatus === 'all' || order.status === filterStatus
    return matchText && matchStatus
  })

  return (
    <section className="admin-orders">
      <div className="admin-catalog-head">
        <div>
          <span className="eyebrow">OPERASIONAL TOKO</span>
          <h2>Pesanan ({filtered.length})</h2>
          <p>Kelola status produksi, verifikasi pembayaran manual, nomor resi pengiriman, dan ekspor laporan CSV.</p>
        </div>
        <div className="admin-editor-actions" style={{ margin: 0 }}>
          <button className="admin-secondary" type="button" onClick={exportCsv} disabled={!filtered.length}><Download size={14} /> Export CSV</button>
          <button className="admin-secondary" type="button" onClick={() => void load()}><RefreshCw size={15} /> Muat ulang</button>
        </div>
      </div>

      <div className="catalog-toolbar" style={{ marginBottom: 14 }}>
        <label><Search size={15} /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Cari nomor pesanan, nama, atau WhatsApp..." /></label>
        <div>
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
            <option value="all">Semua status</option>
            {statuses.map(s => <option key={s} value={s}>{statusLabels[s]}</option>)}
          </select>
        </div>
      </div>

      {notice && <p className="admin-success" role="status">{notice}</p>}
      {error && <p className="admin-error" role="alert">{error}</p>}
      {loading ? <p>Memuat pesanan...</p> : !filtered.length ? (
        <div className="empty-state"><ShoppingCart size={32} /><h3>Belum ada pesanan</h3><p>Pesanan akan muncul di sini setelah checkout menyimpan data ke database.</p></div>
      ) : (
        <div className="admin-order-list">
          {filtered.map(order => {
            const orderItems = items.filter(item => item.order_id === order.id)
            const draft = drafts[order.id] || { status: order.status, payment_status: order.payment_status, admin_notes: order.admin_notes || '', tracking_number: '', courier: '' }
            return (
              <article className="admin-editor admin-order-card" key={order.id}>
                <div className="admin-order-heading">
                  <div><b>{order.order_number}</b><small>{new Date(order.created_at).toLocaleString('id-ID')}</small></div>
                  <span className="admin-order-status">{statusLabels[order.status] || order.status}</span>
                </div>
                <div className="admin-order-customer"><b>{order.customer_name}</b><span>{order.customer_phone}</span>{order.customer_email && <span>{order.customer_email}</span>}</div>
                <div className="admin-order-items">{orderItems.map(item => <div key={item.id}><span>{item.product_name_snapshot} × {item.quantity}{item.variant_name_snapshot ? ' · ' + item.variant_name_snapshot : ''}</span><b>{Number(item.line_total) > 0 ? formatRupiah(Number(item.line_total)) : 'Harga dikonfirmasi admin'}</b></div>)}</div>
                {order.customer_notes && <p><b>Catatan pelanggan:</b> {order.customer_notes}</p>}
                <div className="admin-order-total"><span>Status pembayaran: <b>{paymentLabels[order.payment_status] || order.payment_status}</b></span><b>{Number(order.total) > 0 ? 'Total: ' + formatRupiah(Number(order.total)) : 'Menunggu konfirmasi harga'}</b></div>
                <div className="admin-form-grid">
                  <label>Status pesanan / produksi<select value={draft.status} onChange={e => setDrafts(c => ({ ...c, [order.id]: { ...draft, status: e.target.value as OrderStatus } }))}>{statuses.map(s => <option key={s} value={s}>{statusLabels[s]}</option>)}</select></label>
                  <label>Status pembayaran<select value={draft.payment_status} onChange={e => setDrafts(c => ({ ...c, [order.id]: { ...draft, payment_status: e.target.value as PaymentStatus } }))}>{paymentStatuses.map(s => <option key={s} value={s}>{paymentLabels[s]}</option>)}</select></label>
                  <label>Kurir (opsional)<input value={draft.courier} onChange={e => setDrafts(c => ({ ...c, [order.id]: { ...draft, courier: e.target.value } }))} placeholder="JNE / J&T / GoSend" /></label>
                  <label>Input nomor resi baru (opsional)<input value={draft.tracking_number} onChange={e => setDrafts(c => ({ ...c, [order.id]: { ...draft, tracking_number: e.target.value } }))} placeholder="Kosongkan jika belum dikirim" /></label>
                  <label className="admin-span-2">Catatan internal admin<textarea rows={2} maxLength={2000} value={draft.admin_notes} onChange={e => setDrafts(c => ({ ...c, [order.id]: { ...draft, admin_notes: e.target.value } }))} placeholder="Catatan internal tim SDESAIN" /></label>
                </div>
                <button className="btn btn-primary" type="button" disabled={saving === order.id} onClick={() => void save(order)}>
                  <Save size={15} /> {saving === order.id ? 'Menyimpan...' : 'Simpan perubahan'}
                </button>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
