import { useEffect, useState } from 'react'
import { categories as demoCategories, products as demoProducts, type Product } from '../data'
import { isSupabaseConfigured, supabase } from './supabase'

export type CatalogCategory = { id?: string; name: string; icon: string; description: string }
type DbProduct = {
  id: string; name: string; slug: string; short_description: string | null; description: string | null
  pricing_type: 'fixed' | 'calculator' | 'quote'; availability: string; min_order_qty: number
  starting_price: number | null; cover_image_path: string | null; is_featured: boolean
}
type DbCategory = { id: string; name: string; description: string | null }
type DbOption = { id: string; product_id: string; name: string; sort_order: number }
type DbOptionValue = { option_id: string; label: string; value: string; price_delta: number | null; sort_order: number; image_paths?: string[] | null }

const categoryIcons: Record<string, string> = {
  'Stiker & Label': '✳', 'Kemasan & Packaging': '▧', 'Kartu Nama': '▤',
  'Brosur & Flyer': '▱', 'Banner & Media Promosi': '▥', 'Buku & Agenda': '▣', Merchandise: '☕',
}

export function useCatalog() {
  const [products, setProducts] = useState<Product[]>(isSupabaseConfigured ? [] : demoProducts.map(p => ({ ...p, priceKnown: true })))
  const [categories, setCategories] = useState<CatalogCategory[]>(isSupabaseConfigured
    ? [] : demoCategories)
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!supabase || !isSupabaseConfigured) return
    let active = true
    async function load() {
      setLoading(true)
      setError('')
      const [productResult, categoryResult, linkResult, optionResult, valueResult, videoResult] = await Promise.all([
        supabase!.from('products').select('id,name,slug,short_description,description,pricing_type,availability,min_order_qty,starting_price,cover_image_path,is_featured').eq('is_published', true).neq('availability', 'unavailable').order('created_at', { ascending: false }),
        supabase!.from('categories').select('id,name,description').eq('is_active', true).order('sort_order').order('name'),
        supabase!.from('product_categories').select('product_id,category_id'),
        supabase!.from('product_options').select('id,product_id,name,sort_order').order('sort_order'),
        supabase!.from('product_option_values').select('option_id,label,value,price_delta,sort_order,image_paths').eq('is_active', true).order('sort_order'),
        supabase!.from('product_videos').select('product_id,storage_path').eq('is_active', true).order('sort_order'),
      ])
      if (!active) return
      const failure = productResult.error || categoryResult.error || linkResult.error || optionResult.error || valueResult.error || videoResult.error
      if (failure) {
        setError('Katalog belum dapat dimuat. Silakan coba muat ulang halaman.')
        setProducts([])
        setCategories([])
        setLoading(false)
        return
      }
      const categoryById = new Map((categoryResult.data || []).map((c: DbCategory) => [c.id, c]))
      const categoryForProduct = new Map<string, string>()
      for (const link of linkResult.data || []) {
        const category = categoryById.get(link.category_id)
        if (category) categoryForProduct.set(link.product_id, category.name)
      }
      const valuesByOption = new Map<string, DbOptionValue[]>()
      for (const value of valueResult.data || []) {
        const list = valuesByOption.get(value.option_id) || []
        list.push(value as DbOptionValue)
        valuesByOption.set(value.option_id, list)
      }
      const optionsByProduct = new Map<string, { label: string; values: string[]; priceDeltas: Record<string, number>; valueImages: Record<string, string[]> }[]>()
      for (const option of (optionResult.data || []) as DbOption[]) {
        const list = optionsByProduct.get(option.product_id) || []
        const optionValues = valuesByOption.get(option.id) || []
        list.push({
          label: option.name,
          values: optionValues.map(v => v.label || v.value),
          priceDeltas: Object.fromEntries(optionValues.map(v => [v.label || v.value, Number(v.price_delta || 0)])),
          valueImages: Object.fromEntries(optionValues.map(v => [v.label || v.value, (v.image_paths || []).map(path => supabase!.storage.from('product-images').getPublicUrl(path).data.publicUrl)])),
        })
        optionsByProduct.set(option.product_id, list)
      }
      const galleryResult = await supabase!.from('product_images').select('product_id,storage_path,sort_order').order('sort_order')
      const firstGalleryImage = new Map<string, string>()
      for (const item of galleryResult.data || []) {
        if (!firstGalleryImage.has(item.product_id)) firstGalleryImage.set(item.product_id, item.storage_path)
      }
      const videoByProduct = new Map<string, string>()
      for (const video of videoResult.data || []) {
        if (!videoByProduct.has(video.product_id)) videoByProduct.set(video.product_id, supabase!.storage.from('product-videos').getPublicUrl(video.storage_path).data.publicUrl)
      }
      const mapped: Product[] = (productResult.data || []).map((row: DbProduct) => {
        const imagePath = row.cover_image_path || firstGalleryImage.get(row.id)
        const image = imagePath
          ? supabase!.storage.from('product-images').getPublicUrl(imagePath).data.publicUrl
          : ''
        return {
          id: row.id, name: row.name, category: categoryForProduct.get(row.id) || 'Lainnya',
          price: Number(row.starting_price || 0), priceKnown: row.pricing_type !== 'quote' && row.starting_price !== null,
          pricingType: row.pricing_type, availability: row.availability as Product['availability'],
          unit: 'pesanan', description: row.short_description || row.description || '',
          image, videoUrl: videoByProduct.get(row.id), badge: row.is_featured ? 'Pilihan' : undefined,
          options: optionsByProduct.get(row.id) || [], minOrder: row.min_order_qty,
          pricingQuantity: 1, quantityUnit: 'pesanan',
        }
      })
      setProducts(mapped)
      setCategories((categoryResult.data || []).map((c: DbCategory) => ({
        id: c.id, name: c.name, icon: categoryIcons[c.name] || '✦', description: c.description || 'Lihat pilihan produk kategori ini.',
      })))
      setLoading(false)
    }
    void load()
    return () => { active = false }
  }, [])

  return { products, categories, loading, error }
}
