import { describe, expect, it } from 'vitest'
import {
  calculateLargeFormatOrder,
  calculatePiecesPerSheet,
  calculateStickerOrder,
} from '../src/lib/calculator'
import { defaultSiteSettings } from '../src/lib/settings'

describe('sticker calculator', () => {
  it('calculates pieces per sheet accurately using best rotation', () => {
    // Usable area: 28 x 43 cm (30x45 with 1cm margin)
    // 5x5 cm -> floor(28/5)=5, floor(43/5)=8 -> 40 pcs
    expect(calculatePiecesPerSheet(30, 45, 1, 5, 5)).toBe(40)
    // Rotation optimization check: 10x7 on usable 28x43
    // Normal: floor(28/10)*floor(43/7) = 2*6 = 12
    // Rotated: floor(28/7)*floor(43/10) = 4*4 = 16
    expect(calculatePiecesPerSheet(30, 45, 1, 10, 7)).toBe(16)
  })

  it('marks unconfigured rates honestly instead of inventing prices', () => {
    const result = calculateStickerOrder(defaultSiteSettings.calculator_config.sticker, {
      pricingMode: 'per_sheet',
      typeId: 'kiss-cut',
      materialId: 'chromo',
      widthCm: 5,
      heightCm: 5,
      quantity: 100,
      printModeId: 'full-color',
      finishingId: 'none',
      cuttingId: 'kotak',
    })
    expect(result.valid).toBe(true)
    expect(result.priceConfigured).toBe(false)
    expect(result.sheetsNeeded).toBe(3)
    expect(result.estimatedTotal).toBe(0)
  })

  it('computes per-sheet pricing with volume discount when admin sets rates', () => {
    const cfg = structuredClone(defaultSiteSettings.calculator_config.sticker)
    cfg.materials[0].price_per_sheet = 10000
    const result = calculateStickerOrder(cfg, {
      pricingMode: 'per_sheet',
      typeId: 'kiss-cut',
      materialId: 'chromo',
      widthCm: 5,
      heightCm: 5,
      quantity: 400, // 400 / 40 = 10 sheets -> 100,000, >=250 pcs gets 5% off -> 95,000
      printModeId: 'full-color',
      finishingId: 'none',
      cuttingId: 'kotak',
    })
    expect(result.valid).toBe(true)
    expect(result.priceConfigured).toBe(true)
    expect(result.sheetsNeeded).toBe(10)
    expect(result.discountPercent).toBe(5)
    expect(result.estimatedTotal).toBe(95000)
  })
})

describe('large format calculator', () => {
  it('enforces minimum area and calculates total m² accurately', () => {
    const cfg = structuredClone(defaultSiteSettings.calculator_config.large_format)
    cfg.materials[0].price_per_sqm = 25000
    const result = calculateLargeFormatOrder(cfg, {
      materialId: 'flexi-280',
      widthCm: 200,
      heightCm: 100,
      quantity: 3, // 2 m² * 3 = 6 m² * 25000 = 150000
      finishingId: 'potong-rapi',
    })
    expect(result.valid).toBe(true)
    expect(result.totalAreaSqm).toBe(6)
    expect(result.estimatedTotal).toBe(150000)
  })
})
