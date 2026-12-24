import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { SiteLayout } from './components/SiteLayout'
import { Home } from './pages/Home'
import { Catalog } from './pages/Catalog'
import { ProductDetail } from './pages/Product'
import { Cart } from './pages/Cart'
import { NotFound } from './pages/NotFound'

const CustomCalculator = lazy(() => import('./pages/CustomCalculator').then(m => ({ default: m.CustomCalculator })))
const Checkout = lazy(() => import('./pages/Checkout').then(m => ({ default: m.Checkout })))
const OrderTracking = lazy(() => import('./pages/OrderTracking').then(m => ({ default: m.OrderTracking })))
const CustomerAccount = lazy(() => import('./pages/CustomerAccount').then(m => ({ default: m.CustomerAccount })))
const ContentPage = lazy(() => import('./pages/ContentPages').then(m => ({ default: m.ContentPage })))
const Admin = lazy(() => import('./pages/Admin').then(m => ({ default: m.Admin })))
const ResetPassword = lazy(() => import('./pages/ResetPassword').then(m => ({ default: m.ResetPassword })))

function PageFallback() {
  return <div className="wrap page-wrap"><div className="empty-state">Memuat halaman...</div></div>
}

export default function App() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route element={<SiteLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/produk" element={<Catalog />} />
          <Route path="/produk/:id" element={<ProductDetail />} />
          <Route path="/custom" element={<CustomCalculator />} />
          <Route path="/keranjang" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/lacak-pesanan" element={<OrderTracking />} />
          <Route path="/akun" element={<CustomerAccount />} />
          <Route path="/wishlist" element={<ContentPage kind="wishlist" />} />
          <Route path="/blog/:slug" element={<ContentPage kind="blog" />} />
          {[
            'portfolio', 'tentang-kami', 'blog', 'outlet', 'faq', 'kontak',
            'pembayaran', 'konfirmasi', 'ulasan-komplain', 'privasi', 'syarat-ketentuan',
          ].map(path => (
            <Route key={path} path={'/' + path} element={<ContentPage kind={path} />} />
          ))}
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route path="/admin/*" element={<Admin />} />
      </Routes>
    </Suspense>
  )
}
