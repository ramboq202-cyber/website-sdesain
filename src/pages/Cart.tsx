import { Link } from 'react-router-dom'
import { Minus, Plus, Trash2, ArrowRight, ShoppingBag } from 'lucide-react'
import { useShop } from '../store'
import { calculateIndicativeLineTotal, formatRupiah } from '../data'

export function Cart(){
 const {cart,removeFromCart,updateQuantity,cartTotal}=useShop()
 const hasQuote = cart.some(item => item.product.priceKnown === false)
 return <div className="wrap page-wrap">
  <div className="page-banner compact"><span className="eyebrow">PESANAN ANDA</span><h1>Keranjang Belanja</h1><p>Periksa kembali produk, varian, dan jumlah pesanan Anda.</p></div>
  {!cart.length?<div className="empty-cart"><ShoppingBag size={42}/><h2>Keranjang masih kosong</h2><p>Yuk, temukan produk cetak yang Anda butuhkan.</p><Link className="btn btn-primary" to="/produk">Jelajahi Produk</Link></div>:
   <div className="cart-layout">
    <div className="cart-list">{cart.map(item=><article className="cart-row" key={item.key}>
     <img src={item.product.image} alt={item.product.name}/>
     <div className="cart-row-info"><b>{item.product.name}</b><small>{Object.entries(item.variant).map(([k,v])=>k+': '+v).join(' · ')}</small><span>{item.product.priceKnown === false ? 'Harga perlu dikonfirmasi' : `${formatRupiah(item.product.price)} / ${item.product.unit}`}</span><strong>{item.product.priceKnown === false ? 'Menunggu penawaran' : formatRupiah(calculateIndicativeLineTotal(item.product,item.quantity,item.variant))} <small>estimasi baris</small></strong></div>
     <div className="cart-quantity"><span className="cart-quantity-label">Jumlah ({item.product.quantityUnit})</span><div className="quantity-stepper"><button type="button" onClick={()=>updateQuantity(item.key,item.quantity-1)} aria-label={`Kurangi ${item.product.name}`}><Minus size={14}/></button><span aria-live="polite">{item.quantity}</span><button type="button" onClick={()=>updateQuantity(item.key,item.quantity+1)} aria-label={`Tambah ${item.product.name}`}><Plus size={14}/></button></div><small>Minimum {item.product.minOrder} {item.product.quantityUnit}</small></div>
     <button type="button" className="remove-button" onClick={()=>removeFromCart(item.key)} aria-label={`Hapus ${item.product.name}`}><Trash2/></button>
    </article>)}</div>
    <aside className="summary-card"><h3>Ringkasan Pesanan</h3><div><span>Subtotal estimasi</span><b>{hasQuote ? 'Menunggu penawaran' : formatRupiah(cartTotal)}</b></div><div><span>Ongkos kirim</span><span>Dihitung kemudian</span></div><hr/><div className="summary-total"><span>Total sementara</span><b>{hasQuote ? 'Menunggu penawaran' : formatRupiah(cartTotal)}</b></div><p>{hasQuote ? 'Sebagian produk memerlukan penawaran. Total akhir belum dapat dihitung.' : 'Subtotal dihitung dari harga katalog. Harga final, spesifikasi, dan ongkos kirim tetap dikonfirmasi SDESAIN.'}</p><Link to="/checkout" className="btn btn-primary full">Lanjut ke Checkout <ArrowRight size={16}/></Link><small className="checkout-disabled-note">Permintaan akan diteruskan ke WhatsApp SDESAIN untuk konfirmasi harga final, ketersediaan, dan ongkir.</small></aside>
   </div>}
 </div>
}
