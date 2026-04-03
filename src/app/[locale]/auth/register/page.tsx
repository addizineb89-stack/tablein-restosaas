'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase'
import type { Restaurant } from '@/lib/database.types'
import { UtensilsCrossed, Loader2, Eye, EyeOff, CheckCircle } from 'lucide-react'

export default function RegisterPage() {
  const router = useRouter()

  const [step, setStep] = useState<'account' | 'restaurant'>('account')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)

  // Étape 1 : compte
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  // Étape 2 : restaurant
  const [restaurantName, setRestaurantName] = useState('')
  const [restaurantPhone, setRestaurantPhone] = useState('')
  const [restaurantCity, setRestaurantCity] = useState('Casablanca')
  const [restaurantAddress, setRestaurantAddress] = useState('')

  function generateSlug(name: string) {
    return name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      + '-' + Math.random().toString(36).slice(2, 6)
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const supabase = createClient()

    // 1. Créer le compte auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    })

    if (authError || !authData.user) {
      const msg = authError?.message || ''
      if (msg.includes('already registered') || msg.includes('already been registered') || msg.includes('User already registered')) {
        setError('__already_registered__')
      } else if (msg.includes('Email not confirmed')) {
        setError('__not_confirmed__')
      } else {
        setError(msg || 'Erreur lors de la création du compte.')
      }
      setLoading(false)
      return
    }

    // 2. Créer le restaurant
    const slug = generateSlug(restaurantName)
    const { data: restaurant, error: restaurantError } = await supabase
      .from('restaurants')
      .insert({
        owner_id: authData.user.id,
        name: restaurantName,
        slug,
        phone: restaurantPhone,
        city: restaurantCity,
        address: restaurantAddress,
      })
      .select()
      .single()

    if (restaurantError || !restaurant) {
      setError('Erreur lors de la création du restaurant.')
      setLoading(false)
      return
    }

    // 3. Créer l'abonnement trial (plan starter par défaut)
    const { data: plan } = await supabase
      .from('subscription_plans')
      .select('id')
      .eq('name', 'starter')
      .single()

    const restoId = (restaurant as Restaurant).id
    if (plan) {
      await supabase.from('subscriptions').insert({
        restaurant_id: restoId,
        plan_id: (plan as { id: string }).id,
        status: 'trial',
      })
    }

    // 4. Créer des créneaux horaires par défaut (Lun-Dim, midi et soir)
    const defaultSlots = [0, 1, 2, 3, 4, 5, 6].flatMap(day => [
      { restaurant_id: restoId, day_of_week: day, start_time: '12:00', end_time: '14:30', capacity: 30 },
      { restaurant_id: restoId, day_of_week: day, start_time: '19:00', end_time: '22:30', capacity: 30 },
    ])
    await supabase.from('time_slots').insert(defaultSlots)

    router.push('/fr/dashboard')
    router.refresh()
  }

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary-500/10 border border-primary-500/20 mb-4">
            <UtensilsCrossed className="w-7 h-7 text-primary-400" />
          </div>
          <h1 className="text-2xl font-bold text-zinc-50">Créer mon restaurant</h1>
          <p className="text-zinc-400 mt-1 text-sm">14 jours d&apos;essai gratuit — sans carte bancaire</p>
        </div>

        {/* Steps indicator */}
        <div className="flex items-center gap-2 mb-6">
          <div className={`flex-1 flex items-center gap-2 ${step === 'account' ? 'text-primary-400' : 'text-zinc-400'}`}>
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border ${step === 'account' ? 'border-primary-500 bg-primary-500/10 text-primary-400' : 'border-zinc-600 bg-zinc-800 text-zinc-400'}`}>
              {step === 'restaurant' ? <CheckCircle className="w-4 h-4 text-primary-400" /> : '1'}
            </div>
            <span className="text-sm font-medium">Mon compte</span>
          </div>
          <div className="flex-1 h-px bg-zinc-700" />
          <div className={`flex-1 flex items-center gap-2 ${step === 'restaurant' ? 'text-primary-400' : 'text-zinc-500'}`}>
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border ${step === 'restaurant' ? 'border-primary-500 bg-primary-500/10 text-primary-400' : 'border-zinc-700 bg-zinc-800/50 text-zinc-500'}`}>
              2
            </div>
            <span className="text-sm font-medium">Mon restaurant</span>
          </div>
        </div>

        <div className="bg-zinc-900 rounded-2xl border border-zinc-800 p-6">
          {error === '__already_registered__' && (
            <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 text-amber-400 text-sm mb-4">
              Cet email est déjà utilisé.{' '}
              <Link href="/fr/auth/login" className="underline font-semibold hover:text-amber-300">
                Se connecter →
              </Link>
            </div>
          )}
          {error === '__not_confirmed__' && (
            <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-3 text-blue-400 text-sm mb-4">
              Vérifiez votre boîte mail et cliquez sur le lien de confirmation pour activer votre compte.
            </div>
          )}
          {error && error !== '__already_registered__' && error !== '__not_confirmed__' && (
            <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 text-red-400 text-sm mb-4">
              {error}
            </div>
          )}

          {step === 'account' ? (
            <form onSubmit={e => { e.preventDefault(); setStep('restaurant') }} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-zinc-300 mb-1.5">Nom complet</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  required
                  placeholder="Ahmed El Mansouri"
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-zinc-50 placeholder-zinc-500 focus:outline-none focus:border-primary-500 transition-colors"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-300 mb-1.5">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                  placeholder="votre@email.com"
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-zinc-50 placeholder-zinc-500 focus:outline-none focus:border-primary-500 transition-colors"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-300 mb-1.5">Mot de passe</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    required
                    minLength={8}
                    placeholder="Minimum 8 caractères"
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-zinc-50 placeholder-zinc-500 focus:outline-none focus:border-primary-500 transition-colors pr-10"
                  />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300">
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <button type="submit" className="w-full bg-primary-500 hover:bg-primary-400 text-white font-semibold rounded-xl py-2.5 transition-colors">
                Continuer →
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-zinc-300 mb-1.5">Nom du restaurant</label>
                <input
                  type="text"
                  value={restaurantName}
                  onChange={e => setRestaurantName(e.target.value)}
                  required
                  placeholder="Chez Ahmed"
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-zinc-50 placeholder-zinc-500 focus:outline-none focus:border-primary-500 transition-colors"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-300 mb-1.5">Téléphone / WhatsApp</label>
                <input
                  type="tel"
                  value={restaurantPhone}
                  onChange={e => setRestaurantPhone(e.target.value)}
                  placeholder="+212 6XX XXX XXX"
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-zinc-50 placeholder-zinc-500 focus:outline-none focus:border-primary-500 transition-colors"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-zinc-300 mb-1.5">Ville</label>
                  <select
                    value={restaurantCity}
                    onChange={e => setRestaurantCity(e.target.value)}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-zinc-50 focus:outline-none focus:border-primary-500 transition-colors"
                  >
                    {['Casablanca','Rabat','Marrakech','Fès','Tanger','Agadir','Meknès','Oujda'].map(city => (
                      <option key={city} value={city}>{city}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-300 mb-1.5">Adresse</label>
                  <input
                    type="text"
                    value={restaurantAddress}
                    onChange={e => setRestaurantAddress(e.target.value)}
                    placeholder="Quartier, Rue..."
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-zinc-50 placeholder-zinc-500 focus:outline-none focus:border-primary-500 transition-colors"
                  />
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep('account')}
                  className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-semibold rounded-xl py-2.5 transition-colors"
                >
                  ← Retour
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-primary-500 hover:bg-primary-400 disabled:opacity-50 text-white font-semibold rounded-xl py-2.5 transition-colors flex items-center justify-center gap-2"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  {loading ? 'Création...' : 'Créer mon compte'}
                </button>
              </div>
            </form>
          )}

          <p className="text-center text-zinc-500 text-sm mt-4">
            Déjà un compte ?{' '}
            <Link href="/fr/auth/login" className="text-primary-400 hover:text-primary-300 font-medium">
              Se connecter
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
