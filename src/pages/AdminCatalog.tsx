import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Pencil, Plus, RefreshCw, Save, Trash2, X } from 'lucide-react'
import { supabase } from '../lib/supabase'

type Category = { id: string; name: string; slug: string; description: string | null; is_active: boolean; sort_order: number }
type ProductRow = {
  id: string; name: string; slug: string; short_description: string | null; description: string | null
  pricing_type: 'fixed' | 'calculator' | 'quote'; availability: 'available' | 'unavailable' | 'coming_soon' | 'whatsapp_only'
  stock_type: 'unlimited' | 'limited' | 'made_to_order'; min_order_qty: number; starting_price: number | null
  cover_image_path: string | null; is_featured: boolean; is_published: boolean
}
type ProductForm = Omit<ProductRow, 'id' | 'cover_image_path'> & { id?: string; cover_image_path: string; category_id: string }
const emptyProduct: ProductForm = {
  name: '', slug: '', short_description: '', description: '', pricing_type: 'quote',
  availability: 'available', stock_type: 'made_to_order', min_order_qty: 1,
  starting_price: null, cover_image_path: '', is_featured: false, is_published: false, category_id: '',
}

function slugify(value: string) {
  return value.toLocaleLowerCase('id-ID').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export function AdminCatalog() {
  const [tab, setTab] = useState<'products' | 'categories'>('products')
  const [products, setProducts] = useState<ProductRow[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [productCategories, setProductCategories] = useState<Record<string, string>>({})
  const [form, setForm] = useState<ProductForm>(emptyProduct)
  const [optionsText, setOptionsText] = useState('')
  const [categoryName, setCategoryName] = useState('')
  const [categoryDescription, setCategoryDescription] = useState('')
  const [editingCategory, setEditingCategory] = useState<string | null>(null)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [videoFile, setVideoFile] = useState<File | null>(null)
  const [videoPath, setVideoPath] = useState<string | null>(null)
  const [variantImageFiles, setVariantImageFiles] = useState<Record<string, File[]>>({})
  const [variantImagePaths, setVariantImagePaths] = useState<Record<string, string[]>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!supabase) return
    setLoading(true); setError('')
    const [productResult, categoryResult, linksResult] = await Promise.all([
      supabase.from('products').select('id,name,slug,short_description,description,pricing_type,availability,stock_type,min_order_qty,starting_price,cover_image_path,is_featured,is_published').order('created_at', { ascending: false }),
      supabase.from('categories').select('id,name,slug,description,is_active,sort_order').order('sort_order').order('name'),
      supabase.from('product_categories').select('product_id,category_id'),
    ])
    if (productResult.error || categoryResult.error || linksResult.error) {
      setError('Data katalog belum dapat dimuat. Periksa koneksi dan kebijakan akses Supabase.')
    } else {
      setProducts((productResult.data || []) as ProductRow[])
      setCategories((categoryResult.data || []) as Category[])
      const mapping: Record<string, string> = {}
      for (const link of linksResult.data || []) mapping[link.product_id] = link.category_id
      setProductCategories(mapping)
    }
    setLoading(false)
  }, [])

  useEffect(() => { void load() }, [load])

  function editProduct(product: ProductRow) {
    setForm({ ...product, short_description: product.short_description || '', description: product.description || '', cover_image_path: product.cover_image_path || '', category_id: productCategories[product.id] || '' })
    setImageFile(null); setVideoFile(null); setVideoPath(null); setVariantImageFiles({}); setVariantImagePaths({}); setError(''); setNotice(''); setOptionsText('')
    if (supabase) void supabase.from('product_videos').select('storage_path').eq('product_id', product.id).eq('is_active', true).order('sort_order').limit(1).maybeSingle().then(({data}) => setVideoPath(data?.storage_path || null))
    if (supabase) {
      void supabase.from('product_options').select('id,name,sort_order').eq('product_id', product.id).order('sort_order').then(async ({ data, error: optionError }) => {
        if (optionError) { setError('Opsi produk gagal dimuat.'); return }
        const groups = data || []
        const ids = groups.map(group => group.id)
        if (!ids.length) return
        const { data: values, error: valueError } = await supabase!.from('product_option_values').select('option_id,label,price_delta,image_paths').in('option_id', ids).eq('is_active', true).order('sort_order')
        if (valueError) { setError('Nilai opsi produk gagal dimuat.'); return }
        const loadedPaths: Record<string, string[]> = {}
        for (const group of groups) {
          for (const value of (values || []).filter(item => item.option_id === group.id)) {
            loadedPaths[`${group.name}::${value.label}`] = Array.isArray(value.image_paths) ? value.image_paths : []
          }
        }
        setVariantImagePaths(loadedPaths)
        setOptionsText(groups.map(group => {
          const entries = (values || []).filter(value => value.option_id === group.id).map(value => Number(value.price_delta) ? value.label + ' | ' + Number(value.price_delta) : value.label)
          return group.name + ': ' + entries.join(', ')
        }).join('\n'))
      })
    }
    setTab('products')
    document.getElementById('admin-product-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  async function uploadImage(): Promise<string | null> {
    if (!imageFile || !supabase) return form.cover_image_path || null
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/avif']
    if (!allowed.includes(imageFile.type) || imageFile.size > 5 * 1024 * 1024) throw new Error('Foto harus JPG, PNG, WEBP, atau AVIF dengan ukuran maksimal 5 MB.')
    const ext = imageFile.name.split('.').pop()?.toLowerCase() || 'jpg'
    const path = `products/${crypto.randomUUID()}.${ext}`
    const { error: uploadError } = await supabase.storage.from('product-images').upload(path, imageFile, { upsert: false, contentType: imageFile.type })
    if (uploadError) throw uploadError
    return path
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase || saving) return
    if (!form.category_id) { setError('Pilih kategori produk terlebih dahulu.'); return }
    if (form.pricing_type === 'fixed' && (form.starting_price === null || form.starting_price < 0)) { setError('Harga produk tetap harus diisi dengan nilai yang valid.'); return }
    if (form.is_published && !imageFile && !form.cover_image_path) {
      const { data: galleryImages, error: galleryError } = form.id
        ? await supabase.from('product_images').select('storage_path').eq('product_id', form.id).limit(1)
        : { data: [], error: null }
      if (galleryError || !galleryImages?.length) { setError('Tambahkan foto utama produk sebelum mempublikasikannya.'); return }
    }
    setSaving(true); setError(''); setNotice('')
    try {
      const imagePath = await uploadImage()
      let savedVideoPath = videoPath
      if (videoFile) {
        if (!['video/mp4','video/webm','video/quicktime'].includes(videoFile.type) || videoFile.size > 50 * 1024 * 1024) throw new Error('Video harus MP4, WebM, atau MOV dengan ukuran maksimal 50 MB.')
        const ext = videoFile.name.split('.').pop()?.toLowerCase() || 'mp4'
        savedVideoPath = `products/${form.id || crypto.randomUUID()}/${crypto.randomUUID()}.${ext}`
        const { error: videoUploadError } = await supabase.storage.from('product-videos').upload(savedVideoPath, videoFile, { upsert: false, contentType: videoFile.type })
        if (videoUploadError) throw videoUploadError
      }
      const payload = {
        name: form.name.trim(), slug: slugify(form.slug || form.name),
        short_description: form.short_description || null, description: form.description || null,
        pricing_type: form.pricing_type, availability: form.availability, stock_type: form.stock_type,
        min_order_qty: Math.max(1, Math.floor(Number(form.min_order_qty) || 1)),
        starting_price: form.starting_price === null ? null : Number(form.starting_price),
        cover_image_path: imagePath, is_featured: form.is_featured, is_published: form.is_published,
      }
      let productId = form.id
      if (productId) {
        const { error: updateError } = await supabase.from('products').update(payload).eq('id', productId)
        if (updateError) throw updateError
      } else {
        const { data, error: insertError } = await supabase.from('products').insert(payload).select('id').single()
        if (insertError) throw insertError
        productId = data.id
      }
      const { error: deleteLinkError } = await supabase.from('product_categories').delete().eq('product_id', productId)
      if (deleteLinkError) throw deleteLinkError
      const { error: linkError } = await supabase.from('product_categories').insert({ product_id: productId, category_id: form.category_id })
      if (linkError) throw linkError
      if (savedVideoPath) {
        const { error: videoSaveError } = await supabase.from('product_videos').upsert({ product_id: productId, storage_path: savedVideoPath, title: form.name.trim(), sort_order: 0, is_active: true }, { onConflict: 'product_id' })
        if (videoSaveError) throw videoSaveError
      } else if (form.id) {
        const { error: videoDeleteError } = await supabase.from('product_videos').delete().eq('product_id', productId)
        if (videoDeleteError) throw videoDeleteError
      }
      if (optionsText.trim()) {
        const groups = optionsText.split('\n').map(line => line.trim()).filter(Boolean).map(line => {
          const splitAt = line.indexOf(':')
          if (splitAt < 1) throw new Error('Format opsi: Nama opsi: Nilai 1, Nilai 2 | tambahan harga')
          const name = line.slice(0, splitAt).trim()
          const values = line.slice(splitAt + 1).split(',').map(item => item.trim()).filter(Boolean).map(item => {
            const parts = item.split('|').map(part => part.trim())
            const priceDelta = parts[1] ? Number(parts[1]) : 0
            if (!parts[0] || !Number.isFinite(priceDelta)) throw new Error('Nilai opsi atau tambahan harga tidak valid.')
            return { label: parts[0], value: slugify(parts[0]), price_delta: priceDelta }
          })
          if (!name || !values.length) throw new Error('Setiap opsi wajib memiliki minimal satu nilai.')
          return { name, values }
        })
        const { data: oldGroups, error: oldError } = await supabase.from('product_options').select('id').eq('product_id', productId)
        if (oldError) throw oldError
        const oldIds = (oldGroups || []).map(group => group.id)
        if (oldIds.length) {
          const { error: valuesDeleteError } = await supabase.from('product_option_values').delete().in('option_id', oldIds)
          if (valuesDeleteError) throw valuesDeleteError
          const { error: groupsDeleteError } = await supabase.from('product_options').delete().in('id', oldIds)
          if (groupsDeleteError) throw groupsDeleteError
        }
        for (const [index, group] of groups.entries()) {
          const { data: created, error: createError } = await supabase.from('product_options').insert({ product_id: productId, name: group.name, option_type: 'select', is_required: true, sort_order: index }).select('id').single()
          if (createError) throw createError
          const valuesWithImages = await Promise.all(group.values.map(async (value, valueIndex) => {
            const imageKey = `${group.name}::${value.label}`
            const existingPaths = variantImagePaths[imageKey] || []
            const files = variantImageFiles[imageKey] || []
            const uploadedPaths: string[] = []
            for (const file of files) {
              const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/avif']
              if (!allowed.includes(file.type) || file.size > 5 * 1024 * 1024) throw new Error(`Foto varian ${value.label} harus JPG, PNG, WEBP, atau AVIF maksimal 5 MB.`)
              const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
              const path = `products/${productId}/variants/${crypto.randomUUID()}.${ext}`
              const { error: uploadError } = await supabase!.storage.from('product-images').upload(path, file, { upsert: false, contentType: file.type })
              if (uploadError) throw uploadError
              uploadedPaths.push(path)
            }
            return { option_id: created.id, ...value, sort_order: valueIndex, is_active: true, image_paths: [...existingPaths, ...uploadedPaths] }
          }))
          const { error: valueError } = await supabase.from('product_option_values').insert(valuesWithImages)
          if (valueError) throw valueError
        }
      }
      setForm(emptyProduct); setImageFile(null); setVideoFile(null); setVideoPath(null); setOptionsText(''); setVariantImageFiles({}); setVariantImagePaths({}); setVariantImageFiles({}); setVariantImagePaths({}); setNotice('Produk berhasil disimpan.')
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Produk gagal disimpan. Periksa kembali data dan izin database.')
    } finally { setSaving(false) }
  }

  async function deleteProduct(product: ProductRow) {
    if (!supabase || !window.confirm(`Hapus produk "${product.name}"? Tindakan ini tidak dapat dibatalkan.`)) return
    setError(''); setNotice('')
    const { error: deleteError } = await supabase.from('products').delete().eq('id', product.id)
    if (deleteError) setError('Produk gagal dihapus. Produk mungkin sudah digunakan pada transaksi.')
    else { setNotice('Produk berhasil dihapus.'); await load() }
  }

  async function saveCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase || !categoryName.trim()) return
    setSaving(true); setError(''); setNotice('')
    const payload = { name: categoryName.trim(), slug: slugify(categoryName), description: categoryDescription.trim() || null }
    const result = editingCategory
      ? await supabase.from('categories').update(payload).eq('id', editingCategory)
      : await supabase.from('categories').insert(payload)
    setSaving(false)
    if (result.error) setError('Kategori gagal disimpan. Pastikan nama atau slug tidak duplikat.')
    else { setCategoryName(''); setCategoryDescription(''); setEditingCategory(null); setNotice('Kategori berhasil disimpan.'); await load() }
  }

  async function toggleCategory(category: Category) {
    if (!supabase) return
    const { error: updateError } = await supabase.from('categories').update({ is_active: !category.is_active }).eq('id', category.id)
    if (updateError) setError('Status kategori gagal diperbarui.')
    else await load()
  }

  async function removeCategory(category: Category) {
    if (!supabase || !window.confirm(`Hapus kategori "${category.name}"? Produk yang terhubung dapat kehilangan kategorinya.`)) return
    const { error: deleteError } = await supabase.from('categories').delete().eq('id', category.id)
    if (deleteError) setError('Kategori gagal dihapus. Periksa apakah kategori masih digunakan.')
    else { setNotice('Kategori berhasil dihapus.'); await load() }
  }

  return <div className="admin-catalog">
    <div className="admin-catalog-head"><div><span className="eyebrow">KATALOG WEBSITE</span><h2>Produk & Kategori</h2><p>Kelola data katalog yang ditampilkan pada website.</p></div><button className="admin-secondary" type="button" onClick={() => void load()}><RefreshCw size={15}/> Muat ulang</button></div>
    <div className="admin-catalog-tabs"><button className={tab === 'products' ? 'active' : ''} onClick={() => setTab('products')}>Produk ({products.length})</button><button className={tab === 'categories' ? 'active' : ''} onClick={() => setTab('categories')}>Kategori ({categories.length})</button></div>
    {notice && <p className="admin-success" role="status">{notice}</p>}{error && <p className="admin-error" role="alert">{error}</p>}
    {tab === 'products' && <>
      <form id="admin-product-form" className="admin-editor" onSubmit={saveProduct}>
        <div className="admin-editor-title"><h3>{form.id ? 'Edit Produk' : 'Tambah Produk'}</h3>{form.id && <button type="button" className="admin-icon-button" onClick={() => { setForm(emptyProduct); setImageFile(null); setOptionsText(''); setVariantImageFiles({}); setVariantImagePaths({}) }} aria-label="Batal edit"><X size={16}/></button>}</div>
        <div className="admin-form-grid">
          <label>Nama produk<input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value, slug: form.id ? form.slug : slugify(e.target.value) })}/></label>
          <label>Slug URL<input required value={form.slug} onChange={e => setForm({ ...form, slug: slugify(e.target.value) })}/></label>
          <label>Kategori<select required value={form.category_id} onChange={e => setForm({ ...form, category_id: e.target.value })}><option value="">Pilih kategori</option>{categories.filter(c => c.is_active).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <label>Jenis harga<select value={form.pricing_type} onChange={e => setForm({ ...form, pricing_type: e.target.value as ProductForm['pricing_type'] })}><option value="quote">Perlu penawaran</option><option value="fixed">Harga tetap</option><option value="calculator">Kalkulator harga</option></select></label>
          <label>Harga awal (Rp)<input type="number" min="0" step="1" value={form.starting_price ?? ''} onChange={e => setForm({ ...form, starting_price: e.target.value === '' ? null : Number(e.target.value) })} placeholder="Kosongkan bila belum ditentukan"/></label>
          <label>Minimum pesanan<input type="number" min="1" step="1" required value={form.min_order_qty} onChange={e => setForm({ ...form, min_order_qty: Number(e.target.value) })}/></label>
          <label>Ketersediaan<select value={form.availability} onChange={e => setForm({ ...form, availability: e.target.value as ProductForm['availability'] })}><option value="available">Tersedia</option><option value="unavailable">Tidak tersedia</option><option value="coming_soon">Segera hadir</option><option value="whatsapp_only">Konsultasi WhatsApp</option></select></label>
          <label>Jenis stok<select value={form.stock_type} onChange={e => setForm({ ...form, stock_type: e.target.value as ProductForm['stock_type'] })}><option value="made_to_order">Dibuat sesuai pesanan</option><option value="unlimited">Tidak terbatas</option><option value="limited">Stok terbatas</option></select></label>
          <label className="admin-span-2">Deskripsi singkat<input value={form.short_description || ''} onChange={e => setForm({ ...form, short_description: e.target.value })}/></label>
          <label className="admin-span-2">Deskripsi lengkap<textarea rows={4} value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })}/></label>
          <label className="admin-span-2">Opsi / varian produk (satu opsi per baris)<textarea rows={4} value={optionsText} onChange={e => setOptionsText(e.target.value)} placeholder={'Ukuran: A4, A3 | 5000\nBahan: Vinyl, Chromo'} /><small>Format: Nama opsi: Nilai 1, Nilai 2 | tambahan harga. Setiap nilai akan memiliki area upload galeri foto sendiri di bawah. Jika diisi saat edit, opsi lama akan diganti.</small></label>
          {optionsText.split('\n').map(line => line.trim()).filter(Boolean).flatMap(line => {
            const splitAt = line.indexOf(':')
            if (splitAt < 1) return []
            const groupName = line.slice(0, splitAt).trim()
            return line.slice(splitAt + 1).split(',').map(item => item.trim()).filter(Boolean).map(item => {
              const valueName = item.split('|')[0].trim()
              const imageKey = `${groupName}::${valueName}`
              const existingCount = variantImagePaths[imageKey]?.length || 0
              const newCount = variantImageFiles[imageKey]?.length || 0
              return <div className="admin-span-2 variant-image-upload" key={imageKey}><label>Foto varian — {groupName}: {valueName}<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple onChange={e => setVariantImageFiles(current => ({ ...current, [imageKey]: Array.from(e.target.files || []) }))}/></label><small>{existingCount ? `${existingCount} foto tersimpan` : 'Belum ada foto varian'}{newCount ? ` · ${newCount} foto baru dipilih` : ''}. Pilih beberapa foto sekaligus.</small>{existingCount > 0 && <div className="variant-image-preview">{(variantImagePaths[imageKey] || []).map(path => <img key={path} src={supabase!.storage.from('product-images').getPublicUrl(path).data.publicUrl} alt={`Foto ${valueName}`} />)}</div>}</div>
            })
          })}
          <label className="admin-span-2">Foto utama produk (JPG, PNG, WEBP, AVIF; maks. 5 MB)<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={e => setImageFile(e.target.files?.[0] || null)}/>{imageFile && <small>Foto baru dipilih: {imageFile.name}</small>}{form.cover_image_path && !imageFile && <small>Foto utama sudah tersimpan.</small>}{form.cover_image_path && supabase && <img className="admin-cover-preview" src={supabase.storage.from('product-images').getPublicUrl(form.cover_image_path).data.publicUrl} alt="Pratinjau foto utama produk" />}</label>
          <label className="admin-span-2">Video produk (MP4, WebM, MOV; maks. 50 MB)<input type="file" accept="video/mp4,video/webm,video/quicktime" onChange={e => setVideoFile(e.target.files?.[0] || null)}/><small>{videoFile ? `Video baru: ${videoFile.name}` : videoPath ? 'Video produk sudah tersimpan. Pilih file baru untuk menggantinya.' : 'Belum ada video. Video bersifat opsional.'}</small></label>
          <label className="admin-check"><input type="checkbox" checked={form.is_featured} onChange={e => setForm({ ...form, is_featured: e.target.checked })}/> Tampilkan sebagai produk pilihan</label>
          <label className="admin-check"><input type="checkbox" checked={form.is_published} onChange={e => setForm({ ...form, is_published: e.target.checked })}/> Publikasikan produk</label>
        </div>
        <div className="admin-editor-actions"><button className="btn btn-primary" type="submit" disabled={saving || loading}><Save size={15}/>{saving ? 'Menyimpan...' : 'Simpan Produk'}</button><button type="button" className="admin-secondary" onClick={() => { setForm(emptyProduct); setImageFile(null); setOptionsText(''); setVariantImageFiles({}); setVariantImagePaths({}) }}>Kosongkan Form</button></div>
      </form>
      <div className="admin-data-table"><h3>Daftar Produk</h3>{loading ? <p>Memuat data produk...</p> : products.length === 0 ? <p>Belum ada produk di database. Tambahkan produk pertama melalui formulir di atas.</p> : <div className="admin-table-scroll"><table><thead><tr><th>Produk</th><th>Harga</th><th>Status</th><th>Aksi</th></tr></thead><tbody>{products.map(product => <tr key={product.id}><td><b>{product.name}</b><small>{categories.find(c => c.id === productCategories[product.id])?.name || 'Belum berkategori'}</small></td><td>{product.starting_price === null ? 'Perlu penawaran' : new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(product.starting_price)}</td><td><span className={product.is_published ? 'admin-pill published' : 'admin-pill'}>{product.is_published ? 'Dipublikasikan' : 'Draft'}</span></td><td><button className="admin-icon-button" onClick={() => editProduct(product)} aria-label={`Edit ${product.name}`}><Pencil size={15}/></button><button className="admin-icon-button danger" onClick={() => void deleteProduct(product)} aria-label={`Hapus ${product.name}`}><Trash2 size={15}/></button></td></tr>)}</tbody></table></div>}</div>
    </>}
    {tab === 'categories' && <>
      <form className="admin-editor" onSubmit={saveCategory}><div className="admin-editor-title"><h3>{editingCategory ? 'Edit Kategori' : 'Tambah Kategori'}</h3>{editingCategory && <button type="button" className="admin-icon-button" onClick={() => { setEditingCategory(null); setCategoryName(''); setCategoryDescription('') }} aria-label="Batal edit kategori"><X size={16}/></button>}</div><div className="admin-form-grid"><label>Nama kategori<input required value={categoryName} onChange={e => setCategoryName(e.target.value)}/></label><label>Deskripsi<input value={categoryDescription} onChange={e => setCategoryDescription(e.target.value)}/></label></div><div className="admin-editor-actions"><button className="btn btn-primary" type="submit" disabled={saving}><Plus size={15}/>{saving ? 'Menyimpan...' : 'Simpan Kategori'}</button></div></form>
      <div className="admin-data-table"><h3>Daftar Kategori</h3>{loading ? <p>Memuat kategori...</p> : categories.length === 0 ? <p>Belum ada kategori. Tambahkan kategori terlebih dahulu.</p> : <div className="admin-table-scroll"><table><thead><tr><th>Nama</th><th>Status</th><th>Aksi</th></tr></thead><tbody>{categories.map(category => <tr key={category.id}><td><b>{category.name}</b><small>{category.slug}</small></td><td><span className={category.is_active ? 'admin-pill published' : 'admin-pill'}>{category.is_active ? 'Aktif' : 'Nonaktif'}</span></td><td><button className="admin-icon-button" onClick={() => { setEditingCategory(category.id); setCategoryName(category.name); setCategoryDescription(category.description || '') }} aria-label={`Edit ${category.name}`}><Pencil size={15}/></button><button className="admin-icon-button" onClick={() => void toggleCategory(category)}>{category.is_active ? 'Nonaktifkan' : 'Aktifkan'}</button><button className="admin-icon-button danger" onClick={() => void removeCategory(category)} aria-label={`Hapus ${category.name}`}><Trash2 size={15}/></button></td></tr>)}</tbody></table></div>}</div>
    </>}
  </div>
}
