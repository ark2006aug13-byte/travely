"use client"

import { useState, useEffect, useRef } from "react"
import { Share2, Copy, Check } from "lucide-react"

interface ShareButtonProps {
  title: string
  description?: string
  slug?: string
  iconOnly?: boolean
}

const TwitterIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="w-4 h-4 fill-current">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"></path>
  </svg>
)

const WhatsAppIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="w-4 h-4 fill-current">
    <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.724-1.457L0 24zm6.59-4.846c1.6.95 3.188 1.449 4.825 1.451 5.436 0 9.86-4.37 9.864-9.799.002-2.63-1.023-5.101-2.885-6.963C16.488 1.98 14.029.953 11.536.953c-5.447 0-9.875 4.372-9.88 9.802-.002 2.042.532 4.032 1.549 5.793L2.2 21.8l5.427-1.405c1.61.88 3.378 1.34 5.163 1.341z"></path>
  </svg>
)

export default function ShareButton({ title, description, slug, iconOnly = false }: ShareButtonProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const [showToast, setShowToast] = useState(false)
  const [isMobileShareSupported, setIsMobileShareSupported] = useState(false)
  
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let active = true
    Promise.resolve().then(() => {
      if (active) {
        setIsMobileShareSupported(
          typeof navigator.share !== "undefined" && typeof navigator.canShare === "function"
        )
      }
    })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside)
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [isOpen])

  const getShareUrl = () => {
    if (typeof window === "undefined") return ""
    if (slug) {
      return `${window.location.origin}/packages/${slug}`
    }
    return window.location.href
  }

  const triggerMobileShare = async () => {
    const url = getShareUrl()
    const shareData = {
      title: title,
      text: description || `Check out this amazing travel package: ${title}`,
      url: url,
    }
    try {
      await navigator.share(shareData)
    } catch (err) {
      console.error("Error invoking Web Share API:", err)
    }
  }

  const copyToClipboard = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const url = getShareUrl()
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setShowToast(true)
      setIsOpen(false)
      
      // Auto-reset copied and toast states
      setTimeout(() => setCopied(false), 2000)
      setTimeout(() => setShowToast(false), 3000)
    } catch (err) {
      console.error("Error copying to clipboard:", err)
    }
  }

  const shareOnWhatsApp = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const text = `Check out this amazing travel package: ${title}`
    const url = getShareUrl()
    const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}%20${encodeURIComponent(url)}`
    window.open(whatsappUrl, "_blank", "noopener,noreferrer")
    setIsOpen(false)
  }

  const shareOnTwitter = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const text = `Check out this amazing travel package: ${title}`
    const url = getShareUrl()
    const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`
    window.open(twitterUrl, "_blank", "noopener,noreferrer")
    setIsOpen(false)
  }

  const handleMainButtonClick = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (isMobileShareSupported) {
      triggerMobileShare()
    } else {
      setIsOpen(!isOpen)
    }
  }

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      {/* Action Trigger Button */}
      {iconOnly ? (
        <button
          onClick={handleMainButtonClick}
          className="w-8 h-8 rounded-full flex items-center justify-center bg-white/80 hover:bg-white dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 backdrop-blur-md border border-slate-200 dark:border-slate-700 shadow-sm transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer z-10"
          aria-expanded={isOpen}
          aria-haspopup="true"
        >
          <Share2 className="w-3.5 h-3.5" />
        </button>
      ) : (
        <button
          onClick={handleMainButtonClick}
          className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 rounded-full hover:bg-slate-50 dark:hover:bg-slate-700 hover:border-slate-300 shadow-sm transition-all cursor-pointer"
          aria-expanded={isOpen}
          aria-haspopup="true"
        >
          <Share2 className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
          <span>Share</span>
        </button>
      )}

      {/* Dropdown Menu (Desktop) */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-48 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-1.5 z-40 animate-in fade-in slide-in-from-top-2 duration-200">
          
          {/* Copy Link Button */}
          <button
            onClick={copyToClipboard}
            className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--surface-2)] transition-all flex items-center gap-2.5 cursor-pointer"
          >
            {copied ? (
              <Check className="w-4 h-4 text-green-500" />
            ) : (
              <Copy className="w-4 h-4 text-[var(--text-secondary)]" />
            )}
            <span>{copied ? "Link Copied!" : "Copy Link"}</span>
          </button>

          <div className="my-1 border-t border-[var(--border)]" />

          {/* Share on WhatsApp */}
          <button
            onClick={shareOnWhatsApp}
            className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--surface-2)] transition-all flex items-center gap-2.5 cursor-pointer"
          >
            <span className="text-green-500 flex items-center justify-center">
              <WhatsAppIcon />
            </span>
            <span>WhatsApp</span>
          </button>

          {/* Share on Twitter/X */}
          <button
            onClick={shareOnTwitter}
            className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--surface-2)] transition-all flex items-center gap-2.5 cursor-pointer"
          >
            <span className="text-[var(--text)] flex items-center justify-center">
              <TwitterIcon />
            </span>
            <span>Twitter / X</span>
          </button>

        </div>
      )}

      {/* Premium Toast Notification */}
      {showToast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 bg-[var(--text)] text-[var(--bg)] px-5 py-3.5 rounded-2xl shadow-[var(--shadow-lg)] border border-white/10 dark:border-black/10 animate-in slide-in-from-bottom-4 duration-300 font-sans text-xs font-bold">
          <Check className="w-4 h-4 text-green-500 flex-shrink-0" />
          <span>Link copied to clipboard!</span>
        </div>
      )}
    </div>
  )
}
