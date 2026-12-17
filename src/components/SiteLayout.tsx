import { Outlet } from 'react-router-dom'
import { Header } from './Header'
import { Footer } from './Footer'
export function SiteLayout(){return <><div className="announcement"><span>✦</span> Solusi cetak lengkap untuk kebutuhan bisnis Anda <b>•</b> Konsultasi gratis via WhatsApp</div><Header/><main><Outlet/></main><Footer/></>}
