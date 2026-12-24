import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Plus, RefreshCw, Save, Trash2 } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import {
  defaultSiteSettings, invalidateSettingsCache,
  type AnnouncementConfig, type ContactConfig, type HomepageConfig,
  type NavigationConfig, type SeoConfig, type SiteGeneralConfig,
} from '../../lib/settings'

type CmsTab = 'settings' | 'homepage' | 'blog' | 'portfolio' | 'faq' | 'reviews' | 'outlets'
type BlogRow = { id: string; title: string; slug: string; excerpt: string | null; status: string; published_at: string | null; category_id: string | null }
type PortfolioRow = { id: string; title: string; slug: string; description: string | null; is_published: boolean; images: string[] }
type FaqRow = { id: string; category: string; question: string; answer: string; sort_order: number; is_published: boolean }
type ReviewRow = { id: string; rating: number; review_text: string | null; admin_reply: string | null; is_visible: boolean }
type OutletRow = { id: string; name: string; address: string; phone: string | null; is_active: boolean }

function slugify(value: string) {
  return value.toLocaleLowerCase('id-ID').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export function AdminCms() {
  const [tab, setTab] = useState<CmsTab>('settings')
  const [announcement, setAnnouncement] = useState<AnnouncementConfig>(defaultSiteSettings.announcement_bar)
  const [contact, setContact] = useState<ContactConfig>(defaultSiteSettings.contact_public)
  const [general, setGeneral] = useState<SiteGeneralConfig>(defaultSiteSettings.site_general)
  const [seo, setSeo] = useState<SeoConfig>(defaultSiteSettings.seo_config)
  const [nav, setNav] = useState<NavigationConfig>(defaultSiteSettings.navigation_config)
  const [homepage, setHomepage] = useState<HomepageConfig>(defaultSiteSettings.homepage_config)
  const [blogs, setBlogs] = useState<BlogRow[]>([])
  const [portfolio, setPortfolio] = useState<PortfolioRow[]>([])
  const [faqs, setFaqs] = useState<FaqRow[]>([])
  const [reviews, setReviews] = useState<ReviewRow[]>([])
  const [outlets, setOutlets] = useState<OutletRow[]>([])

  // Create forms
  const [blogTitle, setBlogTitle] = useState('')
  const [blogExcerpt, setBlogExcerpt] = useState('')
  const [blogBody, setBlogBody] = useState('')
  const [blogCover, setBlogCover] = useState('')
  const [portTitle, setPortTitle] = useState('')
  const [portDesc, setPortDesc] = useState('')
  const [portImage, setPortImage] = useState('')
  const [faqCat, setFaqCat] = useState('Pemesanan')
  const [faqQ, setFaqQ] = useState('')
  const [faqA, setFaqA] = useState('')
  const [outletName, setOutletName] = useState('')
  const [outletAddr, setOutletAddr] = useState('')
  const [outletPhone, setOutletPhone] = useState('')

  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    if (!supabase) return
    setError('')
    const [sRes, bRes, pRes, fRes, rRes, oRes] = await Promise.all([
      supabase.from('system_settings').select('key,value').in('key', ['announcement_bar', 'contact_public', 'site_general', 'seo_config', 'navigation_config', 'homepage_config']),
      supabase.from('blog_posts').select('id,title,slug,excerpt,status,published_at,category_id').order('created_at', { ascending: false }),
      supabase.from('portfolio_projects').select('id,title,slug,description,is_published,images').order('created_at', { ascending: false }),
      supabase.from('faqs').select('id,category,question,answer,sort_order,is_published').order('sort_order'),
      supabase.from('reviews').select('id,rating,review_text,admin_reply,is_visible').order('created_at', { ascending: false }),
      supabase.from('outlets').select('id,name,address,phone,is_active').order('created_at', { ascending: false }),
    ])
    for (const row of sRes.data || []) {
      if (row.key === 'announcement_bar') setAnnouncement({ ...defaultSiteSettings.announcement_bar, ...(row.value as object) })
      if (row.key === 'contact_public') setContact({ ...defaultSiteSettings.contact_public, ...(row.value as object) })
      if (row.key === 'site_general') setGeneral({ ...defaultSiteSettings.site_general, ...(row.value as object) })
      if (row.key === 'seo_config') setSeo({ ...defaultSiteSettings.seo_config, ...(row.value as object) })
      if (row.key === 'navigation_config') setNav({ ...defaultSiteSettings.navigation_config, ...(row.value as object) })
      if (row.key === 'homepage_config') setHomepage({ ...defaultSiteSettings.homepage_config, ...(row.value as object) })
    }
    setBlogs((bRes.data || []) as BlogRow[])
    setPortfolio((pRes.data || []) as PortfolioRow[])
    setFaqs((fRes.data || []) as FaqRow[])
    setReviews((rRes.data || []) as ReviewRow[])
    setOutlets((oRes.data || []) as OutletRow[])
  }, [])

  useEffect(() => { void load() }, [load])

  async function saveSetting(key: string, value: unknown, label: string) {
    if (!supabase || saving) return
    setSaving(true); setError(''); setNotice('')
    const { error: err } = await supabase.from('system_settings').upsert({ key, value, updated_at: new Date().toISOString() })
    setSaving(false)
    if (err) setError(`Gagal menyimpan ${label}.`)
    else { invalidateSettingsCache(); setNotice(`${label} berhasil disimpan.`) }
  }

  async function addBlog(e: FormEvent) {
    e.preventDefault()
    if (!supabase || !blogTitle.trim()) return
    const { error: err } = await supabase.from('blog_posts').insert({
      title: blogTitle.trim(),
      slug: `${slugify(blogTitle)}-${Date.now().toString().slice(-4)}`,
      excerpt: blogExcerpt.trim() || null,
      body: { text: blogBody.trim() },
      cover_image_path: blogCover.trim() || null,
      status: 'published',
      published_at: new Date().toISOString(),
    })
    if (err) setError('Artikel gagal ditambahkan.')
    else { setBlogTitle(''); setBlogExcerpt(''); setBlogBody(''); setBlogCover(''); setNotice('Artikel diterbitkan.'); await load() }
  }

  async function addPortfolio(e: FormEvent) {
    e.preventDefault()
    if (!supabase || !portTitle.trim()) return
    const { error: err } = await supabase.from('portfolio_projects').insert({
      title: portTitle.trim(),
      slug: `${slugify(portTitle)}-${Date.now().toString().slice(-4)}`,
      description: portDesc.trim() || null,
      images: portImage.trim() ? [portImage.trim()] : [],
      is_published: true,
    })
    if (err) setError('Portfolio gagal ditambahkan.')
    else { setPortTitle(''); setPortDesc(''); setPortImage(''); setNotice('Portfolio ditambahkan.'); await load() }
  }

  async function addFaq(e: FormEvent) {
    e.preventDefault()
    if (!supabase || !faqQ.trim() || !faqA.trim()) return
    const { error: err } = await supabase.from('faqs').insert({
      category: faqCat.trim() || 'Umum',
      question: faqQ.trim(),
      answer: faqA.trim(),
      sort_order: faqs.length,
      is_published: true,
    })
    if (err) setError('FAQ gagal ditambahkan.')
    else { setFaqQ(''); setFaqA(''); setNotice('FAQ ditambahkan.'); await load() }
  }

  async function addOutlet(e: FormEvent) {
    e.preventDefault()
    if (!supabase || !outletName.trim() || !outletAddr.trim()) return
    const { error: err } = await supabase.from('outlets').insert({
      name: outletName.trim(),
      address: outletAddr.trim(),
      phone: outletPhone.trim() || null,
      is_active: true,
    })
    if (err) setError('Outlet gagal ditambahkan.')
    else { setOutletName(''); setOutletAddr(''); setOutletPhone(''); setNotice('Outlet ditambahkan.'); await load() }
  }

  return (
    <section className="admin-catalog">
      <div className="admin-catalog-head">
        <div>
          <span className="eyebrow">CMS &amp; PENGATURAN</span>
          <h2>Konten Website &amp; Pengaturan</h2>
          <p>Edit announcement bar, hero, kontak, navigasi, SEO, blog, portfolio, FAQ, testimoni, dan outlet.</p>
        </div>
        <button type="button" className="admin-secondary" onClick={() => void load()}><RefreshCw size={14} /> Muat ulang</button>
      </div>

      <div className="admin-catalog-tabs" style={{ flexWrap: 'wrap' }}>
        {([
          ['settings', 'Umum & Kontak'],
          ['homepage', 'Homepage & Carousel'],
          ['blog', `Blog (${blogs.length})`],
          ['portfolio', `Portfolio (${portfolio.length})`],
          ['faq', `FAQ (${faqs.length})`],
          ['reviews', `Testimoni (${reviews.length})`],
          ['outlets', `Outlet (${outlets.length})`],
        ] as [CmsTab, string][]).map(([key, label]) => (
          <button key={key} className={tab === key ? 'active' : ''} onClick={() => setTab(key)}>{label}</button>
        ))}
      </div>

      {notice && <p className="admin-success" role="status">{notice}</p>}
      {error && <p className="admin-error" role="alert">{error}</p>}

      {tab === 'settings' && (
        <>
          <div className="admin-editor">
            <h3>Announcement Bar</h3>
            <label className="admin-check" style={{ marginBottom: 10 }}>
              <input type="checkbox" checked={announcement.enabled} onChange={e => setAnnouncement({ ...announcement, enabled: e.target.checked })} /> Tampilkan announcement bar
            </label>
            <div className="admin-form-grid">
              <label className="admin-span-2">Teks pengumuman<input value={announcement.text} onChange={e => setAnnouncement({ ...announcement, text: e.target.value })} /></label>
              <label>Label tombol<input value={announcement.link_label} onChange={e => setAnnouncement({ ...announcement, link_label: e.target.value })} /></label>
              <label>URL tautan<input value={announcement.link_url} onChange={e => setAnnouncement({ ...announcement, link_url: e.target.value })} /></label>
            </div>
            <div className="admin-editor-actions"><button className="btn btn-primary" disabled={saving} onClick={() => void saveSetting('announcement_bar', announcement, 'Announcement Bar')}><Save size={14} /> Simpan</button></div>
          </div>

          <div className="admin-editor">
            <h3>Pengaturan Kontak &amp; WhatsApp Resmi</h3>
            <div className="admin-form-grid">
              <label>Nomor WhatsApp (mis. 62812...)<input value={contact.whatsapp_number} onChange={e => setContact({ ...contact, whatsapp_number: e.target.value })} placeholder="Kosong hingga dikonfirmasi" /></label>
              <label>Telepon<input value={contact.phone} onChange={e => setContact({ ...contact, phone: e.target.value })} /></label>
              <label>Email resmi<input value={contact.email} onChange={e => setContact({ ...contact, email: e.target.value })} /></label>
              <label>Jam operasional<input value={contact.opening_hours} onChange={e => setContact({ ...contact, opening_hours: e.target.value })} placeholder="Senin–Sabtu 08.00–17.00" /></label>
              <label className="admin-span-2">Alamat<input value={contact.address} onChange={e => setContact({ ...contact, address: e.target.value })} /></label>
              <label>Instagram URL<input value={contact.instagram_url} onChange={e => setContact({ ...contact, instagram_url: e.target.value })} /></label>
              <label>Facebook URL<input value={contact.facebook_url} onChange={e => setContact({ ...contact, facebook_url: e.target.value })} /></label>
            </div>
            <div className="admin-editor-actions"><button className="btn btn-primary" disabled={saving} onClick={() => void saveSetting('contact_public', contact, 'Kontak Publik')}><Save size={14} /> Simpan Kontak</button></div>
          </div>

          <div className="admin-editor">
            <h3>Umum, Navigasi &amp; SEO</h3>
            <div className="admin-form-grid">
              <label>Nama brand<input value={general.brand_name} onChange={e => setGeneral({ ...general, brand_name: e.target.value })} /></label>
              <label>Tagline<input value={general.tagline} onChange={e => setGeneral({ ...general, tagline: e.target.value })} /></label>
              <label className="admin-span-2">Default SEO Title<input value={seo.default_title} onChange={e => setSeo({ ...seo, default_title: e.target.value })} /></label>
              <label className="admin-span-2">Default Meta Description<textarea rows={2} value={seo.default_description} onChange={e => setSeo({ ...seo, default_description: e.target.value })} /></label>
            </div>
            <div className="admin-editor-actions">
              <button className="btn btn-primary" disabled={saving} onClick={() => void Promise.all([saveSetting('site_general', general, 'Pengaturan Umum'), saveSetting('seo_config', seo, 'SEO'), saveSetting('navigation_config', nav, 'Navigasi')])}><Save size={14} /> Simpan Umum &amp; SEO</button>
            </div>
          </div>
        </>
      )}

      {tab === 'homepage' && (
        <div className="admin-editor">
          <h3>Konten Homepage &amp; Slide Hero</h3>
          <div className="admin-form-grid">
            <label>CTA Utama<input value={homepage.primary_cta_label} onChange={e => setHomepage({ ...homepage, primary_cta_label: e.target.value })} /></label>
            <label>URL CTA Utama<input value={homepage.primary_cta_url} onChange={e => setHomepage({ ...homepage, primary_cta_url: e.target.value })} /></label>
            <label className="admin-span-2">Judul Promo Band<input value={homepage.promo_title} onChange={e => setHomepage({ ...homepage, promo_title: e.target.value })} /></label>
            <label className="admin-span-2">Subjudul Promo Band<input value={homepage.promo_subtitle} onChange={e => setHomepage({ ...homepage, promo_subtitle: e.target.value })} /></label>
          </div>
          <h4 style={{ marginTop: 18 }}>Carousel Slides ({homepage.slides.length})</h4>
          {homepage.slides.map((s, idx) => (
            <div className="admin-form-grid" key={idx} style={{ paddingBottom: 14, marginBottom: 14, borderBottom: '1px solid #edf2f6' }}>
              <label>Eyebrow<input value={s.eyebrow} onChange={e => { const next = [...homepage.slides]; next[idx] = { ...s, eyebrow: e.target.value }; setHomepage({ ...homepage, slides: next }) }} /></label>
              <label>Badge<input value={s.badge} onChange={e => { const next = [...homepage.slides]; next[idx] = { ...s, badge: e.target.value }; setHomepage({ ...homepage, slides: next }) }} /></label>
              <label className="admin-span-2">Judul Slide<input value={s.title} onChange={e => { const next = [...homepage.slides]; next[idx] = { ...s, title: e.target.value }; setHomepage({ ...homepage, slides: next }) }} /></label>
              <label className="admin-span-2">Subjudul<input value={s.subtitle} onChange={e => { const next = [...homepage.slides]; next[idx] = { ...s, subtitle: e.target.value }; setHomepage({ ...homepage, slides: next }) }} /></label>
              <label className="admin-span-2">URL Gambar<input value={s.image_url} onChange={e => { const next = [...homepage.slides]; next[idx] = { ...s, image_url: e.target.value }; setHomepage({ ...homepage, slides: next }) }} /></label>
            </div>
          ))}
          <button className="btn btn-primary" disabled={saving} onClick={() => void saveSetting('homepage_config', homepage, 'Homepage & Carousel')}><Save size={14} /> Simpan Homepage</button>
        </div>
      )}

      {tab === 'blog' && (
        <>
          <form className="admin-editor" onSubmit={addBlog}>
            <h3>Tulis Artikel Baru</h3>
            <div className="admin-form-grid">
              <label className="admin-span-2">Judul artikel<input required value={blogTitle} onChange={e => setBlogTitle(e.target.value)} /></label>
              <label className="admin-span-2">Ringkasan (excerpt)<input value={blogExcerpt} onChange={e => setBlogExcerpt(e.target.value)} /></label>
              <label className="admin-span-2">URL gambar sampul<input value={blogCover} onChange={e => setBlogCover(e.target.value)} /></label>
              <label className="admin-span-2">Isi artikel<textarea required rows={5} value={blogBody} onChange={e => setBlogBody(e.target.value)} /></label>
            </div>
            <div className="admin-editor-actions"><button type="submit" className="btn btn-primary"><Plus size={14} /> Terbitkan Artikel</button></div>
          </form>
          <div className="admin-data-table">
            <h3>Daftar Artikel</h3>
            {blogs.length === 0 ? <p>Belum ada artikel.</p> : (
              <div className="admin-table-scroll"><table><thead><tr><th>Judul</th><th>Status</th><th>Aksi</th></tr></thead><tbody>
                {blogs.map(b => <tr key={b.id}><td><b>{b.title}</b><small>/{b.slug}</small></td><td><span className="admin-pill published">{b.status}</span></td><td><button className="admin-icon-button danger" onClick={async () => { if (!supabase) return; await supabase.from('blog_posts').delete().eq('id', b.id); await load() }}><Trash2 size={14} /></button></td></tr>)}
              </tbody></table></div>
            )}
          </div>
        </>
      )}

      {tab === 'portfolio' && (
        <>
          <form className="admin-editor" onSubmit={addPortfolio}>
            <h3>Tambah Proyek Portfolio</h3>
            <div className="admin-form-grid">
              <label>Judul proyek<input required value={portTitle} onChange={e => setPortTitle(e.target.value)} /></label>
              <label>URL gambar<input value={portImage} onChange={e => setPortImage(e.target.value)} /></label>
              <label className="admin-span-2">Deskripsi<textarea rows={2} value={portDesc} onChange={e => setPortDesc(e.target.value)} /></label>
            </div>
            <div className="admin-editor-actions"><button type="submit" className="btn btn-primary"><Plus size={14} /> Simpan Portfolio</button></div>
          </form>
          <div className="admin-data-table"><h3>Daftar Portfolio</h3><div className="admin-table-scroll"><table><thead><tr><th>Judul</th><th>Aksi</th></tr></thead><tbody>{portfolio.map(p => <tr key={p.id}><td><b>{p.title}</b><small>{p.description}</small></td><td><button className="admin-icon-button danger" onClick={async () => { if (!supabase) return; await supabase.from('portfolio_projects').delete().eq('id', p.id); await load() }}><Trash2 size={14} /></button></td></tr>)}</tbody></table></div></div>
        </>
      )}

      {tab === 'faq' && (
        <>
          <form className="admin-editor" onSubmit={addFaq}>
            <h3>Tambah FAQ</h3>
            <div className="admin-form-grid">
              <label>Kategori<input value={faqCat} onChange={e => setFaqCat(e.target.value)} /></label>
              <label>Pertanyaan<input required value={faqQ} onChange={e => setFaqQ(e.target.value)} /></label>
              <label className="admin-span-2">Jawaban<textarea required rows={3} value={faqA} onChange={e => setFaqA(e.target.value)} /></label>
            </div>
            <div className="admin-editor-actions"><button type="submit" className="btn btn-primary"><Plus size={14} /> Simpan FAQ</button></div>
          </form>
          <div className="admin-data-table"><h3>Daftar FAQ</h3><div className="admin-table-scroll"><table><thead><tr><th>Kategori</th><th>Pertanyaan</th><th>Aksi</th></tr></thead><tbody>{faqs.map(f => <tr key={f.id}><td>{f.category}</td><td><b>{f.question}</b><small>{f.answer}</small></td><td><button className="admin-icon-button danger" onClick={async () => { if (!supabase) return; await supabase.from('faqs').delete().eq('id', f.id); await load() }}><Trash2 size={14} /></button></td></tr>)}</tbody></table></div></div>
        </>
      )}

      {tab === 'reviews' && (
        <div className="admin-data-table">
          <h3>Moderasi Testimoni &amp; Ulasan</h3>
          {reviews.length === 0 ? <p>Belum ada ulasan masuk.</p> : (
            <div className="admin-table-scroll"><table><thead><tr><th>Rating</th><th>Ulasan</th><th>Status</th><th>Aksi</th></tr></thead><tbody>
              {reviews.map(r => (
                <tr key={r.id}>
                  <td>{r.rating}/5</td>
                  <td>{r.review_text}</td>
                  <td><span className={r.is_visible ? 'admin-pill published' : 'admin-pill'}>{r.is_visible ? 'Tampil' : 'Disembunyikan'}</span></td>
                  <td><button className="admin-secondary" onClick={async () => { if (!supabase) return; await supabase.from('reviews').update({ is_visible: !r.is_visible }).eq('id', r.id); await load() }}>{r.is_visible ? 'Sembunyikan' : 'Tampilkan'}</button></td>
                </tr>
              ))}
            </tbody></table></div>
          )}
        </div>
      )}

      {tab === 'outlets' && (
        <>
          <form className="admin-editor" onSubmit={addOutlet}>
            <h3>Tambah Outlet</h3>
            <div className="admin-form-grid">
              <label>Nama outlet<input required value={outletName} onChange={e => setOutletName(e.target.value)} /></label>
              <label>Telepon<input value={outletPhone} onChange={e => setOutletPhone(e.target.value)} /></label>
              <label className="admin-span-2">Alamat<input required value={outletAddr} onChange={e => setOutletAddr(e.target.value)} /></label>
            </div>
            <div className="admin-editor-actions"><button type="submit" className="btn btn-primary"><Plus size={14} /> Simpan Outlet</button></div>
          </form>
          <div className="admin-data-table"><h3>Daftar Outlet</h3><div className="admin-table-scroll"><table><thead><tr><th>Nama</th><th>Alamat</th><th>Aksi</th></tr></thead><tbody>{outlets.map(o => <tr key={o.id}><td><b>{o.name}</b></td><td>{o.address}</td><td><button className="admin-icon-button danger" onClick={async () => { if (!supabase) return; await supabase.from('outlets').delete().eq('id', o.id); await load() }}><Trash2 size={14} /></button></td></tr>)}</tbody></table></div></div>
        </>
      )}
    </section>
  )
}
