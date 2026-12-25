import { useCallback, useEffect, useState } from 'react'
import { Save, RefreshCw, Plus, Trash2 } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { defaultSiteSettings, invalidateSettingsCache, type CalculatorConfig } from '../../lib/settings'

export function AdminPricing() {
  const [config, setConfig] = useState<CalculatorConfig>(defaultSiteSettings.calculator_config)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!supabase) return
    setLoading(true); setError('')
    const { data, error: err } = await supabase
      .from('system_settings')
      .select('value')
      .eq('key', 'calculator_config')
      .maybeSingle()
    if (err) setError('Konfigurasi kalkulator gagal dimuat.')
    else if (data?.value) {
      const saved = data.value as Partial<CalculatorConfig>
      setConfig({
        ...defaultSiteSettings.calculator_config,
        ...saved,
        sticker: {
          ...defaultSiteSettings.calculator_config.sticker,
          ...(saved.sticker || {}),
          price_rules: saved.sticker?.price_rules ?? defaultSiteSettings.calculator_config.sticker.price_rules ?? [],
        },
        large_format: { ...defaultSiteSettings.calculator_config.large_format, ...(saved.large_format || {}) },
      })
    }
    setLoading(false)
  }, [])

  useEffect(() => { void load() }, [load])

  async function save() {
    if (!supabase || saving) return
    setSaving(true); setError(''); setNotice('')
    const { error: err } = await supabase
      .from('system_settings')
      .upsert({ key: 'calculator_config', value: config, updated_at: new Date().toISOString() })
    setSaving(false)
    if (err) setError('Gagal menyimpan aturan kalkulator.')
    else {
      invalidateSettingsCache()
      setNotice('Pengaturan kalkulator harga berhasil disimpan dan langsung aktif di website.')
    }
  }

  if (loading) return <p>Memuat aturan kalkulator...</p>

  return (
    <section className="admin-catalog">
      <div className="admin-catalog-head">
        <div>
          <span className="eyebrow">SMART PRICING</span>
          <h2>Pengaturan Kalkulator &amp; Harga</h2>
          <p>Ubah tarif bahan, finishing, dimensi lembar, dan diskon volume tanpa mengubah kode sumber.</p>
        </div>
        <div className="admin-editor-actions" style={{ margin: 0 }}>
          <button type="button" className="admin-secondary" onClick={() => void load()}><RefreshCw size={14} /> Muat ulang</button>
          <button type="button" className="btn btn-primary" disabled={saving} onClick={() => void save()}>
            <Save size={15} /> {saving ? 'Menyimpan...' : 'Simpan Semua Tarif'}
          </button>
        </div>
      </div>

      {notice && <p className="admin-success" role="status">{notice}</p>}
      {error && <p className="admin-error" role="alert">{error}</p>}

      <div className="admin-editor">
        <h3>Status Publikasi Tarif</h3>
        <label className="admin-check" style={{ marginBottom: 10 }}>
          <input
            type="checkbox"
            checked={config.pricing_confirmed}
            onChange={e => setConfig({ ...config, pricing_confirmed: e.target.checked })}
          />
          <span>Tarif komersial sudah dikonfirmasi (sembunyikan label mode draft pada kalkulator publik)</span>
        </label>
        <div className="admin-form-grid">
          <label className="admin-span-2">
            Catatan publik kalkulator
            <input value={config.notice} onChange={e => setConfig({ ...config, notice: e.target.value })} />
          </label>
        </div>
      </div>

      <div className="admin-editor">
        <h3>Kalkulator Stiker — Ukuran Lembar &amp; MOQ</h3>
        <div className="admin-form-grid">
          <label>Lebar lembar (cm)<input type="number" min="10" value={config.sticker.sheet_width_cm} onChange={e => setConfig({ ...config, sticker: { ...config.sticker, sheet_width_cm: Number(e.target.value) } })} /></label>
          <label>Tinggi lembar (cm)<input type="number" min="10" value={config.sticker.sheet_height_cm} onChange={e => setConfig({ ...config, sticker: { ...config.sticker, sheet_height_cm: Number(e.target.value) } })} /></label>
          <label>Margin cetak (cm)<input type="number" min="0" step="0.1" value={config.sticker.margin_cm} onChange={e => setConfig({ ...config, sticker: { ...config.sticker, margin_cm: Number(e.target.value) } })} /></label>
          <label>Minimum order (pcs)<input type="number" min="1" value={config.sticker.min_order_qty} onChange={e => setConfig({ ...config, sticker: { ...config.sticker, min_order_qty: Number(e.target.value) } })} /></label>
        </div>
      </div>

      <div className="admin-editor">
        <div className="admin-editor-title">
          <h3>Bahan Stiker (Rp / lembar &amp; Rp / pcs)</h3>
          <button
            type="button"
            className="admin-secondary"
            onClick={() => setConfig({
              ...config,
              sticker: {
                ...config.sticker,
                materials: [...config.sticker.materials, { id: `bahan-${Date.now()}`, label: 'Bahan Baru', price_per_sheet: 0, price_per_piece: 0 }],
              },
            })}
          >
            <Plus size={14} /> Tambah Bahan
          </button>
        </div>
        <div className="admin-table-scroll">
          <table>
            <thead><tr><th>Nama Bahan</th><th>Rp / Lembar</th><th>Rp / Pcs</th><th>Aksi</th></tr></thead>
            <tbody>
              {config.sticker.materials.map((m, idx) => (
                <tr key={m.id}>
                  <td><input value={m.label} onChange={e => { const next = [...config.sticker.materials]; next[idx] = { ...m, label: e.target.value }; setConfig({ ...config, sticker: { ...config.sticker, materials: next } }) }} /></td>
                  <td><input type="number" min="0" value={m.price_per_sheet} onChange={e => { const next = [...config.sticker.materials]; next[idx] = { ...m, price_per_sheet: Number(e.target.value) }; setConfig({ ...config, sticker: { ...config.sticker, materials: next } }) }} /></td>
                  <td><input type="number" min="0" value={m.price_per_piece} onChange={e => { const next = [...config.sticker.materials]; next[idx] = { ...m, price_per_piece: Number(e.target.value) }; setConfig({ ...config, sticker: { ...config.sticker, materials: next } }) }} /></td>
                  <td><button type="button" className="admin-icon-button danger" onClick={() => setConfig({ ...config, sticker: { ...config.sticker, materials: config.sticker.materials.filter((_, i) => i !== idx) } })}><Trash2 size={14} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="admin-editor">
        <div className="admin-editor-title">
          <h3>Harga Stiker berdasarkan Bahan, Ukuran &amp; Lembar</h3>
          <button type="button" className="admin-secondary" onClick={() => setConfig({
            ...config,
            sticker: { ...config.sticker, price_rules: [...(config.sticker.price_rules || []), { material: 'Chromo', size: '3 × 3 cm', sheet: 'A4', price_per_sheet: null }] },
          })}><Plus size={14} /> Tambah Kombinasi Harga</button>
        </div>
        <p>Isi harga hanya untuk kombinasi yang sudah dipastikan. Harga kosong atau 0 akan ditampilkan sebagai “Konfirmasi Harga ke Admin”.</p>
        <div className="admin-table-scroll">
          <table>
            <thead><tr><th>Bahan</th><th>Ukuran</th><th>Lembar</th><th>Harga / lembar (Rp)</th><th>Aksi</th></tr></thead>
            <tbody>
              {(config.sticker.price_rules || []).map((rule, idx) => (
                <tr key={idx}>
                  <td><input value={rule.material} onChange={e => { const next = [...(config.sticker.price_rules || [])]; next[idx] = { ...rule, material: e.target.value }; setConfig({ ...config, sticker: { ...config.sticker, price_rules: next } }) }} /></td>
                  <td><input value={rule.size} onChange={e => { const next = [...(config.sticker.price_rules || [])]; next[idx] = { ...rule, size: e.target.value }; setConfig({ ...config, sticker: { ...config.sticker, price_rules: next } }) }} placeholder="mis. 3 × 3 cm" /></td>
                  <td><select value={rule.sheet} onChange={e => { const next = [...(config.sticker.price_rules || [])]; next[idx] = { ...rule, sheet: e.target.value as 'A4' | 'A3' }; setConfig({ ...config, sticker: { ...config.sticker, price_rules: next } }) }}><option value="A4">A4</option><option value="A3">A3</option></select></td>
                  <td><input type="number" min="0" value={rule.price_per_sheet ?? ''} placeholder="Kosong = konfirmasi admin" onChange={e => { const next = [...(config.sticker.price_rules || [])]; next[idx] = { ...rule, price_per_sheet: e.target.value === '' ? null : Number(e.target.value) }; setConfig({ ...config, sticker: { ...config.sticker, price_rules: next } }) }} /></td>
                  <td><button type="button" className="admin-icon-button danger" onClick={() => setConfig({ ...config, sticker: { ...config.sticker, price_rules: (config.sticker.price_rules || []).filter((_, i) => i !== idx) } })}><Trash2 size={14} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="admin-editor">
        <div className="admin-editor-title">
          <h3>Bahan Large Format (Rp / m²)</h3>
          <button
            type="button"
            className="admin-secondary"
            onClick={() => setConfig({
              ...config,
              large_format: {
                ...config.large_format,
                materials: [...config.large_format.materials, { id: `lf-${Date.now()}`, label: 'Bahan Large Format Baru', price_per_sqm: 0 }],
              },
            })}
          >
            <Plus size={14} /> Tambah Bahan
          </button>
        </div>
        <div className="admin-form-grid" style={{ marginBottom: 14 }}>
          <label>Minimum tagih luas per pcs (m²)<input type="number" min="0.1" step="0.1" value={config.large_format.min_area_sqm} onChange={e => setConfig({ ...config, large_format: { ...config.large_format, min_area_sqm: Number(e.target.value) } })} /></label>
        </div>
        <div className="admin-table-scroll">
          <table>
            <thead><tr><th>Nama Bahan</th><th>Harga / m² (Rp)</th><th>Aksi</th></tr></thead>
            <tbody>
              {config.large_format.materials.map((m, idx) => (
                <tr key={m.id}>
                  <td><input value={m.label} onChange={e => { const next = [...config.large_format.materials]; next[idx] = { ...m, label: e.target.value }; setConfig({ ...config, large_format: { ...config.large_format, materials: next } }) }} /></td>
                  <td><input type="number" min="0" value={m.price_per_sqm} onChange={e => { const next = [...config.large_format.materials]; next[idx] = { ...m, price_per_sqm: Number(e.target.value) }; setConfig({ ...config, large_format: { ...config.large_format, materials: next } }) }} /></td>
                  <td><button type="button" className="admin-icon-button danger" onClick={() => setConfig({ ...config, large_format: { ...config.large_format, materials: config.large_format.materials.filter((_, i) => i !== idx) } })}><Trash2 size={14} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="admin-editor">
        <h3>Finishing Large Format</h3>
        <div className="admin-table-scroll">
          <table>
            <thead><tr><th>Finishing</th><th>Biaya Flat / pcs (Rp)</th><th>Biaya Tambah / m² (Rp)</th></tr></thead>
            <tbody>
              {config.large_format.finishing.map((f, idx) => (
                <tr key={f.id}>
                  <td><input value={f.label} onChange={e => { const next = [...config.large_format.finishing]; next[idx] = { ...f, label: e.target.value }; setConfig({ ...config, large_format: { ...config.large_format, finishing: next } }) }} /></td>
                  <td><input type="number" min="0" value={f.extra_flat} onChange={e => { const next = [...config.large_format.finishing]; next[idx] = { ...f, extra_flat: Number(e.target.value) }; setConfig({ ...config, large_format: { ...config.large_format, finishing: next } }) }} /></td>
                  <td><input type="number" min="0" value={f.extra_per_sqm} onChange={e => { const next = [...config.large_format.finishing]; next[idx] = { ...f, extra_per_sqm: Number(e.target.value) }; setConfig({ ...config, large_format: { ...config.large_format, finishing: next } }) }} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
