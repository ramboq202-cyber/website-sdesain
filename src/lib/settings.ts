import { useEffect, useState } from 'react'
import { isSupabaseConfigured, supabase } from './supabase'

export type AnnouncementConfig = { enabled: boolean; text: string; link_label: string; link_url: string }
export type ContactConfig = {
  whatsapp_number: string; email: string; phone: string; address: string; opening_hours: string
  instagram_url: string; facebook_url: string; youtube_url: string; tiktok_url: string
}
export type SiteGeneralConfig = {
  brand_name: string; tagline: string; currency: string; allow_guest_checkout: boolean; maintenance_mode: boolean
}
export type SeoConfig = { default_title: string; default_description: string; canonical_base_url: string }
export type NavLinkItem = { label: string; path: string }
export type NavigationConfig = { links: NavLinkItem[] }
export type HeroSlide = {
  eyebrow: string; title: string; subtitle: string; cta_label: string; cta_url: string; image_url: string; badge: string
}
export type HomepageConfig = {
  hero_eyebrow: string; hero_title: string; hero_subtitle: string
  primary_cta_label: string; primary_cta_url: string
  secondary_cta_label: string; secondary_cta_url: string
  promo_title: string; promo_subtitle: string
  slides: HeroSlide[]
}
export type ShippingMethod = { id: string; label: string; description: string; base_cost: number; is_active: boolean }
export type ShippingConfig = { methods: ShippingMethod[] }
export type BankAccount = { bank_name: string; account_number: string; account_holder: string }
export type PaymentInstructionsConfig = {
  manual_transfer_enabled: boolean; banks: BankAccount[]; gateway_ready: boolean; gateway_provider: string; note: string
}

export type StickerPriceRule = { material: string; size: string; sheet: 'A4' | 'A3'; price_per_sheet: number | null }
export type StickerCalculatorConfig = {
  sheet_width_cm: number; sheet_height_cm: number; margin_cm: number; min_order_qty: number
  price_rules?: StickerPriceRule[]
  types: { id: string; label: string; multiplier: number }[]
  materials: { id: string; label: string; price_per_sheet: number; price_per_piece: number }[]
  finishing: { id: string; label: string; extra_per_sheet: number; extra_per_piece: number }[]
  cutting: { id: string; label: string; extra_percent: number }[]
  print_modes: { id: string; label: string; extra_percent: number }[]
  volume_discounts: { min_qty: number; discount_percent: number }[]
}

export type LargeFormatCalculatorConfig = {
  min_area_sqm: number
  materials: { id: string; label: string; price_per_sqm: number }[]
  finishing: { id: string; label: string; extra_flat: number; extra_per_sqm: number }[]
  volume_discounts: { min_area: number; discount_percent: number }[]
}

export type CalculatorConfig = {
  pricing_confirmed: boolean
  notice: string
  sticker: StickerCalculatorConfig
  large_format: LargeFormatCalculatorConfig
}

export type SiteSettings = {
  announcement_bar: AnnouncementConfig
  contact_public: ContactConfig
  site_general: SiteGeneralConfig
  seo_config: SeoConfig
  navigation_config: NavigationConfig
  homepage_config: HomepageConfig
  shipping_config: ShippingConfig
  payment_instructions_public: PaymentInstructionsConfig
  calculator_config: CalculatorConfig
}

