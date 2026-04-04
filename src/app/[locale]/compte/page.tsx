'use client'
import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { Phone, User, ArrowRight, CheckCircle, Gift } from 'lucide-react'
import BottomNav from '@/components/BottomNav'

function formatPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '')
  if (digits.startsWith('212')) return '+' + digits
  if (digits.startsWith('0')) return '+212' + digits.slice(1)
  if (digits.length === 9) return '+212' + digits
  return digits
}

function isValidMoroccanPhone(phone: string): boolean {
  const formatted = formatPhone(phone)
  return /^\+2126[0-9]{8}$/.test(formatted) || /^\+2125[0-9]{8}$/.test(formatted) || /^\+2127[0-9]{8}$/.test(formatted)
}

export default function ComptePage() {
  const params = useParams()
  const locale = (params?.locale as string) || 'fr'
  const router = useRouter()

  const [prenom, setPrenom] = useState('')
  const [telephone, setTelephone] = useState('')
  const [loading, setLoading] = useState(false)
  const [registered, setRegistered] = useState(false)
  const [existingUser, setExistingUser] = useState<{ prenom: string; phone: string } | null>(null)

  useEffect(() => {
    const stored = localStorage.getItem('tablein_client')
    if (stored) {
      try { setExistingUser(JSON.parse(stored)) } catch { /* ignore */ }
    }
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!prenom.trim() || !isValidMoroccanPhone(telephone)) return
    setLoading(true)

    const phone = formatPhone(telephone)
    const clientData = { prenom: prenom.trim(), phone }
    localStorage.setItem('tablein_client', JSON.stringify(clientData))

    // Store in Supabase via API
    try {
      await fetch('/api/loyalty', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'register', phone, prenom: prenom.trim() }),
      })
    } catch { /* graceful */ }

    setLoading(false)
    setRegistered(true)
    setTimeout(() => router.push(`/${locale}/fidelite`), 1500)
  }

  function handleLogout() {
    localStorage.removeItem('tablein_client')
    setExistingUser(null)
  }

  if (existingUser) {
    return (
      <div className="min-h-screen bg-zinc-950 pb-24">
        <div className="max-w-md mx-auto px-4 pt-12">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-primary-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <User size={28} className="text-primary-400" />
            </div>
            <h1 className="text-2xl font-bold text-white">Mon compte</h1>
          </div>

          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 mb-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-primary-500/20 rounded-full flex items-center justify-center">
                <span className="text-xl font-bold text-primary-400">{existingUser.prenom[0].toUpperCase()}</span>
              </div>
              <div>
                <p className="font-bold text-white">{existingUser.prenom}</p>
                <p className="text-sm text-zinc-400">{existingUser.phone}</p>
              </div>
            </div>
            <Link
              href={`/${locale}/fidelite`}
              className="flex items-center justify-between w-full bg-zinc-800 hover:bg-zinc-700 rounded-xl p-4 transition"
            >
              <div className="flex items-center gap-3">
                <Gift size={18} className="text-primary-400" />
                <span className="text-white font-medium">Ma carte fidélité</span>
              </div>
              <ArrowRight size={16} className="text-zinc-500" />
            </Link>
          </div>

          <button
            onClick={handleLogout}
            className="w-full text-sm text-zinc-500 hover:text-zinc-300 transition py-3"
          >
            Se déconnecter
          </button>
        </div>
        <BottomNav />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-zinc-950 pb-24">
      <div className="max-w-md mx-auto px-4 pt-12">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-primary-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <Gift size={28} className="text-primary-400" />
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">Programme fidélité</h1>
          <p className="text-zinc-400 text-sm">Inscrivez-vous pour gagner des points à chaque visite</p>
        </div>

        {/* Benefits */}
        <div className="grid grid-cols-2 gap-3 mb-8">
          {[
            { icon: '🎯', label: '+100 pts', sub: 'Première visite' },
            { icon: '📅', label: '+50 pts', sub: 'Par réservation' },
            { icon: '⭐', label: '+20 pts', sub: 'Par avis laissé' },
            { icon: '🍽️', label: '+1 pt/10 MAD', sub: 'Sur commande' },
          ].map(b => (
            <div key={b.label} className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-center">
              <div className="text-2xl mb-1">{b.icon}</div>
              <p className="text-primary-400 font-bold text-sm">{b.label}</p>
              <p className="text-zinc-500 text-xs">{b.sub}</p>
            </div>
          ))}
        </div>

        {registered ? (
          <div className="bg-green-500/10 border border-green-500/20 rounded-2xl p-8 text-center">
            <CheckCircle size={40} className="text-green-400 mx-auto mb-3" />
            <p className="text-white font-bold text-lg">Inscription réussie !</p>
            <p className="text-zinc-400 text-sm mt-1">Redirection vers votre carte fidélité...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1.5">Prénom *</label>
              <div className="relative">
                <User size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  value={prenom}
                  onChange={e => setPrenom(e.target.value)}
                  placeholder="Votre prénom"
                  required
                  className="w-full bg-zinc-900 border border-zinc-700 focus:border-primary-500 rounded-xl pl-11 pr-4 py-3.5 text-white placeholder-zinc-500 outline-none transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1.5">Numéro de téléphone *</label>
              <div className="relative">
                <Phone size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  value={telephone}
                  onChange={e => setTelephone(e.target.value)}
                  placeholder="06 12 34 56 78"
                  type="tel"
                  required
                  className="w-full bg-zinc-900 border border-zinc-700 focus:border-primary-500 rounded-xl pl-11 pr-4 py-3.5 text-white placeholder-zinc-500 outline-none transition"
                />
              </div>
              {telephone && !isValidMoroccanPhone(telephone) && (
                <p className="text-red-400 text-xs mt-1.5">Numéro marocain invalide (ex: 0612345678)</p>
              )}
              <p className="text-zinc-600 text-xs mt-1.5">Format marocain : 06/07/05 XX XX XX XX</p>
            </div>

            <button
              type="submit"
              disabled={loading || !prenom.trim() || !isValidMoroccanPhone(telephone)}
              className="w-full bg-primary-500 hover:bg-primary-400 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-4 rounded-2xl transition flex items-center justify-center gap-2"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>Créer mon compte gratuit <ArrowRight size={18} /></>
              )}
            </button>

            <p className="text-center text-xs text-zinc-600">
              Pas de mot de passe, pas de vérification SMS.<br />
              Votre numéro est votre identifiant unique.
            </p>
          </form>
        )}
      </div>
      <BottomNav />
    </div>
  )
}
