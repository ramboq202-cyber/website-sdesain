import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Admin } from '../src/pages/Admin'

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  onAuthStateChange: vi.fn(),
  signInWithPassword: vi.fn(),
  signOut: vi.fn(),
  from: vi.fn(),
  maybeSingle: vi.fn(),
}))

vi.mock('../src/lib/supabase', () => ({
  isSupabaseConfigured: true,
  supabase: {
    auth: {
      getUser: mocks.getUser,
      onAuthStateChange: mocks.onAuthStateChange,
      signInWithPassword: mocks.signInWithPassword,
      signOut: mocks.signOut,
    },
    from: mocks.from,
  },
}))

describe('Admin authentication gate', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.onAuthStateChange.mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } })
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: null })
    mocks.from.mockImplementation((table: string) => {
      if (table === 'admin_users') {
        return { select: () => ({ eq: () => ({ maybeSingle: mocks.maybeSingle }) }) }
      }
      if (table === 'orders') {
        return {
          select: () => ({
            order: () => ({
              range: () => Promise.resolve({ data: [], error: null }),
            }),
          }),
        }
      }
      return { select: () => Promise.resolve({ count: 0, data: [], error: null }) }
    })
    mocks.maybeSingle.mockResolvedValue({ data: null, error: null })
  })

  it('shows the sign-in form when there is no authenticated user', async () => {
    render(<MemoryRouter><Admin /></MemoryRouter>)
    expect(await screen.findByRole('heading', { name: /masuk admin/i })).toBeTruthy()
    expect(screen.getByLabelText(/email admin/i)).toBeTruthy()
    expect(screen.getByLabelText(/kata sandi/i)).toBeTruthy()
  })

  it('reports invalid credentials without exposing technical details', async () => {
    mocks.signInWithPassword.mockResolvedValue({ error: new Error('Invalid login credentials') })
    render(<MemoryRouter><Admin /></MemoryRouter>)
    fireEvent.change(await screen.findByLabelText(/email admin/i), { target: { value: 'owner@example.com' } })
    fireEvent.change(screen.getByLabelText(/kata sandi/i), { target: { value: 'wrong-password' } })
    fireEvent.click(screen.getByRole('button', { name: /masuk ke dashboard/i }))
    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(screen.getByRole('alert').textContent).toMatch(/email atau kata sandi tidak sesuai/i)
  })

  it('does not grant dashboard access to a signed-in non-admin', async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: 'customer-id', email: 'customer@example.com' } }, error: null })
    mocks.maybeSingle.mockResolvedValue({ data: null, error: null })
    render(<MemoryRouter><Admin /></MemoryRouter>)
    expect(await screen.findByText(/akun ini tidak memiliki hak akses admin/i)).toBeTruthy()
    expect(screen.queryByRole('heading', { name: /dashboard admin/i })).toBeNull()
  })

  it('denies an active account with an unrecognized role', async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: 'staff-id', email: 'staff@example.com' } }, error: null })
    mocks.maybeSingle.mockResolvedValue({ data: { role: 'customer', is_active: true }, error: null })
    render(<MemoryRouter><Admin /></MemoryRouter>)
    expect(await screen.findByText(/akun ini tidak memiliki hak akses admin/i)).toBeTruthy()
    expect(screen.queryByRole('heading', { name: /dashboard admin/i })).toBeNull()
  })

  it('shows the dashboard only for an active admin record', async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: 'owner-id', email: 'owner@example.com' } }, error: null })
    mocks.maybeSingle.mockResolvedValue({ data: { role: 'owner', is_active: true }, error: null })
    render(<MemoryRouter><Admin /></MemoryRouter>)
    expect(await screen.findByRole('heading', { name: /dashboard admin/i })).toBeTruthy()
    expect(screen.getAllByText(/owner/i).length).toBeGreaterThan(0)
  })
})
