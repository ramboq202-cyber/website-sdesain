import { useEffect } from 'react'

type SeoOptions = {
  title: string
  description?: string
  canonicalPath?: string
  baseUrl?: string
  jsonLd?: Record<string, unknown>
}

export function usePageSeo({
  title,
  description,
  canonicalPath = '/',
  baseUrl = 'https://sdesainpercetakan.com',
  jsonLd,
}: SeoOptions) {
  useEffect(() => {
    document.title = title

    const setMeta = (selector: string, attrs: Record<string, string>) => {
      let el = document.querySelector<HTMLMetaElement>(selector)
      if (!el) {
        el = document.createElement('meta')
        document.head.appendChild(el)
      }
      for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v)
    }

    if (description) {
      setMeta('meta[name="description"]', { name: 'description', content: description })
      setMeta('meta[property="og:description"]', { property: 'og:description', content: description })
    }
    setMeta('meta[property="og:title"]', { property: 'og:title', content: title })
    setMeta('meta[property="og:type"]', { property: 'og:type', content: 'website' })

    const cleanBase = baseUrl.replace(/\/+$/, '')
    const canonicalUrl = `${cleanBase}${canonicalPath.startsWith('/') ? canonicalPath : '/' + canonicalPath}`
    setMeta('meta[property="og:url"]', { property: 'og:url', content: canonicalUrl })

    let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (!link) {
      link = document.createElement('link')
      link.rel = 'canonical'
      document.head.appendChild(link)
    }
    link.href = canonicalUrl

    const scriptId = 'sdesain-jsonld'
    const existingScript = document.getElementById(scriptId)
    if (jsonLd) {
      const script = existingScript || document.createElement('script')
      script.id = scriptId
      script.setAttribute('type', 'application/ld+json')
      script.textContent = JSON.stringify(jsonLd)
      if (!existingScript) document.head.appendChild(script)
    } else if (existingScript) {
      existingScript.remove()
    }
  }, [title, description, canonicalPath, baseUrl, jsonLd])
}
