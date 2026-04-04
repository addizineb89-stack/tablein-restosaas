'use client'
import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { Gift, Star, ArrowRight, Trophy, Clock } from 'lucide-react'
import BottomNav from '@/components/BottomNav'

type PointRow = {
  restaurant_id: string
  points: number
  action_type: string
  created_at: string
}

type Reward = {
  id: string
  restaurant_id: string
  name: string
  description: string | null
  points_required: number
  is_active: boolean
}

type Client = { prenom: string; phone: string }

const ACTION_LABELS: Record<string, string> = {
  first_visit: '🎉 Première visite',
  reservation: '📅 Réservation',
  review: '⭐ Avis laissé',
  order: '🍽️ Commande',
}

const RESTAURANT_NAMES: Record<string, string> = {}

export default function FidelitePage() {
  const params = useParams()
  const locale = (params?.locale as string) || 'fr'

  const [client, setClient] = useState<Client | null>(null)
  const [points, setPoints] = useState<PointRow[]>([])
  const [totalPoints, setTotalPoints] = useState(0)
  const [rewards, setRewards] = useState<Reward[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const stored = localStorage.getItem('tablein_client')
    if (stored) {
      try {
        const c: Client = JSON.parse(stored)
        setClient(c)
        loadData(c.phone)
      } catch { setLoading(false) }
    } else {
      setLoading(false)
    }
  }, [])

  async function loadData(phone: string) {
    try {
      const res = await fetch(`/api/loyalty?phone=${encodeURIComponent(phone)}`)
      const data = await res.json()
      setPoints(data.points ?? [])
      setTotalPoints(data.totalPoints ?? 0)
      // Load rewards for restaurants where user has points
      const restaurantIds = Object.keys(data.byRestaurant ?? {})
      if (restaurantIds.length > 0) {
        const res2 = await fetch(`/api/loyalty?phone=${encodeURIComponent(phone)}&restaurant_id=${restaurantIds[0]}`)
        const data2 = await res2.json()
        setRewards(data2.rewards ?? [])
      }
    } catch { /* ignore */ }
    setLoading(false)
  }

  // QR code URL (using free API)
  const qrData = client ? `TABLEIN:${client.phone}:${client.prenom}` : ''
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(qrData)}&bgcolor=18181b&color=f97316&qzone=1`

  // Level based on total points
  function getLevel(pts: number) {
    if (pts >= 1000) return { label: 'Platine', color: 'text-purple-400', bg: 'from-purple-500/20 to-pink-500/20', border: 'border-purple-500/30' }
    if (pts >= 500) return { label: 'Or', color: 'text-yellow-400', bg: 'from-yellow-500/20 to-orange-500/20', border: 'border-yellow-500/30' }
    if (pts >= 200) return { label: 'Argent', color: 'text-zinc-300', bg: 'from-zinc-500/20 to-zinc-400/20', border: 'border-zinc-400/30' }
    return { label: 'Bronze', color: 'text-orange-400', bg: 'from-orange-500/20 to-red-500/20', border: 'border-orange-500/30' }
  }

  const level = getLevel(totalPoints)
  const nextThreshold = totalPoints < 200 ? 200 : totalPoints < 500 ? 500 : totalPoints < 1000 ? 1000 : null
  const progress = nextThreshold ? Math.min(100, (totalPoints / nextThreshold) * 100) : 100

  if (!client) {
    return (
      <div className="min-h-screen bg-zinc-950 pb-24 flex flex-col items-center justify-center px-4">
        <Gift size={60} className="text-primary-400/40 mb-6" />
        <h1 className="text-2xl font-bold text-white mb-3">Programme fidélité</h1>
        <p className="text-zinc-400 text-center mb-8 max-w-xs">
          Inscrivez-vous pour cumuler des points et obtenir des récompenses dans vos restaurants préférés.
        </p>
        <Link
          href={`/${locale}/compte`}
          className="bg-primary-500 hover:bg-primary-400 text-white font-semibold px-8 py-4 rounded-2xl transition flex items-center gap-2"
        >
          S&apos;inscrire gratuitement <ArrowRight size={18} />
        </Link>
        <BottomNav />
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-zinc-950 pb-28">
      <div className="max-w-md mx-auto px-4 pt-8 space-y-5">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-white">Ma fidélité</h1>
          <Link href={`/${locale}/compte`} className="text-xs text-zinc-500 hover:text-zinc-300">Mon compte</Link>
        </div>

        {/* Loyalty card */}
        <div className={`bg-gradient-to-br ${level.bg} border ${level.border} rounded-3xl p-6 overflow-hidden relative`}>
          <div className="absolute top-0 right-0 w-32 h-32 rounded-full bg-white/5 -translate-y-8 translate-x-8" />
          <div className="absolute bottom-0 left-0 w-24 h-24 rounded-full bg-white/5 translate-y-8 -translate-x-8" />

          <div className="relative flex items-start justify-between mb-6">
            <div>
              <p className="text-xs font-medium text-zinc-400 mb-1">Tablein Fidélité</p>
              <h2 className="text-xl font-bold text-white">{client.prenom}</h2>
              <p className="text-xs text-zinc-500 mt-0.5">{client.phone}</p>
            </div>
            <div className={`text-xs font-bold ${level.color} bg-black/20 px-3 py-1 rounded-full flex items-center gap-1`}>
              <Trophy size={10} /> {level.label}
            </div>
          </div>

          <div className="flex items-end justify-between">
            <div>
              <p className="text-4xl font-bold text-white">{totalPoints.toLocaleString()}</p>
              <p className="text-xs text-zinc-400 mt-1">points cumulés</p>
              {nextThreshold && (
                <div className="mt-3">
                  <div className="flex justify-between text-[10px] text-zinc-500 mb-1">
                    <span>{totalPoints} pts</span>
                    <span>{nextThreshold} pts pour {totalPoints < 200 ? 'Argent' : totalPoints < 500 ? 'Or' : 'Platine'}</span>
                  </div>
                  <div className="h-1.5 bg-black/30 rounded-full overflow-hidden w-40">
                    <div className="h-full bg-white/60 rounded-full transition-all" style={{ width: `${progress}%` }} />
                  </div>
                </div>
              )}
            </div>
            {/* QR code */}
            <div className="bg-black/30 p-2 rounded-xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qrUrl} alt="QR fidélité" width={80} height={80} className="rounded-lg" />
            </div>
          </div>
        </div>

        {/* Available rewards */}
        {rewards.length > 0 && (
          <div>
            <h2 className="font-bold text-white mb-3 flex items-center gap-2">
              <Gift size={16} className="text-primary-400" /> Récompenses disponibles
            </h2>
            <div className="space-y-2">
              {rewards.map(r => {
                const canRedeem = totalPoints >= r.points_required
                return (
                  <div
                    key={r.id}
                    className={`border rounded-xl p-4 flex items-center justify-between ${
                      canRedeem
                        ? 'bg-primary-500/10 border-primary-500/30'
                        : 'bg-zinc-900 border-zinc-800 opacity-60'
                    }`}
                  >
                    <div>
                      <p className={`font-semibold text-sm ${canRedeem ? 'text-white' : 'text-zinc-400'}`}>{r.name}</p>
                      {r.description && <p className="text-xs text-zinc-500 mt-0.5">{r.description}</p>}
                    </div>
                    <div className="text-right flex-shrink-0 ml-4">
                      <p className={`text-sm font-bold ${canRedeem ? 'text-primary-400' : 'text-zinc-500'}`}>
                        {r.points_required} pts
                      </p>
                      {canRedeem && (
                        <span className="text-[10px] text-green-400">Disponible ✓</span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Points history */}
        {points.length > 0 ? (
          <div>
            <h2 className="font-bold text-white mb-3 flex items-center gap-2">
              <Clock size={16} className="text-zinc-400" /> Historique des points
            </h2>
            <div className="space-y-2">
              {points.slice(0, 20).map((p, i) => (
                <div key={i} className="bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm text-zinc-200">{ACTION_LABELS[p.action_type] || p.action_type}</p>
                    <p className="text-xs text-zinc-500">
                      {new Date(p.created_at).toLocaleDateString('fr-MA', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </p>
                  </div>
                  <span className="text-primary-400 font-bold text-sm">+{p.points} pts</span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 text-center">
            <Star size={32} className="text-zinc-700 mx-auto mb-3" />
            <p className="text-zinc-400 font-medium">Aucun point encore</p>
            <p className="text-xs text-zinc-600 mt-1">Faites une réservation pour gagner vos premiers points</p>
            <Link
              href={`/${locale}/restaurants`}
              className="inline-flex items-center gap-1 text-primary-400 text-xs mt-3 hover:text-primary-300"
            >
              Trouver un restaurant <ArrowRight size={12} />
            </Link>
          </div>
        )}
      </div>
      <BottomNav />
    </div>
  )
}
