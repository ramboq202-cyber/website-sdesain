import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Calculator, Layers, Sparkles, ShoppingCart, MessageCircle, Info } from 'lucide-react'
import { formatRupiah, type Product } from '../data'
import {
  calculateLargeFormatOrder,
  calculateStickerOrder,
  type StickerPricingMode,
} from '../lib/calculator'
import { buildWhatsAppUrl, resolveWhatsappNumber, useSiteSettings } from '../lib/settings'
import { useShop } from '../store'
import { usePageSeo } from '../lib/seo'

export function CustomCalculator() {
  const { settings } = useSiteSettings()
  const { addToCart } = useShop()
  const nav = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const initialTab = searchParams.get('tab') === 'large-format' ? 'large-format' : 'sticker'
  const [tab, setTab] = useState<'sticker' | 'large-format'>(initialTab)

  const cfg = settings.calculator_config
  const stickerCfg = cfg.sticker
  const lfCfg = cfg.large_format

  // Sticker state
  const [pricingMode, setPricingMode] = useState<StickerPricingMode>('per_sheet')
  const [stickerType, setStickerType] = useState(stickerCfg.types[0]?.id || 'die-cut')
  const [stickerMaterial, setStickerMaterial] = useState(stickerCfg.materials[0]?.id || 'chromo')
  const [stickerWidth, setStickerWidth] = useState(5)
  const [stickerHeight, setStickerHeight] = useState(5)
  const [stickerQty, setStickerQty] = useState(1)
  const [stickerSheet, setStickerSheet] = useState<'A4' | 'A3'>('A4')
  const [stickerOrderUnit, setStickerOrderUnit] = useState<'pcs' | 'lembar'>('lembar')
  const [stickerCustomSize, setStickerCustomSize] = useState(false)
  const [stickerPrintMode, setStickerPrintMode] = useState(stickerCfg.print_modes[0]?.id || 'full-color')
  const [stickerFinish, setStickerFinish] = useState(stickerCfg.finishing[0]?.id || 'none')
  const [stickerCut, setStickerCut] = useState(stickerCfg.cutting[0]?.id || 'kotak')
  const [designNote, setDesignNote] = useState('')

  // Large format state
  const [lfMaterial, setLfMaterial] = useState(lfCfg.materials[0]?.id || 'flexi-280')
  const [lfWidth, setLfWidth] = useState(200)
  const [lfHeight, setLfHeight] = useState(100)
  const [lfQty, setLfQty] = useState(1)
  const [lfFinish, setLfFinish] = useState(lfCfg.finishing[0]?.id || 'mata-ayam')
  const [lfNote, setLfNote] = useState('')

  usePageSeo({
    title: `Kalkulator Harga Cetak Custom — ${settings.site_general.brand_name}`,
    description: 'Hitung estimasi stiker custom (die cut, kiss cut, label roll) dan cetak large format (banner, flexi, vinyl, backlit) berdasarkan aturan harga admin.',
    canonicalPath: '/custom',
    baseUrl: settings.seo_config.canonical_base_url,
  })

  const stickerResult = useMemo(() => calculateStickerOrder(stickerCfg, {
    pricingMode,
    typeId: stickerType,
    materialId: stickerMaterial,
    widthCm: stickerWidth,
    heightCm: stickerHeight,
    quantity: stickerQty,
    printModeId: stickerPrintMode,
    finishingId: stickerFinish,
    cuttingId: stickerCut,
  }), [stickerCfg, pricingMode, stickerType, stickerMaterial, stickerWidth, stickerHeight, stickerQty, stickerPrintMode, stickerFinish, stickerCut])

  const lfResult = useMemo(() => calculateLargeFormatOrder(lfCfg, {
    materialId: lfMaterial,
    widthCm: lfWidth,
    heightCm: lfHeight,
    quantity: lfQty,
    finishingId: lfFinish,
  }), [lfCfg, lfMaterial, lfWidth, lfHeight, lfQty, lfFinish])

  const switchTab = (next: 'sticker' | 'large-format') => {
    setTab(next)
    setSearchParams({ tab: next }, { replace: true })
  }

  const waNumber = resolveWhatsappNumber(settings.contact_public)

  function buildStickerSummary() {
    const typeLabel = stickerCfg.types.find(x => x.id === stickerType)?.label || stickerType
    const matLabel = stickerCfg.materials.find(x => x.id === stickerMaterial)?.label || stickerMaterial
    const finLabel = stickerCfg.finishing.find(x => x.id === stickerFinish)?.label || stickerFinish
    const cutLabel = stickerCfg.cutting.find(x => x.id === stickerCut)?.label || stickerCut
    const printLabel = stickerCfg.print_modes.find(x => x.id === stickerPrintMode)?.label || stickerPrintMode
    return {
      variant: {
        Tipe: typeLabel,
        Bahan: matLabel,
        Ukuran: `${stickerWidth} × ${stickerHeight} cm`,
        Mode: pricingMode === 'per_sheet' ? 'Per Lembar' : 'Per Pcs',
        Cetak: printLabel,
        Finishing: finLabel,
        Cutting: cutLabel,
      },
      summaryText: [
        'Permintaan Kalkulator Stiker Custom:',
        `- Tipe: ${typeLabel}`,
        `- Bahan: ${matLabel}`,
        `- Ukuran: ${stickerWidth} x ${stickerHeight} cm`,
        `- Ukuran kertas: ${stickerSheet}`,
      `- Jumlah: ${stickerQty} ${stickerOrderUnit}`,
      '- Kapasitas per lembar dan harga: konfirmasi admin',
        `- Cetak: ${printLabel} | Finishing: ${finLabel} | Cutting: ${cutLabel}`,
        stickerResult.priceConfigured
          ? `- Estimasi sementara: ${formatRupiah(stickerResult.estimatedTotal)}`
          : '- Harga: Mohon penawaran resmi admin',
        designNote.trim() ? `- Catatan: ${designNote.trim()}` : '',
      ].filter(Boolean).join('\n'),
    }
  }

  function buildLargeFormatSummary() {
    const matLabel = lfCfg.materials.find(x => x.id === lfMaterial)?.label || lfMaterial
    const finLabel = lfCfg.finishing.find(x => x.id === lfFinish)?.label || lfFinish
    return {
      variant: {
        Bahan: matLabel,
        Ukuran: `${lfWidth} × ${lfHeight} cm (${lfResult.areaPerItemSqm} m²)`,
        Finishing: finLabel,
        'Total Luas': `${lfResult.totalAreaSqm} m²`,
      },
      summaryText: [
        'Permintaan Kalkulator Large Format:',
        `- Bahan: ${matLabel}`,
        `- Ukuran: ${lfWidth} x ${lfHeight} cm (${lfResult.areaPerItemSqm} m²/pcs)`,
        `- Jumlah: ${lfQty} pcs (Total tagih: ${lfResult.totalAreaSqm} m²)`,
        `- Finishing: ${finLabel}`,
        lfResult.priceConfigured
          ? `- Estimasi sementara: ${formatRupiah(lfResult.estimatedTotal)}`
          : '- Harga: Mohon penawaran resmi admin',
        lfNote.trim() ? `- Catatan: ${lfNote.trim()}` : '',
      ].filter(Boolean).join('\n'),
    }
  }

  function addCustomStickerToCart() {
    if (!stickerResult.valid) return
    const { variant } = buildStickerSummary()
    const customProduct: Product = {
      id: `custom-sticker-${stickerMaterial}-${stickerType}`,
      name: `Stiker Custom (${variant.Tipe} — ${variant.Bahan})`,
      category: 'Stiker & Label',
      price: 0,
      priceKnown: stickerResult.priceConfigured,
      pricingType: stickerResult.priceConfigured ? 'calculator' : 'quote',
      availability: 'available',
      unit: 'pcs',
      description: `Konfigurasi stiker custom ${stickerWidth} × ${stickerHeight} cm`,
      image: '/assets/brand/logo-bulat.webp',
      minOrder: 1,
      pricingQuantity: 1,
      quantityUnit: 'pcs',
      options: [],
    }
    addToCart(customProduct, stickerQty, { ...variant, 'Ukuran kertas': stickerSheet, 'Satuan pesanan': stickerOrderUnit }, {
      designNote: designNote.trim() || undefined,
      customEstimate: undefined,
    })
    nav('/keranjang')
  }

  function addCustomLargeFormatToCart() {
    if (!lfResult.valid) return
    const { variant } = buildLargeFormatSummary()
    const customProduct: Product = {
      id: `custom-lf-${lfMaterial}`,
      name: `Large Format Custom (${variant.Bahan})`,
      category: 'Banner & Media Promosi',
      price: lfResult.priceConfigured ? lfResult.pricePerItemEstimate : 0,
      priceKnown: lfResult.priceConfigured,
      pricingType: lfResult.priceConfigured ? 'calculator' : 'quote',
      availability: 'available',
      unit: 'pcs',
      description: `Konfigurasi large format ${lfWidth} × ${lfHeight} cm (${lfResult.totalAreaSqm} m²)`,
      image: '/assets/brand/logo-bulat.webp',
      minOrder: 1,
      pricingQuantity: 1,
      quantityUnit: 'pcs',
      options: [],
    }
    addToCart(customProduct, lfQty, variant, {
      designNote: lfNote.trim() || undefined,
      customEstimate: lfResult.priceConfigured ? lfResult.estimatedTotal : undefined,
    })
    nav('/keranjang')
  }

  const stickerWaUrl = buildWhatsAppUrl(waNumber, buildStickerSummary().summaryText)
  const lfWaUrl = buildWhatsAppUrl(waNumber, buildLargeFormatSummary().summaryText)

  return (
    <div className="wrap page-wrap">
      <div className="page-banner">
        <span className="eyebrow"><Calculator size={13} /> SMART PRICING ENGINE</span>
        <h1>Kalkulator Cetak Custom</h1>
        <p>Atur ukuran, bahan, finishing, dan jumlah pesanan. Seluruh tabel tarif dapat diperbarui langsung oleh admin melalui Dashboard.</p>
      </div>

      {!cfg.pricing_confirmed && (
        <div className="calc-notice" role="status">
          <Info size={18} />
          <span>
            <b>Mode Konfigurasi Tarif:</b> {cfg.notice || 'Tarif dasar sedang disiapkan oleh admin. Perhitungan kebutuhan lembar & luas m² tetap berjalan normal; pesanan akan menerima penawaran resmi admin.'}
          </span>
        </div>
      )}

      <div className="calc-tabs" role="tablist" aria-label="Jenis kalkulator">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'sticker'}
          className={tab === 'sticker' ? 'active' : ''}
          onClick={() => switchTab('sticker')}
        >
          <Sparkles size={16} /> Kalkulator Stiker &amp; Label
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'large-format'}
          className={tab === 'large-format' ? 'active' : ''}
          onClick={() => switchTab('large-format')}
        >
          <Layers size={16} /> Kalkulator Large Format (Banner / Vinyl)
        </button>
      </div>

      {tab === 'sticker' ? (
        <div className="calc-layout">
          <div className="content-panel calc-panel">
            <h2>Konfigurasi Stiker &amp; Label</h2>
            <div className="admin-form-grid">
              <label>
                Mode perhitungan
                <select value={pricingMode} onChange={e => setPricingMode(e.target.value as StickerPricingMode)}>
                  <option value="per_sheet">Per Lembar ({stickerCfg.sheet_width_cm} × {stickerCfg.sheet_height_cm} cm)</option>
                  <option value="per_piece">Per Pcs</option>
                </select>
              </label>
              <label>
                Jenis stiker
                <select value={stickerType} onChange={e => setStickerType(e.target.value)}>
                  {stickerCfg.types.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
                </select>
              </label>
              <label>
                Bahan stiker
                <select value={stickerMaterial} onChange={e => setStickerMaterial(e.target.value)}>
                  {stickerCfg.materials.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}
                </select>
              </label>
              <label>
                Opsi cetak
                <select value={stickerPrintMode} onChange={e => setStickerPrintMode(e.target.value)}>
                  {stickerCfg.print_modes.map(pm => <option key={pm.id} value={pm.id}>{pm.label}</option>)}
                </select>
              </label>
              <label>
                Ukuran kertas
                <select value={stickerSheet} onChange={e => setStickerSheet(e.target.value as 'A4' | 'A3')}>
                  <option value="A4">A4 (21 × 29,7 cm)</option><option value="A3">A3 (29,7 × 42 cm)</option>
                </select>
              </label>
              <label>
                Satuan pesanan
                <select value={stickerOrderUnit} onChange={e => setStickerOrderUnit(e.target.value as 'pcs' | 'lembar')}>
                  <option value="lembar">Lembar</option><option value="pcs">Pcs</option>
                </select>
              </label>
              <label>
                Ukuran stiker
                <select value={stickerCustomSize ? 'custom' : 'preset'} onChange={e => setStickerCustomSize(e.target.value === 'custom')}>
                  <option value="preset">Gunakan ukuran di bawah</option><option value="custom">Ukuran custom</option>
                </select>
              </label>
              <label>
                Lebar (cm)
                <input type="number" min="1" step="0.1" value={stickerWidth} onChange={e => setStickerWidth(Number(e.target.value))} />
              </label>
              <label>
                Tinggi (cm)
                <input type="number" min="1" step="0.1" value={stickerHeight} onChange={e => setStickerHeight(Number(e.target.value))} />
              </label>
              <label>
                Jumlah (minimal 1 lembar)
                <input type="number" min="1" step="1" value={stickerQty} onChange={e => setStickerQty(Math.max(1, Math.floor(Number(e.target.value) || 1)))} />
              </label>
              <label>
                Finishing / laminasi
                <select value={stickerFinish} onChange={e => setStickerFinish(e.target.value)}>
                  {stickerCfg.finishing.map(f => <option key={f.id} value={f.id}>{f.label}</option>)}
                </select>
              </label>
              <label className="admin-span-2">
                Opsi cutting
                <select value={stickerCut} onChange={e => setStickerCut(e.target.value)}>
                  {stickerCfg.cutting.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
                </select>
              </label>
              <label className="admin-span-2">
                Catatan desain / ukuran khusus
                <textarea rows={2} value={designNote} onChange={e => setDesignNote(e.target.value)} placeholder="Contoh: logo bulat 5 cm, warna cyan & navy, butuh bantuan layout." />
              </label>
            </div>
          </div>

          <aside className="summary-card calc-summary">
            <h3>Ringkasan Estimasi Stiker</h3>
            {!stickerResult.valid ? (
              <p className="admin-error" role="alert">{stickerResult.error}</p>
            ) : (
              <>
                <div><span>Ukuran kertas</span><b>{stickerSheet}</b></div>
                <div><span>Ukuran stiker</span><b>{stickerWidth} × {stickerHeight} cm</b></div>
                <div><span>Jumlah pesanan</span><b>{stickerQty} {stickerOrderUnit}</b></div>
                <div><span>Kapasitas per lembar</span><b>Konfirmasi Admin</b></div>
                {false && stickerResult.priceConfigured ? (
                  <>
                    <div><span>Subtotal</span><b>{formatRupiah(stickerResult.baseSubtotal)}</b></div>
                    {stickerResult.discountPercent > 0 && (
                      <div><span>Diskon volume ({stickerResult.discountPercent}%)</span><b>-{formatRupiah(stickerResult.discountAmount)}</b></div>
                    )}
                    <hr />
                    <div className="summary-total"><span>Estimasi Total</span><b>{formatRupiah(stickerResult.estimatedTotal)}</b></div>
                    <div><span>Estimasi per pcs</span><b>{formatRupiah(stickerResult.unitPriceEstimate)}</b></div>
                  </>
                ) : (
                  <>
                    <hr />
                    <div className="summary-total"><span>Harga</span><b>Konfirmasi Admin</b></div>
                    <p>Harga dan kapasitas setiap ukuran/bahan belum ditetapkan. Tim SDESAIN akan mengonfirmasi penawaran sebelum produksi.</p>
                  </>
                )}
                <div className="calc-actions">
                  <button type="button" className="btn btn-primary full" onClick={addCustomStickerToCart}>
                    <ShoppingCart size={16} /> Tambah ke Keranjang
                  </button>
                  {stickerWaUrl && (
                    <a className="btn btn-whatsapp full" href={stickerWaUrl} target="_blank" rel="noopener noreferrer">
                      <MessageCircle size={16} /> Minta Penawaran WhatsApp
                    </a>
                  )}
                </div>
                {stickerCfg.volume_discounts.length > 0 && (
                  <div className="tier-list">
                    <small>Diskon Volume (berlaku saat tarif aktif):</small>
                    {stickerCfg.volume_discounts.map(tier => (
                      <span key={tier.min_qty}>≥ {tier.min_qty} pcs: {tier.discount_percent}%</span>
                    ))}
                  </div>
                )}
              </>
            )}
          </aside>
        </div>
      ) : (
        <div className="calc-layout">
          <div className="content-panel calc-panel">
            <h2>Konfigurasi Large Format</h2>
            <div className="admin-form-grid">
              <label className="admin-span-2">
                Bahan cetak
                <select value={lfMaterial} onChange={e => setLfMaterial(e.target.value)}>
                  {lfCfg.materials.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}
                </select>
              </label>
              <label>
                Lebar (cm)
                <input type="number" min="10" step="1" value={lfWidth} onChange={e => setLfWidth(Number(e.target.value))} />
              </label>
              <label>
                Tinggi (cm)
                <input type="number" min="10" step="1" value={lfHeight} onChange={e => setLfHeight(Number(e.target.value))} />
              </label>
              <label>
                Jumlah (pcs)
                <input type="number" min="1" step="1" value={lfQty} onChange={e => setLfQty(Number(e.target.value))} />
              </label>
              <label>
                Finishing
                <select value={lfFinish} onChange={e => setLfFinish(e.target.value)}>
                  {lfCfg.finishing.map(f => <option key={f.id} value={f.id}>{f.label}</option>)}
                </select>
              </label>
              <label className="admin-span-2">
                Catatan pemasangan / file desain
                <textarea rows={2} value={lfNote} onChange={e => setLfNote(e.target.value)} placeholder="Contoh: spanduk outdoor mata ayam tiap 50 cm, file PDF siap cetak." />
              </label>
            </div>
          </div>

          <aside className="summary-card calc-summary">
            <h3>Ringkasan Estimasi Large Format</h3>
            {!lfResult.valid ? (
              <p className="admin-error" role="alert">{lfResult.error}</p>
            ) : (
              <>
                <div><span>Luas per pcs</span><b>{lfResult.areaPerItemSqm} m²</b></div>
                <div><span>Luas tagih min./pcs</span><b>{lfResult.billableAreaPerItemSqm} m²</b></div>
                <div><span>Total luas ({lfQty} pcs)</span><b>{lfResult.totalAreaSqm} m²</b></div>
                {lfResult.priceConfigured ? (
                  <>
                    <div><span>Subtotal</span><b>{formatRupiah(lfResult.baseSubtotal)}</b></div>
                    {lfResult.discountPercent > 0 && (
                      <div><span>Diskon volume ({lfResult.discountPercent}%)</span><b>-{formatRupiah(lfResult.discountAmount)}</b></div>
                    )}
                    <hr />
                    <div className="summary-total"><span>Estimasi Total</span><b>{formatRupiah(lfResult.estimatedTotal)}</b></div>
                    <div><span>Estimasi per pcs</span><b>{formatRupiah(lfResult.pricePerItemEstimate)}</b></div>
                  </>
                ) : (
                  <>
                    <hr />
                    <div className="summary-total"><span>Estimasi Harga</span><b>Menunggu Tarif Admin</b></div>
                    <p>Tarif per m² untuk bahan ini belum diisi di Dashboard Admin. Masukkan ke keranjang atau hubungi tim SDESAIN untuk penawaran resmi.</p>
                  </>
                )}
                <div className="calc-actions">
                  <button type="button" className="btn btn-primary full" onClick={addCustomLargeFormatToCart}>
                    <ShoppingCart size={16} /> Tambah ke Keranjang
                  </button>
                  {lfWaUrl && (
                    <a className="btn btn-whatsapp full" href={lfWaUrl} target="_blank" rel="noopener noreferrer">
                      <MessageCircle size={16} /> Minta Penawaran WhatsApp
                    </a>
                  )}
                </div>
                {lfCfg.volume_discounts.length > 0 && (
                  <div className="tier-list">
                    <small>Diskon Volume Area:</small>
                    {lfCfg.volume_discounts.map(tier => (
                      <span key={tier.min_area}>≥ {tier.min_area} m²: {tier.discount_percent}%</span>
                    ))}
                  </div>
                )}
              </>
            )}
          </aside>
        </div>
      )}
    </div>
  )
}