export const defaultSiteSettings: SiteSettings = {
  announcement_bar: {
    enabled: true,
    text: 'Solusi cetak lengkap untuk kebutuhan bisnis Anda • Konsultasi spesifikasi & desain bersama tim SDESAIN',
    link_label: 'Mulai Pesan',
    link_url: '/custom',
  },
  contact_public: {
    whatsapp_number: (import.meta.env.VITE_WHATSAPP_NUMBER as string | undefined || '').trim(),
    email: '', phone: '', address: '', opening_hours: '',
    instagram_url: '', facebook_url: '', youtube_url: '', tiktok_url: '',
  },
  site_general: {
    brand_name: 'SDESAIN Percetakan',
    tagline: 'Solusi Cetak Lengkap untuk Bisnis, Event, dan Kebutuhan Anda',
    currency: 'IDR',
    allow_guest_checkout: true,
    maintenance_mode: false,
  },
  seo_config: {
    default_title: 'SDESAIN Percetakan — Platform Cetak Custom & E-Commerce',
    default_description: 'SDESAIN Percetakan melayani cetak stiker custom, label kemasan, kartu nama, brosur, banner large format, dan merchandise bisnis.',
    canonical_base_url: 'https://sdesainpercetakan.com',
  },
  navigation_config: {
    links: [
      { label: 'Home', path: '/' },
      { label: 'Produk', path: '/produk' },
      { label: 'Kalkulator', path: '/custom' },
      { label: 'Portfolio', path: '/portfolio' },
      { label: 'Blog', path: '/blog' },
      { label: 'Tentang Kami', path: '/tentang-kami' },
      { label: 'FAQ', path: '/faq' },
      { label: 'Kontak', path: '/kontak' },
    ],
  },
  homepage_config: {
    hero_eyebrow: 'SDESAIN PERCETAKAN',
    hero_title: 'Buat Brand Lebih Berkesan Lewat Hasil Cetak.',
    hero_subtitle: 'Dari stiker dan label hingga kemasan serta media promosi large format, wujudkan kebutuhan cetak bisnis Anda secara presisi.',
    primary_cta_label: 'START YOUR ORDER',
    primary_cta_url: '/produk',
    secondary_cta_label: 'Kalkulator Harga',
    secondary_cta_url: '/custom',
    promo_title: 'Punya kebutuhan cetak khusus?',
    promo_subtitle: 'Gunakan kalkulator estimasi atau diskusikan ukuran, bahan, finishing, dan jumlah pesanan bersama tim SDESAIN.',
    slides: [
      {
        eyebrow: 'STICKER & LABEL STUDIO',
        title: 'Stiker Die Cut & Label Kemasan Presisi',
        subtitle: 'Pilihan vinyl, anti air, transparan, hingga chrome dengan finishing laminasi profesional.',
        cta_label: 'START YOUR ORDER',
        cta_url: '/custom?tab=sticker',
        image_url: 'https://images.unsplash.com/photo-1614036634955-ae5e4b7a6b3b?auto=format&fit=crop&w=1200&q=85',
        badge: 'STICKER & LABEL',
      },
      {
        eyebrow: 'LARGE FORMAT PRINTING',
        title: 'Banner, Flexi, Vinyl & Backlit Skala Besar',
        subtitle: 'Hitung luas m² dan estimasi biaya cetak outdoor/indoor secara instan sesuai aturan harga admin.',
        cta_label: 'Hitung Large Format',
        cta_url: '/custom?tab=large-format',
        image_url: 'https://images.unsplash.com/photo-1557683316-973673baf926?auto=format&fit=crop&w=1200&q=85',
        badge: 'LARGE FORMAT',
      },
      {
        eyebrow: 'PACKAGING & BUSINESS PRINT',
        title: 'Kemasan Custom & Identitas Bisnis Premium',
        subtitle: 'Box kemasan, kartu nama, brosur, agenda, dan merchandise custom untuk memperkuat brand Anda.',
        cta_label: 'Jelajahi Katalog',
        cta_url: '/produk',
        image_url: 'https://images.unsplash.com/photo-1607166452427-7e4477079cb9?auto=format&fit=crop&w=1200&q=85',
        badge: 'PACKAGING',
      },
    ],
  },
  shipping_config: {
    methods: [
      { id: 'pickup', label: 'Ambil di Outlet', description: 'Ambil langsung setelah produksi selesai', base_cost: 0, is_active: true },
      { id: 'instant_courier', label: 'Kurir Instan (GoSend / Grab)', description: 'Ongkir dikonfirmasi sesuai jarak', base_cost: 0, is_active: true },
      { id: 'courier', label: 'Ekspedisi Reguler (JNE / J&T / SiCepat)', description: 'Ongkir final dihitung berdasarkan berat & tujuan', base_cost: 0, is_active: true },
    ],
  },
  payment_instructions_public: {
    manual_transfer_enabled: true,
    banks: [],
    gateway_ready: false,
    gateway_provider: 'midtrans_or_xendit',
    note: 'Jangan melakukan transfer sebelum menerima konfirmasi total akhir dan instruksi resmi dari admin SDESAIN.',
  },
  calculator_config: {
    pricing_confirmed: false,
    notice: 'Tarif awal pada kalkulator bersifat konfigurasi sementara (draft) yang dapat diubah sepenuhnya oleh admin tanpa mengubah kode.',
    sticker: {
      sheet_width_cm: 30, sheet_height_cm: 45, margin_cm: 1, min_order_qty: 1,
      price_rules: [
        { material: 'Chromo', size: '3 × 3 cm', sheet: 'A4', price_per_sheet: 18500 },
        { material: 'Chromo', size: '5 × 5 cm', sheet: 'A4', price_per_sheet: 21000 },
        { material: 'Vinyl', size: '5 × 5 cm', sheet: 'A4', price_per_sheet: 24500 },
      ],
      types: [
        { id: 'die-cut', label: 'Die Cut (Putus)', multiplier: 1.15 },
        { id: 'kiss-cut', label: 'Kiss Cut (Lembaran)', multiplier: 1.0 },
        { id: 'roll', label: 'Label Roll', multiplier: 1.25 },
      ],
      materials: [
        { id: 'chromo', label: 'Chromo', price_per_sheet: 0, price_per_piece: 0 },
        { id: 'vinyl-glossy', label: 'Vinyl Glossy', price_per_sheet: 0, price_per_piece: 0 },
        { id: 'vinyl-matte', label: 'Vinyl Matte / Anti Air', price_per_sheet: 0, price_per_piece: 0 },
        { id: 'transparent', label: 'Transparan', price_per_sheet: 0, price_per_piece: 0 },
        { id: 'chrome', label: 'Chrome / Metallic', price_per_sheet: 0, price_per_piece: 0 },
      ],
      finishing: [
        { id: 'none', label: 'Tanpa Laminasi', extra_per_sheet: 0, extra_per_piece: 0 },
        { id: 'laminasi-doff', label: 'Laminasi Doff', extra_per_sheet: 0, extra_per_piece: 0 },
        { id: 'laminasi-glossy', label: 'Laminasi Glossy', extra_per_sheet: 0, extra_per_piece: 0 },
      ],
      cutting: [
        { id: 'kotak', label: 'Kotak / Persegi', extra_percent: 0 },
        { id: 'bulat', label: 'Bulat / Oval', extra_percent: 0 },
        { id: 'custom-shape', label: 'Mengikuti Pola Desain', extra_percent: 10 },
      ],
      print_modes: [
        { id: 'full-color', label: 'Full Color CMYK', extra_percent: 0 },
        { id: 'white-ink', label: 'CMYK + Tinta Putih', extra_percent: 25 },
      ],
      volume_discounts: [
        { min_qty: 250, discount_percent: 5 },
        { min_qty: 500, discount_percent: 10 },
        { min_qty: 1000, discount_percent: 15 },
      ],
    },
    large_format: {
      min_area_sqm: 1,
      materials: [
        { id: 'flexi-280', label: 'Banner Flexi 280 gsm', price_per_sqm: 0 },
        { id: 'flexi-340', label: 'Banner Flexi 340 gsm', price_per_sqm: 0 },
        { id: 'flexi-440', label: 'Banner Flexi Korea 440 gsm', price_per_sqm: 0 },
        { id: 'sticker-meteran', label: 'Sticker Vinyl Meteran', price_per_sqm: 0 },
        { id: 'vinyl-outdoor', label: 'Vinyl Outdoor UV', price_per_sqm: 0 },
        { id: 'backlit', label: 'Backlit / Neon Box', price_per_sqm: 0 },
      ],
      finishing: [
        { id: 'potong-rapi', label: 'Potong Rapi', extra_flat: 0, extra_per_sqm: 0 },
        { id: 'mata-ayam', label: 'Mata Ayam (Ring)', extra_flat: 0, extra_per_sqm: 0 },
        { id: 'selongsong', label: 'Selongsong / Lipat Pinggir', extra_flat: 0, extra_per_sqm: 0 },
        { id: 'laminasi', label: 'Laminasi Outdoor', extra_flat: 0, extra_per_sqm: 0 },
      ],
      volume_discounts: [
        { min_area: 10, discount_percent: 5 },
        { min_area: 25, discount_percent: 10 },
        { min_area: 50, discount_percent: 15 },
      ],
    },
  },
}

