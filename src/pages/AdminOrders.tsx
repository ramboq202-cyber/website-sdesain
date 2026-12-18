import { useCallback, useEffect, useState } from 'react'
import { RefreshCw, Save, ShoppingCart } from 'lucide-react'
import { formatRupiah } from '../data'
import { supabase } from '../lib/supabase'

type OrderStatus = 'submitted' | 'admin_review' | 'awaiting_payment' | 'payment_verified' | 'production_queue' | 'in_production' | 'production_completed' | 'shipped' | 'completed' | 'cancelled'
type OrderRow = {
  id: string
  order_number: string
  customer_name: string
  customer_email: string | null
  customer_phone: string
  status: OrderStatus
  payment_status: string
  subtotal: number
  shipping_cost: number
  total: number
  customer_notes: string | null
  admin_notes: string | null
  created_at: string
}
type ItemRow = { id: string; order_id: string; product_name_snapshot: string; variant_name_snapshot: string | null; specifications_snapshot: Record<string, unknown>; quantity: number; unit_price: number; line_total: number }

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
const statuses = Object.keys(statusLabels) as OrderStatus[]

export function AdminOrders() {
  const [orders, setOrders] = useState<OrderRow[]>([])
  const [items, setItems] = useState<ItemRow[]>([])
  const [drafts, setDrafts] = useState<Record<string, { status: OrderStatus; admin_notes: string }>>({})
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
      .order('created_at', { ascending: false }).limit(100)
    if (orderError) {
      setError('Daftar pesanan gagal dimuat. Pastikan akun admin memiliki izin akses.')
      setLoading(false)
      return
    }
    const rows = (data || []) as OrderRow[]
    setOrders(rows)
    setDrafts(Object.fromEntries(rows.map(order => [order.id, { status: order.status, admin_notes: order.admin_notes || '' }])))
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
      .update({ status: draft.status, admin_notes: draft.admin_notes.trim() || null, updated_at: new Date().toISOString() })
      .eq('id', order.id)
    setSaving(null)
    if (updateError) setError('Perubahan pesanan gagal disimpan.')
    else {
      setNotice('Pesanan ' + order.order_number + ' berhasil diperbarui.')
      await load()
    }
  }

  return <section className="admin-orders">
    <div className="admin-catalog-head">
      <div><span className="eyebrow">OPERASIONAL TOKO</span><h2>Pesanan</h2><p>Menampilkan maksimal 100 pesanan terbaru. Perubahan status tercatat pada database.</p></div>
      <button className="admin-secondary" type="button" onClick={() => void load()}><RefreshCw size={15}/> Muat ulang</button>
    </div>
    {notice && <p className="admin-success" role="status">{notice}</p>}
    {error && <p className="admin-error" role="alert">{error}</p>}
    {loading ? <p>Memuat pesanan...</p> : !orders.length ? <div className="empty-state"><ShoppingCart size={32}/><h3>Belum ada pesanan tersimpan</h3><p>Pesanan akan muncul di sini setelah checkout terhubung ke backend penyimpanan pesanan.</p></div> :
      <div className="admin-order-list">{orders.map(order => {
        const orderItems = items.filter(item => item.order_id === order.id)
        const draft = drafts[order.id] || { status: order.status, admin_notes: order.admin_notes || '' }
        return <article className="admin-editor admin-order-card" key={order.id}>
          <div className="admin-order-heading">
            <div><b>{order.order_number}</b><small>{new Date(order.created_at).toLocaleString('id-ID')}</small></div>
            <span className="admin-order-status">{statusLabels[order.status] || order.status}</span>
          </div>
          <div className="admin-order-customer"><b>{order.customer_name}</b><span>{order.customer_phone}</span>{order.customer_email && <span>{order.customer_email}</span>}</div>
          <div className="admin-order-items">{orderItems.map(item => <div key={item.id}><span>{item.product_name_snapshot} × {item.quantity}{item.variant_name_snapshot ? ' · ' + item.variant_name_snapshot : ''}</span><b>{Number(item.line_total) > 0 ? formatRupiah(Number(item.line_total)) : 'Harga dikonfirmasi admin'}</b></div>)}</div>
          {order.customer_notes && <p><b>Catatan pelanggan:</b> {order.customer_notes}</p>}
          <div className="admin-order-total"><span>Status pembayaran: {order.payment_status}</span><b>{Number(order.total) > 0 ? 'Total: ' + formatRupiah(Number(order.total)) : 'Menunggu konfirmasi harga'}</b></div>
          <div className="admin-form-grid">
            <label>Status pesanan<select value={draft.status} onChange={event => setDrafts(current => ({ ...current, [order.id]: { ...draft, status: event.target.value as OrderStatus } }))}>{statuses.map(status => <option key={status} value={status}>{statusLabels[status]}</option>)}</select></label>
            <label>Catatan internal admin<textarea rows={2} maxLength={2000} value={draft.admin_notes} onChange={event => setDrafts(current => ({ ...current, [order.id]: { ...draft, admin_notes: event.target.value } }))} placeholder="Catatan untuk tim SDESAIN (tidak ditampilkan ke pelanggan)"/></label>
          </div>
          <button className="admin-primary" type="button" disabled={saving === order.id} onClick={() => void save(order)}><Save size={15}/>{saving === order.id ? 'Menyimpan...' : 'Simpan perubahan'}</button>
        </article>
      })}</div>}
  </section>
}
