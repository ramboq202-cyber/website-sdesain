import type { LargeFormatCalculatorConfig, StickerCalculatorConfig } from './settings'

export type StickerPricingMode = 'per_sheet' | 'per_piece'

export type StickerCalculationInput = {
  pricingMode: StickerPricingMode
  typeId: string
  materialId: string
  widthCm: number
  heightCm: number
  quantity: number
  printModeId: string
  finishingId: string
  cuttingId: string
}

export type StickerCalculationResult = {
  valid: boolean
  error?: string
  effectiveQuantity: number
  minOrderQty: number
  piecesPerSheet: number
  sheetsNeeded: number
  priceConfigured: boolean
  baseSubtotal: number
  discountPercent: number
  discountAmount: number
  estimatedTotal: number
  unitPriceEstimate: number
}

export type LargeFormatInput = {
  materialId: string
  widthCm: number
  heightCm: number
  quantity: number
  finishingId: string
}

export type LargeFormatResult = {
  valid: boolean
  error?: string
  areaPerItemSqm: number
  billableAreaPerItemSqm: number
  totalAreaSqm: number
  priceConfigured: boolean
  baseSubtotal: number
  finishingExtra: number
  discountPercent: number
  discountAmount: number
  estimatedTotal: number
  pricePerItemEstimate: number
}

export function calculatePiecesPerSheet(
  sheetWidthCm: number,
  sheetHeightCm: number,
  marginCm: number,
  itemWidthCm: number,
  itemHeightCm: number,
): number {
  const usableW = Math.max(0, sheetWidthCm - marginCm * 2)
  const usableH = Math.max(0, sheetHeightCm - marginCm * 2)
  const w = Math.max(0.1, itemWidthCm)
  const h = Math.max(0.1, itemHeightCm)
  const fitNormal = Math.floor(usableW / w) * Math.floor(usableH / h)
  const fitRotated = Math.floor(usableW / h) * Math.floor(usableH / w)
  return Math.max(0, fitNormal, fitRotated)
}

export function calculateStickerOrder(
  config: StickerCalculatorConfig,
  input: StickerCalculationInput,
): StickerCalculationResult {
  const minOrderQty = Math.max(1, Math.floor(config.min_order_qty || 1))
  const widthCm = Number(input.widthCm)
  const heightCm = Number(input.heightCm)
  const rawQty = Math.floor(Number(input.quantity) || 0)

  if (!Number.isFinite(widthCm) || !Number.isFinite(heightCm) || widthCm < 1 || heightCm < 1) {
    return {
      valid: false, error: 'Lebar dan tinggi stiker minimal 1 cm.',
      effectiveQuantity: 0, minOrderQty, piecesPerSheet: 0, sheetsNeeded: 0,
      priceConfigured: false, baseSubtotal: 0, discountPercent: 0, discountAmount: 0,
      estimatedTotal: 0, unitPriceEstimate: 0,
    }
  }

  const piecesPerSheet = calculatePiecesPerSheet(
    config.sheet_width_cm, config.sheet_height_cm, config.margin_cm, widthCm, heightCm,
  )

  if (input.pricingMode === 'per_sheet' && piecesPerSheet < 1) {
    return {
      valid: false,
      error: `Ukuran terlalu besar untuk lembar ${config.sheet_width_cm} × ${config.sheet_height_cm} cm. Gunakan Kalkulator Large Format.`,
      effectiveQuantity: 0, minOrderQty, piecesPerSheet: 0, sheetsNeeded: 0,
      priceConfigured: false, baseSubtotal: 0, discountPercent: 0, discountAmount: 0,
      estimatedTotal: 0, unitPriceEstimate: 0,
    }
  }

  const effectiveQuantity = Math.max(minOrderQty, rawQty)
  const sheetsNeeded = piecesPerSheet > 0 ? Math.ceil(effectiveQuantity / piecesPerSheet) : 0

  const typeRule = config.types.find(item => item.id === input.typeId) || config.types[0]
  const materialRule = config.materials.find(item => item.id === input.materialId) || config.materials[0]
  const finishingRule = config.finishing.find(item => item.id === input.finishingId) || config.finishing[0]
  const cuttingRule = config.cutting.find(item => item.id === input.cuttingId) || config.cutting[0]
  const printRule = config.print_modes.find(item => item.id === input.printModeId) || config.print_modes[0]

  const baseRate = input.pricingMode === 'per_sheet'
    ? (materialRule?.price_per_sheet || 0)
    : (materialRule?.price_per_piece || 0)

  const finishExtra = input.pricingMode === 'per_sheet'
    ? (finishingRule?.extra_per_sheet || 0)
    : (finishingRule?.extra_per_piece || 0)

  const priceConfigured = baseRate > 0
  if (!priceConfigured) {
    return {
      valid: true, effectiveQuantity, minOrderQty, piecesPerSheet, sheetsNeeded,
      priceConfigured: false, baseSubtotal: 0, discountPercent: 0, discountAmount: 0,
      estimatedTotal: 0, unitPriceEstimate: 0,
    }
  }

  const rawBase = input.pricingMode === 'per_sheet'
    ? sheetsNeeded * (baseRate + finishExtra)
    : effectiveQuantity * (baseRate + finishExtra)

  const withType = rawBase * (typeRule?.multiplier || 1)
  const extraPercent = (cuttingRule?.extra_percent || 0) + (printRule?.extra_percent || 0)
  const baseSubtotal = Math.round(withType * (1 + extraPercent / 100))

  const matchedDiscount = [...config.volume_discounts]
    .filter(tier => effectiveQuantity >= tier.min_qty)
    .sort((a, b) => b.min_qty - a.min_qty)[0]
  const discountPercent = matchedDiscount ? Math.min(100, Math.max(0, matchedDiscount.discount_percent)) : 0
  const discountAmount = Math.round(baseSubtotal * (discountPercent / 100))
  const estimatedTotal = Math.max(0, baseSubtotal - discountAmount)
  const unitPriceEstimate = effectiveQuantity > 0 ? Math.round(estimatedTotal / effectiveQuantity) : 0

  return {
    valid: true, effectiveQuantity, minOrderQty, piecesPerSheet, sheetsNeeded,
    priceConfigured: true, baseSubtotal, discountPercent, discountAmount,
    estimatedTotal, unitPriceEstimate,
  }
}

