import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Home } from '../src/pages/Home'
import { Catalog } from '../src/pages/Catalog'
import { ProductDetail } from '../src/pages/Product'
import { Cart } from '../src/pages/Cart'
import { ShopProvider } from '../src/store'
import App from '../src/App'
import { Header } from '../src/components/Header'

vi.mock('../src/lib/supabase', () => ({
  isSupabaseConfigured: false,
  supabase: null,
}))

describe('SDESAIN storefront', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('shows the home hero and working catalog navigation', () => {
    render(<MemoryRouter><Home /></MemoryRouter>)

    expect(screen.getAllByRole('link', { name: /start your order/i })[0].getAttribute('href')).toBe('/produk')
    expect(screen.getByRole('heading', { name: /kategori produk/i })).toBeTruthy()
    expect(screen.getByText(/harga dan spesifikasi mengikuti data katalog sdesain/i)).toBeTruthy()
  })

  it('filters catalog by category and search text', () => {
    render(<MemoryRouter><Catalog /></MemoryRouter>)

    fireEvent.click(screen.getByRole('button', { name: /stiker & label/i }))
    const search = screen.getByRole('searchbox', { name: /cari produk/i })
    fireEvent.change(search, { target: { value: 'die cut' } })

    expect(screen.getByText('Stiker Die Cut Custom')).toBeTruthy()
    expect(screen.queryByText('Box Kemasan Custom')).toBeNull()
    expect(screen.getByText(/menampilkan 1 dari 7 produk/i)).toBeTruthy()
  })

  it('shows an empty state when the search has no matches', () => {
    render(<MemoryRouter><Catalog /></MemoryRouter>)
    fireEvent.change(screen.getByRole('searchbox', { name: /cari produk/i }), { target: { value: 'produk-yang-tidak-ada' } })

    expect(screen.getByRole('status').textContent).toMatch(/produk tidak ditemukan/i)
  })

  it('stores the selected product variant and quantity in the cart', () => {
    render(
      <MemoryRouter initialEntries={['/produk/stiker-diecut']}>
        <ShopProvider><Routes><Route path="/produk/:id" element={<ProductDetail />} /></Routes></ShopProvider>
      </MemoryRouter>,
    )

    fireEvent.change(screen.getByLabelText('Bahan'), { target: { value: 'Vinyl Anti Air' } })
    fireEvent.change(screen.getByLabelText(/jumlah/i), { target: { value: '150' } })
    fireEvent.click(screen.getByRole('button', { name: /tambah ke keranjang/i }))

    const cart = JSON.parse(localStorage.getItem('sdesain-cart') || '[]')
    expect(cart).toHaveLength(1)
    expect(cart[0].quantity).toBe(150)
    expect(cart[0].variant.Bahan).toBe('Vinyl Anti Air')
  })

  it('keeps a cart item at its minimum order quantity when decrementing', async () => {
    const { products } = await import('../src/data')
    const sticker = { ...products.find(product => product.id === 'stiker-diecut')! }
    localStorage.setItem('sdesain-cart', JSON.stringify([{ key: 'stiker-diecut-Vinyl', product: sticker, quantity: 100, variant: { Bahan: 'Vinyl' } }]))
    render(<MemoryRouter><ShopProvider><Cart /></ShopProvider></MemoryRouter>)
    fireEvent.click(screen.getByRole('button', { name: /kurangi/i }))
    const cart = JSON.parse(localStorage.getItem('sdesain-cart') || '[]')
    expect(cart[0].quantity).toBe(100)
  })

  it('counts cart lines rather than the number of pieces in the header badge', async () => {
    const { products } = await import('../src/data')
    localStorage.setItem('sdesain-cart', JSON.stringify([{ key: 'sticker', product: products[0], quantity: 100, variant: { Bahan: 'Vinyl' } }]))
    render(<MemoryRouter><ShopProvider><Header /></ShopProvider></MemoryRouter>)
    expect(screen.getByRole('link', { name: /keranjang, 1 item/i })).toBeTruthy()
  })

  it('shows a helpful page for an unknown route', async () => {
    render(<MemoryRouter initialEntries={['/alamat-tidak-ada']}><ShopProvider><App /></ShopProvider></MemoryRouter>)
    expect(await screen.findByRole('heading', { name: /halaman tidak ditemukan/i })).toBeTruthy()
    expect(screen.getByRole('link', { name: /lihat katalog/i }).getAttribute('href')).toBe('/produk')
  })

  it('does not present an unknown product as valid content', () => {
    render(
      <MemoryRouter initialEntries={['/produk/produk-tidak-ada']}>
        <ShopProvider><Routes><Route path="/produk/:id" element={<ProductDetail />} /></Routes></ShopProvider>
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { name: /produk tidak ditemukan/i })).toBeTruthy()
    expect(screen.getByRole('link', { name: /kembali ke katalog/i }).getAttribute('href')).toBe('/produk')
  })
})
