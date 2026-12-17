import { describe, expect, it } from 'vitest'
import { calculateIndicativeLineTotal, products } from '../src/data'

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
