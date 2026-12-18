import { describe, expect, it } from 'vitest'
import { calculateIndicativeLineTotal, getProductPriceLabel, isProductOrderable, products, type Product } from '../src/data'

describe('indicative product pricing', () => {
  it('treats sticker price as a price per 100 pieces, not per single piece', () => {
    const sticker = products.find(product => product.id === 'stiker-diecut')!
    expect(calculateIndicativeLineTotal(sticker, 100)).toBe(25000)
    expect(calculateIndicativeLineTotal(sticker, 200)).toBe(50000)
  })

  it('calculates single-piece products using a one-piece price basis', () => {
    const mug = products.find(product => product.id === 'mug-custom')!
    expect(calculateIndicativeLineTotal(mug, 12)).toBe(420000)
  })

  it('calculates banner estimate by square metre', () => {
    const banner = products.find(product => product.id === 'banner-flexi')!
    expect(calculateIndicativeLineTotal(banner, 2)).toBe(90000)
  })
})


describe('database catalog state labels', () => {
  it('never shows a numeric price for quote-only products', () => {
    const quote = { ...products[0], price: 0, priceKnown: false, pricingType: 'quote' as const }
    expect(getProductPriceLabel(quote)).toBe('Hubungi untuk harga')
  })

  it('shows fixed prices without a misleading starting-price prefix', () => {
    const fixed = { ...products[0], price: 125000, priceKnown: true, pricingType: 'fixed' as const }
    expect(getProductPriceLabel(fixed)).toContain('Rp')
    expect(getProductPriceLabel(fixed)).not.toMatch(/^Mulai/)
  })

  it('blocks products that are coming soon or consultation-only', () => {
    expect(isProductOrderable({ ...products[0], availability: 'coming_soon' })).toBe(false)
    expect(isProductOrderable({ ...products[0], availability: 'whatsapp_only' })).toBe(false)
    expect(isProductOrderable({ ...products[0], availability: 'available' })).toBe(true)
  })
})


describe('selected product option pricing', () => {
  it('adds selected option price adjustments to the unit price before quantity calculation', () => {
    const product: Product = {
      ...products[0],
      price: 1000,
      pricingQuantity: 1,
      options: [
        { label: 'Bahan', values: ['Vinyl', 'Transparan'], priceDeltas: { Vinyl: 0, Transparan: 500 } },
        { label: 'Finishing', values: ['Doff', 'Glossy'], priceDeltas: { Doff: 0, Glossy: 250 } },
      ],
    }
    expect(calculateIndicativeLineTotal(product, 2, { Bahan: 'Transparan', Finishing: 'Glossy' })).toBe(3500)
    expect(calculateIndicativeLineTotal(product, 2, { Bahan: 'Vinyl', Finishing: 'Doff' })).toBe(2000)
  })
})