export function calculateLargeFormatOrder(
  config: LargeFormatCalculatorConfig,
  input: LargeFormatInput,
): LargeFormatResult {
  const widthCm = Number(input.widthCm)
  const heightCm = Number(input.heightCm)
  const quantity = Math.max(1, Math.floor(Number(input.quantity) || 1))

  if (!Number.isFinite(widthCm) || !Number.isFinite(heightCm) || widthCm < 10 || heightCm < 10) {
    return {
      valid: false, error: 'Lebar dan tinggi media minimal 10 cm.',
      areaPerItemSqm: 0, billableAreaPerItemSqm: 0, totalAreaSqm: 0,
      priceConfigured: false, baseSubtotal: 0, finishingExtra: 0,
      discountPercent: 0, discountAmount: 0, estimatedTotal: 0, pricePerItemEstimate: 0,
    }
  }

  const areaPerItemSqm = Number(((widthCm / 100) * (heightCm / 100)).toFixed(4))
  const minArea = Math.max(0.1, Number(config.min_area_sqm || 1))
  const billableAreaPerItemSqm = Math.max(minArea, areaPerItemSqm)
  const totalAreaSqm = Number((billableAreaPerItemSqm * quantity).toFixed(2))

  const materialRule = config.materials.find(item => item.id === input.materialId) || config.materials[0]
  const finishingRule = config.finishing.find(item => item.id === input.finishingId) || config.finishing[0]
  const ratePerSqm = materialRule?.price_per_sqm || 0

  if (ratePerSqm <= 0) {
    return {
      valid: true, areaPerItemSqm, billableAreaPerItemSqm, totalAreaSqm,
      priceConfigured: false, baseSubtotal: 0, finishingExtra: 0,
      discountPercent: 0, discountAmount: 0, estimatedTotal: 0, pricePerItemEstimate: 0,
    }
  }

  const baseMaterial = totalAreaSqm * ratePerSqm
  const finishingExtra = Math.round(
    (finishingRule?.extra_flat || 0) * quantity + (finishingRule?.extra_per_sqm || 0) * totalAreaSqm,
  )
  const baseSubtotal = Math.round(baseMaterial + finishingExtra)

  const matchedDiscount = [...config.volume_discounts]
    .filter(tier => totalAreaSqm >= tier.min_area)
    .sort((a, b) => b.min_area - a.min_area)[0]
  const discountPercent = matchedDiscount ? Math.min(100, Math.max(0, matchedDiscount.discount_percent)) : 0
  const discountAmount = Math.round(baseSubtotal * (discountPercent / 100))
  const estimatedTotal = Math.max(0, baseSubtotal - discountAmount)
  const pricePerItemEstimate = Math.round(estimatedTotal / quantity)

  return {
    valid: true, areaPerItemSqm, billableAreaPerItemSqm, totalAreaSqm,
    priceConfigured: true, baseSubtotal, finishingExtra,
    discountPercent, discountAmount, estimatedTotal, pricePerItemEstimate,
  }
}
