import { useEffect, useMemo, useState } from 'react'
import { Search, SlidersHorizontal, ArrowUpDown, ArrowRight, X, Calculator } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { getProductPriceLabel } from '../data'
import { useCatalog } from '../lib/catalog'
import { usePageSeo } from '../lib/seo'
import { useSiteSettings } from '../lib/settings'

type SortMode = 'Urutan awal' | 'Nama A-Z' | 'Harga Terendah' | 'Harga Tertinggi'

export function Catalog() {
  const { settings } = useSiteSettings()
  const { products, categories, loading, error } = useCatalog()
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
    <div className="page-wrap wrap">
      <div className="page-banner">
        <span className="eyebrow">KOLEKSI SDESAIN</span>
        <h1>Katalog Produk</h1>
        <p>Jelajahi pilihan produk cetak dan temukan opsi yang sesuai dengan kebutuhan bisnis atau event Anda.</p>
      </div>
      <div className="catalog-layout">
        <aside className="catalog-sidebar" aria-label="Filter kategori">
          <h3><SlidersHorizontal size={17} /> Kategori Produk</h3>
          <button
            type="button"
            className={category === 'Semua' ? 'selected' : ''}
            aria-pressed={category === 'Semua'}
            onClick={() => selectCategory('Semua')}
          >
            Semua Produk <span>{products.length}</span>
          </button>
          {categories.map(c => (
            <button
              type="button"
              key={c.name}
              className={category === c.name ? 'selected' : ''}
              aria-pressed={category === c.name}
              onClick={() => selectCategory(c.name)}
            >
              {c.name}
              <span>{products.filter(p => p.category === c.name).length}</span>
            </button>
          ))}
          <Link to="/custom" className="sidebar-calc-cta">
            <Calculator size={16} />
            <div>
              <b>Cetak Ukuran Custom?</b>
              <small>Buka kalkulator stiker &amp; banner</small>
            </div>
          </Link>
        </aside>
        <section className="catalog-content" aria-label="Daftar produk">
          <div className="catalog-toolbar">
            <label htmlFor="catalog-search">
              <Search aria-hidden="true" />
              <span className="visually-hidden">Cari produk</span>
              <input
                id="catalog-search"
                type="search"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Cari nama, kategori, atau deskripsi produk..."
              />
            </label>
            <div>
              <ArrowUpDown size={16} aria-hidden="true" />
              <label className="sort-label" htmlFor="catalog-sort">Urutkan</label>
              <select id="catalog-sort" value={sort} onChange={e => setSort(e.target.value as SortMode)}>
                <option>Urutan awal</option>
                <option>Nama A-Z</option>
                <option>Harga Terendah</option>
                <option>Harga Tertinggi</option>
              </select>
            </div>
          </div>
          <div className="catalog-result-row">
            <p className="result-count" aria-live="polite">
              Menampilkan {list.length} dari {products.length} produk
            </p>
            {(query || category !== 'Semua') && (
              <button
                type="button"
                className="clear-filter"
                onClick={() => { setQuery(''); selectCategory('Semua') }}
              >
                <X size={14} /> Hapus filter
              </button>
            )}
          </div>
          {loading ? (
            <div className="empty-state">Memuat katalog produk...</div>
          ) : error ? (
            <div className="empty-state" role="alert">{error}</div>
          ) : (
            <div className="product-grid">
              {list.map(p => (
                <Link to={'/produk/' + p.id} className="product-card" key={p.id}>
                  <div className="product-image">
                    <img src={p.image} alt={p.name} loading="lazy" />
                    {p.badge && <span className="product-badge">{p.badge}</span>}
                  </div>
                  <div className="product-info">
                    <small>{p.category}</small>
                    <b>{p.name}</b>
                    <strong>{getProductPriceLabel(p)}</strong>
                    <span className="product-cta">Lihat Detail <ArrowRight size={13} /></span>
                  </div>
                </Link>
              ))}
            </div>
          )}
          {!loading && !error && !list.length && (
            <div className="empty-state" role="status">
              Produk tidak ditemukan. Ubah kata kunci atau kategori pencarian Anda.
            </div>
          )}
          <p className="demo-disclaimer">
            Harga dan spesifikasi ditampilkan sesuai data katalog SDESAIN. Produk dengan harga penawaran akan dikonfirmasi sebelum pesanan disetujui.
          </p>
        </section>
      </div>
    </div>
  )
}
