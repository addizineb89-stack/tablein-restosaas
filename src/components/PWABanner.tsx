'use client'
import { useState, useEffect } from 'react'
import { X, Smartphone } from 'lucide-react'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export default function PWABanner() {
  const [show, setShow] = useState(false)
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)

  useEffect(() => {
    // Check if already dismissed recently
    const dismissed = localStorage.getItem('pwa-banner-dismissed')
    if (dismissed) {
      const dismissedAt = parseInt(dismissed)
      if (Date.now() - dismissedAt < 7 * 24 * 60 * 60 * 1000) return // 1 week
    }

    // Check if already installed
    if (window.matchMedia('(display-mode: standalone)').matches) return
    if ((window.navigator as Navigator & { standalone?: boolean }).standalone) return

    const handler = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
      setShow(true)
    }

    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  function dismiss() {
    setShow(false)
    localStorage.setItem('pwa-banner-dismissed', Date.now().toString())
  }

  async function install() {
    if (!deferredPrompt) return
    await deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice
    if (outcome === 'accepted') setShow(false)
    setDeferredPrompt(null)
  }

  if (!show) return null

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 p-4 bg-zinc-900 border-t border-zinc-800 shadow-2xl flex items-center gap-3 animate-in slide-in-from-bottom">
      <div className="w-10 h-10 bg-primary-500/10 rounded-xl flex items-center justify-center shrink-0">
        <Smartphone size={20} className="text-primary-400" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-white">Installez Tablein</p>
        <p className="text-xs text-zinc-400">Accès rapide depuis votre écran d'accueil</p>
      </div>
      <button
        onClick={install}
        className="shrink-0 px-4 py-2 bg-primary-500 hover:bg-primary-400 text-white text-sm font-semibold rounded-xl transition"
      >
        Installer
      </button>
      <button onClick={dismiss} className="shrink-0 p-1.5 text-zinc-500 hover:text-white transition">
        <X size={16} />
      </button>
    </div>
  )
}
