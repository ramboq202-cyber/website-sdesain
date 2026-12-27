import { useEffect, useMemo, useState } from 'react'
import { Search, SlidersHorizontal, ArrowUpDown, ArrowRight, X, Calculator, Heart } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { getProductPriceLabel } from '../data'
import { useCatalog } from '../lib/catalog'
import { usePageSeo } from '../lib/seo'
import { useSiteSettings } from '../lib/settings'
import { useShopOptional } from '../store'

type SortMode = 'Urutan awal' | 'Nama A-Z' | 'Harga Terendah' | 'Harga Tertinggi'

export function Catalog() {
  const { settings } = useSiteSettings()
  const { products, categories, loading, error } = useCatalog()
  const shop = useShopOptional()
  const wishlist = shop?.wishlist || []
  const toggleWishlist = shop?.toggleWishlist || (() => undefined)
  const [searchParams, setSearchParams] = useSearchParams()
  const initialCategory = searchParams.get('kategori') || 'Semua'
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState(initialCategory)
  const [sort, setSort] = useState<SortMode>('Urutan awal')

  usePageSeo({
    title: `Katalog Produk — ${settings.site_general.brand_name}`,
    description: 'Jelajahi katalog cetak stiker, label kemasan, kartu nama, brosur, banner large format, dan merchandise custom SDESAIN.',
    canonicalPath: '/produk',
    baseUrl: settings.seo_config.canonical_base_url,
  })

  useEffect(() => {
    setCategory(searchParams.get('kategori') || 'Semua')
  }, [searchParams])

  const selectCategory = (name: string) => {
    setCategory(name)
    if (name === 'Semua') {
      searchParams.delete('kategori')
      setSearchParams(searchParams, { replace: true })
    } else {
      setSearchParams({ kategori: name }, { replace: true })
    }
  }

  const list = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase('id-ID')
    const filtered = products.filter(p =>
      (category === 'Semua' || p.category === category) &&
      (!normalized ||
        p.name.toLocaleLowerCase('id-ID').includes(normalized) ||
        p.category.toLocaleLowerCase('id-ID').includes(normalized) ||
        p.description.toLocaleLowerCase('id-ID').includes(normalized))
    )
    return [...filtered].sort((a, b) =>
      sort === 'Harga Terendah' ? a.price - b.price :
      sort === 'Harga Tertinggi' ? b.price - a.price :
      sort === 'Nama A-Z' ? a.name.localeCompare(b.name, 'id') : 0
    )
  }, [products, query, category, sort])

  return (
    <div className="page-wrap wrap catalog-page">
      <div className="page-banner catalog-hero catalog-hero-reference">
        <div><span className="eyebrow">KOLEKSI SDESAIN</span><h1>Temukan Produk Cetak Anda</h1><p>Solusi cetak untuk kebutuhan bisnis, kemasan, promosi, dan personal Anda.</p></div>
        <span className="catalog-hero-mark" aria-hidden="true">S</span>
      </div>

      <div className="catalog-layout catalog-layout-premium">
        <aside className="catalog-sidebar catalog-sidebar-premium" aria-label="Filter kategori">
          <h3><SlidersHorizontal size={18} /> Kategori Produk</h3>
          <button type="button" className={category === 'Semua' ? 'selected' : ''} aria-pressed={category === 'Semua'} onClick={() => selectCategory('Semua')}>
            Semua Produk <span>{products.length}</span>
          </button>
          {categories.map(c => (
            <button type="button" key={c.name} className={category === c.name ? 'selected' : ''} aria-pressed={category === c.name} onClick={() => selectCategory(c.name)}>
              {c.name}<span>{products.filter(p => p.category === c.name).length}</span>
            </button>
          ))}
          <Link to="/custom" className="sidebar-calc-cta">
            <Calculator size={18} />
            <span><b>Cetak ukuran custom?</b><small>Buka kalkulator stiker &amp; banner</small></span>
            <ArrowRight size={15}/>
          </Link>
        </aside>

        <section className="catalog-content catalog-content-premium" aria-label="Daftar produk">
          <div className="catalog-toolbar catalog-toolbar-premium">
            <label htmlFor="catalog-search">
              <Search aria-hidden="true" />
              <span className="visually-hidden">Cari produk</span>
              <input id="catalog-search" type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Cari nama, kategori, atau deskripsi produk..." />
            </label>
            <div className="catalog-sort-control">
              <ArrowUpDown size={17} aria-hidden="true" />
              <label className="sort-label" htmlFor="catalog-sort">Urutkan</label>
              <select id="catalog-sort" value={sort} onChange={e => setSort(e.target.value as SortMode)}>
                <option>Urutan awal</option><option>Nama A-Z</option><option>Harga Terendah</option><option>Harga Tertinggi</option>
              </select>
            </div>
          </div>

          <div className="catalog-result-row">
            <p className="result-count" aria-live="polite">Menampilkan {list.length} dari {products.length} produk</p>
            {(query || category !== 'Semua') && <button type="button" className="clear-filter" onClick={() => { setQuery(''); selectCategory('Semua') }}><X size={14}/> Hapus filter</button>}
          </div>

          {loading ? <div className="empty-state">Memuat katalog produk...</div> : error ? <div className="empty-state" role="alert">{error}</div> : (
            <div className="product-grid catalog-product-grid catalog-product-grid-reference">
              {list.map(p => (
                <article className="product-card catalog-product-card catalog-product-card-reference" key={p.id}>
                  <div className="product-image catalog-product-image catalog-product-image-reference">
                    <Link to={'/produk/' + p.id} className="catalog-image-link" aria-label={`Lihat ${p.name}`}>
                      {p.image ? <img src={p.image} alt={p.name} loading="lazy" onError={e => { e.currentTarget.style.display = 'none'; e.currentTarget.parentElement?.classList.add('has-image-error') }} /> : <span className="catalog-image-placeholder"><span className="catalog-placeholder-mark">S</span><small>SDESAIN PERCETAKAN</small><b>{p.name}</b><em>Foto produk segera tersedia</em></span>}
                    </Link>
                    {p.badge && <span className="product-badge">{p.badge}</span>}
                    <button type="button" className={`catalog-wishlist ${wishlist.includes(p.id) ? 'active' : ''}`} onClick={() => toggleWishlist(p.id)} aria-label={wishlist.includes(p.id) ? `Hapus ${p.name} dari favorit` : `Simpan ${p.name} ke favorit`} aria-pressed={wishlist.includes(p.id)}>
                      <Heart size={19} fill={wishlist.includes(p.id) ? 'currentColor' : 'none'}/>
                    </button>
                  </div>
                  <Link to={'/produk/' + p.id} className="product-info catalog-product-info catalog-product-info-reference">
                    <small>{p.category}</small>
                    <b>{p.name}</b>
                    <strong>{getProductPriceLabel(p)}</strong>
                    <span className="product-cta">Lihat detail produk <ArrowRight size={15}/></span>
                  </Link>
                </article>
              ))}
            </div>
          )}

          {!loading && !error && !list.length && <div className="empty-state" role="status">Produk tidak ditemukan. Ubah kata kunci atau kategori pencarian Anda.</div>}
          <p className="demo-disclaimer">Harga dan spesifikasi mengikuti data katalog SDESAIN. Produk dengan harga penawaran akan dikonfirmasi sebelum pesanan disetujui.</p>
        </section>
      </div>
    </div>
  )
}
