import { useEffect, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { Heart, ShoppingCart, CheckCircle2, ChevronRight } from 'lucide-react'
import { calculateIndicativeLineTotal, formatRupiah, getProductPriceLabel, isProductOrderable } from '../data'
import { useCatalog } from '../lib/catalog'
import { useShop } from '../store'

export function ProductDetail(){
 const {id}=useParams()
 const { products, loading, error } = useCatalog()
 const p=products.find(x=>x.id===id)
 const {addToCart,toggleWishlist,wishlist}=useShop()
 const nav=useNavigate()
 const [quantity,setQuantity]=useState(p?.minOrder||1)
 const [variant,setVariant]=useState<Record<string,string>>({})
 useEffect(() => { if (p) setQuantity(p.minOrder) }, [p?.id])
 if(loading)return <div className="wrap page-wrap"><div className="empty-state">Memuat detail produk...</div></div>
 if(!p)return <div className="wrap page-wrap"><div className="empty-state" role="status"><h1>{error ? 'Katalog belum tersedia' : 'Produk tidak ditemukan'}</h1><p>{error || 'Produk mungkin sudah tidak tersedia atau alamat halaman tidak tepat.'}</p><Link className="btn btn-primary" to="/produk">Kembali ke katalog</Link></div></div>
 const selected=Object.fromEntries(p.options.map(o=>[o.label,variant[o.label]||o.values[0]]))
 const estimatedTotal = calculateIndicativeLineTotal(p, quantity, selected)
 return <div className="wrap page-wrap">
  <nav className="breadcrumbs" aria-label="Breadcrumb"><Link to="/">Beranda</Link><ChevronRight size={14}/><Link to="/produk">Produk</Link><ChevronRight size={14}/><span aria-current="page">{p.name}</span></nav>
  <div className="detail-layout">
   <div className="detail-media-column"><div className="detail-image"><img src={p.image} alt={`Contoh visual ${p.name}`} /><span className="image-caption">Gambar ilustrasi produk</span></div><p className="demo-disclaimer">Foto dan detail merupakan referensi contoh. Hasil akhir mengikuti spesifikasi pesanan yang dikonfirmasi.</p></div>
   <div className="detail-info"><span className="eyebrow">{p.category}</span><h1>{p.name}</h1><p>{p.description}</p><strong className="detail-price">{getProductPriceLabel(p)}</strong>
    {p.priceKnown !== false && <p className="selected-price-estimate">Estimasi untuk {quantity} {p.quantityUnit}: <b>{formatRupiah(estimatedTotal)}</b>{p.options.some(o => Object.values(o.priceDeltas || {}).some(value => value !== 0)) ? ' (termasuk penyesuaian opsi)' : ''}</p>}
    <div className="variant-fields">{p.options.map(o=><label key={o.label}>{o.label}<select value={selected[o.label]} onChange={e=>setVariant(v=>({...v,[o.label]:e.target.value}))}>{o.values.map(v=><option key={v} value={v}>{v}</option>)}</select></label>)}</div>
    <label className="quantity-field">Jumlah (minimum {p.minOrder} {p.quantityUnit})<input type="number" min={p.minOrder} step="1" value={quantity} onChange={e=>setQuantity(Math.max(p.minOrder,Math.floor(Number(e.target.value)||p.minOrder)))} /></label>
    <div className="detail-actions">{isProductOrderable(p) ? <button type="button" className="btn btn-primary" onClick={()=>{addToCart(p,quantity,selected);nav('/keranjang')}}><ShoppingCart size={17}/> Tambah ke Keranjang</button> : <button type="button" className="btn btn-primary" disabled>{p.availability === 'coming_soon' ? 'Segera Hadir' : p.availability === 'whatsapp_only' ? 'Perlu Konsultasi' : 'Tidak Tersedia'}</button>}<button type="button" className="icon-button" onClick={()=>toggleWishlist(p.id)} aria-label={wishlist.includes(p.id)?'Hapus dari wishlist':'Simpan ke wishlist'} aria-pressed={wishlist.includes(p.id)}><Heart fill={wishlist.includes(p.id)?'currentColor':'none'}/></button></div>
    <div className="safe-note"><CheckCircle2/> Keranjang saat ini menyimpan pilihan di perangkat ini. Harga dan detail akhir perlu dikonfirmasi sebelum transaksi.</div>
   </div>
  </div>
 </div>
}
