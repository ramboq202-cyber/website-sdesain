import { useCallback, useEffect, useState } from 'react'
import { Plus, RefreshCw, Save, Trash2 } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import {
  defaultSiteSettings, invalidateSettingsCache,
  type BankAccount, type ContactConfig, type PaymentInstructionsConfig, type ShippingConfig,
} from '../../lib/settings'

export function AdminOperations() {
  const [tab, setTab] = useState<'payments' | 'shipping' | 'contact'>('payments')
  const [payCfg, setPayCfg] = useState<PaymentInstructionsConfig>(defaultSiteSettings.payment_instructions_public)
  const [contactCfg, setContactCfg] = useState<ContactConfig>(defaultSiteSettings.contact_public)
  const [shipCfg, setShipCfg] = useState<ShippingConfig>(defaultSiteSettings.shipping_config)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!supabase) return
    setLoading(true); setError('')
    const { data, error: err } = await supabase
      .from('system_settings')
      .select('key,value')
      .in('key', ['payment_instructions_public', 'shipping_config', 'contact_public'])
    if (err) setError('Gagal memuat konfigurasi pembayaran & pengiriman.')
    else {
      for (const row of data || []) {
        if (row.key === 'payment_instructions_public' && row.value) {
          setPayCfg({ ...defaultSiteSettings.payment_instructions_public, ...(row.value as Partial<PaymentInstructionsConfig>) })
        }
        if (row.key === 'shipping_config' && row.value) {
          setShipCfg({ ...defaultSiteSettings.shipping_config, ...(row.value as Partial<ShippingConfig>) })
        }
        if (row.key === 'contact_public' && row.value) {
          setContactCfg({ ...defaultSiteSettings.contact_public, ...(row.value as Partial<ContactConfig>) })
        }
      }
    }
    setLoading(false)
  }, [])

  useEffect(() => { void load() }, [load])

  async function saveSetting(key: string, value: unknown) {
    if (!supabase || saving) return
    setSaving(true); setError(''); setNotice('')
    const { error: err } = await supabase
      .from('system_settings')
      .upsert({ key, value, updated_at: new Date().toISOString() })
    setSaving(false)
    if (err) setError('Gagal menyimpan perubahan.')
    else {
      invalidateSettingsCache()
      setNotice('Pengaturan berhasil disimpan.')
    }
  }

  function updateBank(idx: number, patch: Partial<BankAccount>) {
    const next = [...payCfg.banks]
    next[idx] = { ...next[idx], ...patch }
    setPayCfg({ ...payCfg, banks: next })
  }

  if (loading) return <p>Memuat pengaturan operasional...</p>

  return (
    <section className="admin-catalog">
      <div className="admin-catalog-head">
        <div>
          <span className="eyebrow">OPERASIONAL</span>
          <h2>Pembayaran &amp; Pengiriman</h2>
          <p>Kelola rekening transfer manual, kesiapan payment gateway (Midtrans / Xendit), dan metode pengiriman.</p>
        </div>
        <button type="button" className="admin-secondary" onClick={() => void load()}><RefreshCw size={14} /> Muat ulang</button>
      </div>
      <div className="admin-catalog-tabs">
        <button className={tab === 'payments' ? 'active' : ''} onClick={() => setTab('payments')}>Pembayaran</button>
        <button className={tab === 'shipping' ? 'active' : ''} onClick={() => setTab('shipping')}>Pengiriman</button>
        <button className={tab === 'contact' ? 'active' : ''} onClick={() => setTab('contact')}>WhatsApp &amp; Kontak</button>
      </div>
      {notice && <p className="admin-success" role="status">{notice}</p>}
      {error && <p className="admin-error" role="alert">{error}</p>}

      {tab === 'payments' ? (
        <div className="admin-editor">
          <div className="admin-editor-title">
            <h3>Rekening Bank Manual</h3>
            <button type="button" className="admin-secondary" onClick={() => setPayCfg({ ...payCfg, banks: [...payCfg.banks, { bank_name: '', account_number: '', account_holder: '' }] })}>
              <Plus size={14} /> Tambah Rekening
            </button>
          </div>
          {payCfg.banks.map((b, i) => (
            <div className="admin-form-grid" key={i} style={{ marginBottom: 12 }}>
              <label>Nama Bank<input value={b.bank_name} onChange={e => updateBank(i, { bank_name: e.target.value })} placeholder="BCA / Mandiri / BRI" /></label>
              <label>Nomor Rekening<input value={b.account_number} onChange={e => updateBank(i, { account_number: e.target.value })} /></label>
              <label>Atas Nama<input value={b.account_holder} onChange={e => updateBank(i, { account_holder: e.target.value })} /></label>
              <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                <button type="button" className="admin-icon-button danger" onClick={() => setPayCfg({ ...payCfg, banks: payCfg.banks.filter((_, idx) => idx !== i) })}><Trash2 size={14} /> Hapus</button>
              </div>
            </div>
          ))}
          <div className="admin-form-grid">
            <label className="admin-span-2">Catatan instruksi pembayaran publik<textarea rows={2} value={payCfg.note} onChange={e => setPayCfg({ ...payCfg, note: e.target.value })} /></label>
            <label>Provider payment gateway (arsitektur)<select value={payCfg.gateway_provider} onChange={e => setPayCfg({ ...payCfg, gateway_provider: e.target.value })}><option value="midtrans_or_xendit">Siap integrasi Midtrans / Xendit</option><option value="midtrans">Midtrans</option><option value="xendit">Xendit</option></select></label>
            <label className="admin-check"><input type="checkbox" checked={payCfg.manual_transfer_enabled} onChange={e => setPayCfg({ ...payCfg, manual_transfer_enabled: e.target.checked })} /> Aktifkan Transfer Manual</label>
          </div>
          <p className="demo-disclaimer">Kunci rahasia payment gateway (Server Key / Secret Key) tidak pernah disimpan di frontend atau tabel publik; konfigurasikan hanya sebagai Secret Edge Function di Supabase.</p>
          <div className="admin-editor-actions">
            <button type="button" className="btn btn-primary" disabled={saving} onClick={() => void saveSetting('payment_instructions_public', payCfg)}>
              <Save size={15} /> Simpan Pembayaran
            </button>
          </div>
        </div>
      ) : tab === 'shipping' ? (
        <div className="admin-editor">
          <div className="admin-editor-title">
            <h3>Metode Pengiriman</h3>
            <button type="button" className="admin-secondary" onClick={() => setShipCfg({ methods: [...shipCfg.methods, { id: `ship-${Date.now()}`, label: 'Kurir Baru', description: '', base_cost: 0, is_active: true }] })}>
              <Plus size={14} /> Tambah Metode
            </button>
          </div>
          {shipCfg.methods.map((m, idx) => (
            <div className="admin-form-grid" key={m.id} style={{ marginBottom: 14, paddingBottom: 14, borderBottom: '1px solid #edf2f6' }}>
              <label>Nama Metode<input value={m.label} onChange={e => { const next = [...shipCfg.methods]; next[idx] = { ...m, label: e.target.value }; setShipCfg({ methods: next }) }} /></label>
              <label>Biaya Dasar (Rp, 0 = dikonfirmasi)<input type="number" min="0" value={m.base_cost} onChange={e => { const next = [...shipCfg.methods]; next[idx] = { ...m, base_cost: Number(e.target.value) }; setShipCfg({ methods: next }) }} /></label>
              <label className="admin-span-2">Deskripsi<input value={m.description} onChange={e => { const next = [...shipCfg.methods]; next[idx] = { ...m, description: e.target.value }; setShipCfg({ methods: next }) }} /></label>
              <label className="admin-check"><input type="checkbox" checked={m.is_active} onChange={e => { const next = [...shipCfg.methods]; next[idx] = { ...m, is_active: e.target.checked }; setShipCfg({ methods: next }) }} /> Aktif</label>
              <div><button type="button" className="admin-icon-button danger" onClick={() => setShipCfg({ methods: shipCfg.methods.filter((_, i) => i !== idx) })}><Trash2 size={14} /> Hapus</button></div>
            </div>
          ))}
          <div className="admin-editor-actions">
            <button type="button" className="btn btn-primary" disabled={saving} onClick={() => void saveSetting('shipping_config', shipCfg)}>
              <Save size={15} /> Simpan Pengiriman
            </button>
          </div>
        </div>
      ) : (
        <div className="admin-editor">
          <h3>Nomor WhatsApp &amp; Kontak Resmi</h3>
          <p>Pengaturan ini memakai sumber data <code>contact_public</code> yang sama dengan CMS, sehingga nomor WhatsApp di seluruh website tetap konsisten.</p>
          <div className="admin-form-grid">
            <label className="admin-span-2">Nomor WhatsApp resmi<input type="tel" value={contactCfg.whatsapp_number} onChange={e => setContactCfg({ ...contactCfg, whatsapp_number: e.target.value })} placeholder="Contoh: 62812xxxxxxxx" /></label>
            <label>Telepon<input value={contactCfg.phone} onChange={e => setContactCfg({ ...contactCfg, phone: e.target.value })} /></label>
            <label>Email resmi<input type="email" value={contactCfg.email} onChange={e => setContactCfg({ ...contactCfg, email: e.target.value })} /></label>
          </div>
          <p className="demo-disclaimer">Gunakan format kode negara, misalnya 62812xxxxxxxx. Perubahan nomor akan digunakan oleh tombol WhatsApp dan checkout setelah pengaturan dimuat ulang.</p>
          <div className="admin-editor-actions">
            <button type="button" className="btn btn-primary" disabled={saving} onClick={() => void saveSetting('contact_public', contactCfg)}> 
              <Save size={15} /> Simpan Kontak &amp; WhatsApp
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
