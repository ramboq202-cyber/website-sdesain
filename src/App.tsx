import { Route, Routes } from 'react-router-dom'
import { SiteLayout } from './components/SiteLayout'
import { Home } from './pages/Home'
import { Catalog } from './pages/Catalog'
import { ProductDetail } from './pages/Product'
import { Cart } from './pages/Cart'
import { ContentPage } from './pages/ContentPages'
import { Admin } from './pages/Admin'
import { Checkout } from './pages/Checkout'
import { NotFound } from './pages/NotFound'

export default function App() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/produk" element={<Catalog />} />
        <Route path="/produk/:id" element={<ProductDetail />} />
        <Route path="/keranjang" element={<Cart />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/wishlist" element={<ContentPage kind="wishlist" />} />
        {['portfolio', 'tentang-kami', 'blog', 'outlet', 'faq', 'kontak', 'custom', 'pembayaran', 'konfirmasi', 'lacak-pesanan', 'akun', 'ulasan-komplain'].map(path => (
          <Route key={path} path={'/' + path} element={<ContentPage kind={path} />} />
        ))}
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route path="/admin/*" element={<Admin />} />
    </Routes>
  )
}
