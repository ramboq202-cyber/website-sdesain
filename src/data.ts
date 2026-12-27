export type Product = {
  id: string; name: string; category: string; price: number; priceKnown?: boolean; pricingType?: 'fixed' | 'calculator' | 'quote'; availability?: 'available' | 'unavailable' | 'coming_soon' | 'whatsapp_only'; unit: string; description: string;
  image: string; videoUrl?: string; badge?: string; options: { label: string; values: string[]; priceDeltas?: Record<string, number>; valueImages?: Record<string, string[]> }[]; minOrder: number; pricingQuantity: number; quantityUnit: string;
}
export const categories = [
  { name: 'Stiker & Label', icon: '✳', description: 'Identitas produk yang menempel kuat.' },
  { name: 'Kemasan & Packaging', icon: '▧', description: 'Kemasan yang membuat produk menonjol.' },
  { name: 'Kartu Nama', icon: '▤', description: 'Kesan profesional dalam genggaman.' },
  { name: 'Brosur & Flyer', icon: '▱', description: 'Promosi yang mudah dibagikan.' },
  { name: 'Banner & Media Promosi', icon: '▥', description: 'Komunikasi visual untuk ruang Anda.' },
  { name: 'Buku & Agenda', icon: '▣', description: 'Cetakan untuk ide dan aktivitas.' },
  { name: 'Merchandise', icon: '☕', description: 'Produk custom untuk brand Anda.' },
]
export const products: Product[] = [
  { id:'stiker-diecut', name:'Stiker Die Cut Custom', category:'Stiker & Label', price:25000, unit:'100 pcs', description:'Stiker potong mengikuti bentuk desain, cocok untuk kemasan, branding, dan merchandise.', image:'https://images.unsplash.com/photo-1614036634955-ae5e4b7a6b3b?auto=format&fit=crop&w=900&q=85', badge:'Terlaris', minOrder:100, pricingQuantity:100, quantityUnit:'pcs', options:[{label:'Ukuran',values:['3 × 3 cm','5 × 5 cm','7 × 7 cm','10 × 10 cm']},{label:'Bahan',values:['Vinyl','Vinyl Anti Air','Chrome','Transparan']}] },
  { id:'box-custom', name:'Box Kemasan Custom', category:'Kemasan & Packaging', price:3500, unit:'pcs', description:'Kemasan custom dengan hasil cetak tajam untuk memperkuat identitas produk.', image:'https://images.unsplash.com/photo-1607166452427-7e4477079cb9?auto=format&fit=crop&w=900&q=85', badge:'Custom', minOrder:100, pricingQuantity:1, quantityUnit:'pcs', options:[{label:'Ukuran',values:['Kecil','Sedang','Besar']},{label:'Finishing',values:['Doff','Glossy','Laminasi']}] },
  { id:'kartu-nama', name:'Kartu Nama Premium', category:'Kartu Nama', price:30000, unit:'100 pcs', description:'Kartu nama dengan pilihan bahan dan finishing untuk kesan profesional.', image:'https://images.unsplash.com/photo-1589330694653-ded6df03f754?auto=format&fit=crop&w=900&q=85', minOrder:100, pricingQuantity:100, quantityUnit:'pcs', options:[{label:'Bahan',values:['Art Carton','Ivory','Linen']},{label:'Finishing',values:['Doff','Glossy','Spot UV']}] },
  { id:'brosur-a5', name:'Brosur A5 Full Color', category:'Brosur & Flyer', price:45000, unit:'100 lembar', description:'Brosur promosi full color untuk kebutuhan event, produk, dan bisnis.', image:'https://images.unsplash.com/photo-1586953208448-b95a79798f07?auto=format&fit=crop&w=900&q=85', minOrder:100, pricingQuantity:100, quantityUnit:'lembar', options:[{label:'Ukuran',values:['A5','A4','A6']},{label:'Kertas',values:['Art Paper 120 gsm','Art Paper 150 gsm','Matte']}] },
  { id:'banner-flexi', name:'Banner Flexi Outdoor', category:'Banner & Media Promosi', price:45000, unit:'m²', description:'Media promosi outdoor dengan cetak tajam dan bahan sesuai kebutuhan.', image:'https://images.unsplash.com/photo-1557683316-973673baf926?auto=format&fit=crop&w=900&q=85', minOrder:1, pricingQuantity:1, quantityUnit:'m²', options:[{label:'Bahan',values:['Flexi 280 gsm','Flexi 340 gsm','Flexi 440 gsm']},{label:'Finishing',values:['Mata ayam','Selongsong','Potong rapi']}] },
  { id:'agenda-custom', name:'Buku & Agenda Custom', category:'Buku & Agenda', price:28000, unit:'pcs', description:'Agenda custom untuk kebutuhan kantor, sekolah, dan merchandise perusahaan.', image:'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=900&q=85', minOrder:50, pricingQuantity:1, quantityUnit:'pcs', options:[{label:'Ukuran',values:['A5','B5','A4']},{label:'Cover',values:['Soft Cover','Hard Cover']}] },
  { id:'mug-custom', name:'Mug Custom', category:'Merchandise', price:35000, unit:'pcs', description:'Merchandise personal maupun perusahaan dengan desain pilihan Anda.', image:'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=900&q=85', minOrder:12, pricingQuantity:1, quantityUnit:'pcs', options:[{label:'Warna',values:['Putih','Handle warna']},{label:'Cetak',values:['Satu sisi','Dua sisi']}] },
]
export const calculateIndicativeLineTotal = (product: Product, quantity: number, variant: Record<string, string> = {}) => {
  const adjustment = product.options.reduce((total, option) => total + (option.priceDeltas?.[variant[option.label]] || 0), 0)
  return Math.round((Math.max(0, quantity) / product.pricingQuantity) * Math.max(0, product.price + adjustment))
}
export const formatRupiah = (value:number) => new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(value)


export const getProductPriceLabel = (product: Product) => {
  if (product.priceKnown === false || product.pricingType === 'quote') return 'Hubungi untuk harga'
  return product.pricingType === 'fixed'
    ? formatRupiah(product.price)
    : `Mulai ${formatRupiah(product.price)}`
}

export const isProductOrderable = (product: Product) => (product.availability || 'available') === 'available'
