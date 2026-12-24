import { useEffect, useState, type FormEvent } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { PackageSearch, CheckCircle2, Truck, CreditCard, Clock, AlertCircle } from 'lucide-react'
import { formatRupiah } from '../data'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { usePageSeo } from '../lib/seo'
import { useSiteSettings } from '../lib/settings'

type TrackedOrder = {
  found: boolean
  error?: string
  order_number?: string
  status?: string
  payment_status?: string
  fulfillment_type?: string
  shipping_method?: string | null
  shipping_cost?: number
  subtotal?: number
  discount_total?: number
  total?: number
  created_at?: string
  updated_at?: string
  items?: { name: string; variant: string | null; quantity: number; line_total: number }[]
  shipment?: {
    courier: string | null; service_name: string | null; tracking_number: string | null
    shipping_status: string; shipped_at: string | null; delivered_at: string | null
  } | null
  history?: { status: string; note: string | null; created_at: string }[]
}

const statusLabels: Record<string, string> = {
  submitted: 'Pesanan Masuk',
  admin_review: 'Ditinjau Admin',
  awaiting_payment: 'Menunggu Pembayaran',
  payment_verified: 'Pembayaran Terverifikasi',
  production_queue: 'Antrean Produksi',
  in_production: 'Sedang Diproduksi',
  production_completed: 'Produksi Selesai',
  shipped: 'Dikirim',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
}

const paymentLabels: Record<string, string> = {
  unpaid: 'Belum Dibayar',
  pending_verification: 'Menunggu Verifikasi',
  paid: 'Terverifikasi / Lunas',
  failed: 'Gagal',
  refunded: 'Dikembalikan',
  partially_refunded: 'Dikembalikan Sebagian',
}

const shippingLabels: Record<string, string> = {
  pending: 'Menunggu Pengiriman',
  ready_to_ship: 'Siap Dikirim',
  in_transit: 'Dalam Pengiriman',
  delivered: 'Diterima',
  failed: 'Gagal Kirim',
  returned: 'Retur',
  picked_up: 'Sudah Diambil',
}

const progressSteps = [
  { key: 'admin_review', label: 'Konfirmasi' },
  { key: 'payment_verified', label: 'Pembayaran' },
  { key: 'in_production', label: 'Produksi' },
  { key: 'shipped', label: 'Pengiriman' },
  { key: 'completed', label: 'Selesai' },
]

function stepIndex(status?: string): number {
  switch (status) {
    case 'submitted':
    case 'admin_review':
    case 'awaiting_payment': return 0
    case 'payment_verified':
    case 'production_queue': return 1
    case 'in_production':
    case 'production_completed': return 2
    case 'shipped': return 3
    case 'completed': return 4
    default: return -1
  }
}

