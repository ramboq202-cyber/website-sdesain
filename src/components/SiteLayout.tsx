import { useEffect } from 'react'
import { MotionConfig } from 'framer-motion'
import { MessageCircle } from 'lucide-react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { Header } from './Header'
import { Footer } from './Footer'
import { buildWhatsAppUrl, resolveWhatsappNumber, useSiteSettings } from '../lib/settings'

export function SiteLayout() {
  const { settings } = useSiteSettings()
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [pathname])

  const waNumber = resolveWhatsappNumber(settings.contact_public)
  const waUrl = buildWhatsAppUrl(waNumber, 'Halo SDESAIN Percetakan, saya ingin konsultasi kebutuhan cetak.')
  const announcement = settings.announcement_bar

  return (
    <MotionConfig reducedMotion="user">
      {announcement.enabled && (
        <div className="announcement">
          <span>✦</span>
          <strong>{announcement.text}</strong>
          {announcement.link_label && announcement.link_url && (
            <Link to={announcement.link_url} className="announcement-link">
              {announcement.link_label} →
            </Link>
          )}
        </div>
      )}
      <Header />
      <main>
        <Outlet />
      </main>
      <Footer />
      {waUrl ? (
        <a
          className="wa-float"
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat WhatsApp SDESAIN"
        >
          <MessageCircle size={22} />
          <span>WhatsApp</span>
        </a>
      ) : (
        <Link className="wa-float" to="/kontak" aria-label="Konsultasi SDESAIN">
          <MessageCircle size={22} />
          <span>Konsultasi</span>
        </Link>
      )}
    </MotionConfig>
  )
}
