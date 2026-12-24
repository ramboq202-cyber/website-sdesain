import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Plus, RefreshCw, Trash2 } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { formatRupiah } from '../../data'

type PromoRow = {
  id: string; name: string; description: string | null; discount_type: 'percentage' | 'fixed'
  discount_value: number; minimum_purchase: number; is_active: boolean
}
type CouponRow = {
  id: string; code: string; promotion_id: string; usage_limit: number | null; usage_count: number; is_active: boolean
}

export function AdminPromotions() {
  const [promos, setPromos] = useState<PromoRow[]>([])
  const [coupons, setCoupons] = useState<CouponRow[]>([])
  const [name, setName] = useState('')
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage')
  const [discountValue, setDiscountValue] = useState(10)
  const [minPurchase, setMinPurchase] = useState(0)
  const [code, setCode] = useState('')
  const [selectedPromo, setSelectedPromo] = useState('')
  const [usageLimit, setUsageLimit] = useState('')
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!supabase) return
    setLoading(true); setError('')
    const [pRes, cRes] = await Promise.all([
      supabase.from('promotions').select('id,name,description,discount_type,discount_value,minimum_purchase,is_active').order('created_at', { ascending: false }),
      supabase.from('coupons').select('id,code,promotion_id,usage_limit,usage_count,is_active').order('created_at', { ascending: false }),
    ])
    if (pRes.error || cRes.error) setError('Gagal memuat promo & kupon.')
    else {
      setPromos((pRes.data || []) as PromoRow[])
      setCoupons((cRes.data || []) as CouponRow[])
      if (!selectedPromo && pRes.data?.[0]) setSelectedPromo(pRes.data[0].id)
    }
    setLoading(false)
  }, [selectedPromo])

  useEffect(() => { void load() }, [load])

  async function createPromo(e: FormEvent) {
    e.preventDefault()
    if (!supabase || !name.trim()) return
    setError(''); setNotice('')
    const { error: err } = await supabase.from('promotions').insert({
      name: name.trim(),
      discount_type: discountType,
      discount_value: Math.max(1, Number(discountValue)),
      minimum_purchase: Math.max(0, Number(minPurchase)),
      is_active: true,
    })
    if (err) setError('Promo gagal dibuat.')
    else { setName(''); setNotice('Promo berhasil ditambahkan.'); await load() }
  }

  async function createCoupon(e: FormEvent) {
    e.preventDefault()
    if (!supabase || !code.trim() || !selectedPromo) return
    setError(''); setNotice('')
    const { error: err } = await supabase.from('coupons').insert({
      code: code.trim().toUpperCase(),
      promotion_id: selectedPromo,
      usage_limit: usageLimit ? Number(usageLimit) : null,
      is_active: true,
    })
    if (err) setError('Kupon gagal dibuat (pastikan kode unik).')
    else { setCode(''); setUsageLimit(''); setNotice('Kupon berhasil dibuat.'); await load() }
  }

  return (
    <section className="admin-catalog">
      <div className="admin-catalog-head">
        <div>
          <span className="eyebrow">PROMOSI</span>
          <h2>Promo &amp; Kupon Diskon</h2>
          <p>Kelola aturan diskon dan kode kupon yang divalidasi langsung saat checkout.</p>
        </div>
        <button type="button" className="admin-secondary" onClick={() => void load()}><RefreshCw size={14} /> Muat ulang</button>
      </div>
      {notice && <p className="admin-success">{notice}</p>}
      {error && <p className="admin-error">{error}</p>}

      <form className="admin-editor" onSubmit={createPromo}>
        <h3>Buat Promo Baru</h3>
        <div className="admin-form-grid">
          <label>Nama promo<input required value={name} onChange={e => setName(e.target.value)} placeholder="Diskon Peluncuran" /></label>
          <label>Jenis diskon<select value={discountType} onChange={e => setDiscountType(e.target.value as 'percentage' | 'fixed')}><option value="percentage">Persentase (%)</option><option value="fixed">Nominal Tetap (Rp)</option></select></label>
          <label>Nilai diskon<input type="number" min="1" value={discountValue} onChange={e => setDiscountValue(Number(e.target.value))} /></label>
          <label>Minimal belanja (Rp)<input type="number" min="0" value={minPurchase} onChange={e => setMinPurchase(Number(e.target.value))} /></label>
        </div>
        <div className="admin-editor-actions"><button type="submit" className="btn btn-primary"><Plus size={14} /> Simpan Promo</button></div>
      </form>

      <form className="admin-editor" onSubmit={createCoupon}>
        <h3>Buat Kode Kupon</h3>
        <div className="admin-form-grid">
          <label>Kode kupon<input required value={code} onChange={e => setCode(e.target.value.toUpperCase())} placeholder="SDESAIN10" /></label>
          <label>Terhubung ke promo<select required value={selectedPromo} onChange={e => setSelectedPromo(e.target.value)}><option value="">Pilih promo</option>{promos.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
          <label>Batas pemakaian (opsional)<input type="number" min="1" value={usageLimit} onChange={e => setUsageLimit(e.target.value)} placeholder="Kosongkan = tanpa batas" /></label>
        </div>
        <div className="admin-editor-actions"><button type="submit" className="btn btn-primary"><Plus size={14} /> Tambah Kupon</button></div>
      </form>

      <div className="admin-data-table">
        <h3>Daftar Kupon Aktif</h3>
        {loading ? <p>Memuat...</p> : !coupons.length ? <p>Belum ada kupon.</p> : (
          <div className="admin-table-scroll">
            <table>
              <thead><tr><th>Kode</th><th>Promo</th><th>Pemakaian</th><th>Status</th><th>Aksi</th></tr></thead>
              <tbody>
                {coupons.map(c => {
                  const promo = promos.find(p => p.id === c.promotion_id)
                  return (
                    <tr key={c.id}>
                      <td><b>{c.code}</b></td>
                      <td>{promo ? `${promo.name} (${promo.discount_type === 'percentage' ? promo.discount_value + '%' : formatRupiah(promo.discount_value)})` : '-'}</td>
                      <td>{c.usage_count}{c.usage_limit ? ` / ${c.usage_limit}` : ''}</td>
                      <td><span className={c.is_active ? 'admin-pill published' : 'admin-pill'}>{c.is_active ? 'Aktif' : 'Nonaktif'}</span></td>
                      <td>
                        <button type="button" className="admin-icon-button danger" onClick={async () => { if (!supabase) return; await supabase.from('coupons').delete().eq('id', c.id); await load() }}><Trash2 size={14} /></button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  )
}