export function OrderTracking() {
  const { settings } = useSiteSettings()
  const [searchParams] = useSearchParams()
  const [orderNumber, setOrderNumber] = useState(searchParams.get('nomor') || '')
  const [phoneLast4, setPhoneLast4] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<TrackedOrder | null>(null)
  const [error, setError] = useState('')

  usePageSeo({
    title: `Lacak Pesanan — ${settings.site_general.brand_name}`,
    description: 'Cek status pembayaran, antrean produksi, dan nomor resi pengiriman pesanan cetak Anda di SDESAIN Percetakan.',
    canonicalPath: '/lacak-pesanan',
    baseUrl: settings.seo_config.canonical_base_url,
  })

  useEffect(() => {
    const param = searchParams.get('nomor')
    if (param) setOrderNumber(param)
  }, [searchParams])

  async function handleTrack(event: FormEvent) {
    event.preventDefault()
    setError('')
    setResult(null)
    if (!supabase || !isSupabaseConfigured) {
      setError('Pelacakan membutuhkan koneksi Supabase aktif.')
      return
    }
    const cleanNumber = orderNumber.trim().toUpperCase()
    const cleanLast4 = phoneLast4.replace(/\D/g, '')
    if (cleanNumber.length < 5 || cleanLast4.length !== 4) {
      setError('Masukkan nomor pesanan lengkap dan 4 digit terakhir nomor WhatsApp pemesan.')
      return
    }
    setLoading(true)
    const { data, error: rpcError } = await supabase.rpc('track_order_public', {
      p_order_number: cleanNumber,
      p_phone_last4: cleanLast4,
    })
    setLoading(false)
    if (rpcError) {
      setError('Terjadi kendala saat memeriksa pesanan. Silakan coba beberapa saat lagi.')
      return
    }
    const payload = data as TrackedOrder
    if (!payload?.found) {
      setError(payload?.error || 'Pesanan tidak ditemukan atau data verifikasi tidak cocok.')
      return
    }
    setResult(payload)
  }

  const activeStep = stepIndex(result?.status)

  return (
    <div className="wrap page-wrap">
      <div className="page-banner compact">
        <span className="eyebrow"><PackageSearch size={14} /> ORDER TRACKING</span>
        <h1>Lacak Pesanan</h1>
        <p>Masukkan nomor pesanan dan 4 digit terakhir nomor WhatsApp untuk melihat status pembayaran, produksi, dan pengiriman.</p>
      </div>

      <form className="content-panel tracking-form" onSubmit={handleTrack}>
        <div className="admin-form-grid">
          <label>
            Nomor pesanan
            <input
              required
              value={orderNumber}
              onChange={e => setOrderNumber(e.target.value.toUpperCase())}
              placeholder="Contoh: SD-261223120000-ABC123"
            />
          </label>
          <label>
            4 digit terakhir WhatsApp pemesan
            <input
              required
              inputMode="numeric"
              maxLength={4}
              value={phoneLast4}
              onChange={e => setPhoneLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="Contoh: 4567"
            />
          </label>
        </div>
        <button className="btn btn-primary" type="submit" disabled={loading}>
          <PackageSearch size={16} /> {loading ? 'Mencari pesanan...' : 'Cek Status Pesanan'}
        </button>
        {error && <p className="admin-error" role="alert"><AlertCircle size={14} style={{ verticalAlign: 'middle' }} /> {error}</p>}
      </form>

      {result?.found && (
        <section className="content-panel tracking-result">
          <div className="tracking-header">
            <div>
              <span className="eyebrow">NOMOR PESANAN</span>
              <h2>{result.order_number}</h2>
              <small>Dibuat: {result.created_at ? new Date(result.created_at).toLocaleString('id-ID') : '-'}</small>
            </div>
            <span className="admin-order-status">{statusLabels[result.status || ''] || result.status}</span>
          </div>

          {result.status !== 'cancelled' && (
            <div className="tracking-stepper" aria-label="Progres pesanan">
              {progressSteps.map((step, i) => (
                <div key={step.key} className={i <= activeStep ? 'step done' : 'step'}>
                  <span className="step-dot">{i <= activeStep ? <CheckCircle2 size={16} /> : i + 1}</span>
                  <small>{step.label}</small>
                </div>
              ))}
            </div>
          )}

          <div className="tracking-summary-grid">
            <div className="tracking-info-box">
              <CreditCard size={18} />
              <div>
                <small>Status Pembayaran</small>
                <b>{paymentLabels[result.payment_status || ''] || result.payment_status}</b>
              </div>
            </div>
            <div className="tracking-info-box">
              <Clock size={18} />
              <div>
                <small>Status Produksi</small>
                <b>{statusLabels[result.status || ''] || result.status}</b>
              </div>
            </div>
            <div className="tracking-info-box">
              <Truck size={18} />
              <div>
                <small>Pengiriman</small>
                <b>
                  {result.shipment
                    ? `${shippingLabels[result.shipment.shipping_status] || result.shipment.shipping_status}`
                    : 'Belum dikirim'}
                </b>
                {result.shipment?.tracking_number && (
                  <small style={{ display: 'block' }}>
                    {result.shipment.courier || 'Kurir'} · Resi: {result.shipment.tracking_number}
                  </small>
                )}
              </div>
            </div>
          </div>

          <h3>Rincian Item</h3>
          <div className="admin-order-items">
            {(result.items || []).map((item, idx) => (
              <div key={idx}>
                <span>{item.name} × {item.quantity}{item.variant ? ` · ${item.variant}` : ''}</span>
                <b>{Number(item.line_total) > 0 ? formatRupiah(Number(item.line_total)) : 'Konfirmasi Admin'}</b>
              </div>
            ))}
          </div>

          <div className="admin-order-total" style={{ marginTop: 12 }}>
            <span>Total pesanan</span>
            <b>{Number(result.total) > 0 ? formatRupiah(Number(result.total)) : 'Menunggu konfirmasi harga'}</b>
          </div>

          {result.history && result.history.length > 0 && (
            <div className="tracking-history">
              <h3>Riwayat Status</h3>
              <ul>
                {result.history.map((h, i) => (
                  <li key={i}>
                    <b>{statusLabels[h.status] || h.status}</b>
                    <span>{new Date(h.created_at).toLocaleString('id-ID')}</span>
                    {h.note && <small>{h.note}</small>}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <p className="demo-disclaimer">
            Punya pertanyaan tentang pesanan ini? <Link to="/kontak" className="inline-link">Hubungi tim SDESAIN</Link>.
          </p>
        </section>
      )}
    </div>
  )
}