const PUBLIC_KEYS = Object.keys(defaultSiteSettings) as (keyof SiteSettings)[]
let settingsCache: SiteSettings | null = null

export function normalizeWhatsappNumber(raw?: string | null): string {
  const digits = (raw || '').replace(/\D/g, '')
  if (!digits) return ''
  if (digits.startsWith('0')) return '62' + digits.slice(1)
  return digits
}

export function resolveWhatsappNumber(contact?: ContactConfig | null): string {
  const fromEnv = normalizeWhatsappNumber(import.meta.env.VITE_WHATSAPP_NUMBER as string | undefined)
  const fromCms = normalizeWhatsappNumber(contact?.whatsapp_number)
  return fromCms || fromEnv
}

export function buildWhatsAppUrl(number: string | null | undefined, message: string): string | null {
  const clean = normalizeWhatsappNumber(number)
  if (!clean) return null
  return `https://wa.me/${clean}?text=${encodeURIComponent(message)}`
}

export function invalidateSettingsCache() {
  settingsCache = null
}

export function useSiteSettings() {
  const [settings, setSettings] = useState<SiteSettings>(() => settingsCache || defaultSiteSettings)
  const [loaded, setLoaded] = useState<boolean>(Boolean(settingsCache) || !isSupabaseConfigured)

  useEffect(() => {
    if (!supabase || !isSupabaseConfigured) return
    let active = true
    void supabase
      .from('system_settings')
      .select('key,value')
      .in('key', PUBLIC_KEYS)
      .then(({ data, error }) => {
        if (!active) return
        if (!error && Array.isArray(data)) {
          const merged: SiteSettings = { ...defaultSiteSettings }
          for (const row of data) {
            const key = row.key as keyof SiteSettings
            if (key in merged && row.value && typeof row.value === 'object') {
              if (key === 'calculator_config') {
                const saved = row.value as Partial<CalculatorConfig>
                merged.calculator_config = {
                  ...defaultSiteSettings.calculator_config,
                  ...saved,
                  sticker: {
                    ...defaultSiteSettings.calculator_config.sticker,
                    ...(saved.sticker || {}),
                    price_rules: saved.sticker?.price_rules ?? defaultSiteSettings.calculator_config.sticker.price_rules ?? [],
                  },
                  large_format: { ...defaultSiteSettings.calculator_config.large_format, ...(saved.large_format || {}) },
                }
              } else {
                merged[key] = { ...defaultSiteSettings[key], ...(row.value as object) } as never
              }
            }
          }
          settingsCache = merged
          setSettings(merged)
        }
        setLoaded(true)
      }, () => {
        if (active) setLoaded(true)
      })
    return () => { active = false }
  }, [])

  return { settings, loaded }
}
