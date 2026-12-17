import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { Home } from '../src/pages/Home'
import { Catalog } from '../src/pages/Catalog'
import { ProductDetail } from '../src/pages/Product'
import { ShopProvider } from '../src/store'
import App from '../src/App'

describe('SDESAIN storefront', () => {
  it('shows the home hero and working catalog navigation', () => {
    render(<MemoryRouter><Home /></MemoryRouter>)

    expect(screen.getByRole('heading', { name: /buat brand lebih berkesan/i })).toBeTruthy()
    expect(screen.getByRole('link', { name: /jelajahi katalog/i }).getAttribute('href')).toBe('/produk')
    expect(screen.getByRole('heading', { name: /kategori produk/i })).toBeTruthy()
    expect(screen.getByText(/data contoh untuk referensi/i)).toBeTruthy()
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

  it('shows a helpful page for an unknown route', () => {
    render(<MemoryRouter initialEntries={['/alamat-tidak-ada']}><ShopProvider><App /></ShopProvider></MemoryRouter>)
    expect(screen.getByRole('heading', { name: /halaman tidak ditemukan/i })).toBeTruthy()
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
