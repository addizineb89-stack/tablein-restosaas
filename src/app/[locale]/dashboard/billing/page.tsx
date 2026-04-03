'use client'

import { useState, useEffect } from 'react'
import { CreditCard, CheckCircle, Clock, AlertCircle, Loader2, Zap, ChevronRight } from 'lucide-react'
import { createClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'

type Subscription = {
  id: string
  status: 'trial' | 'active' | 'past_due' | 'cancelled'
  current_period_end: string | null
  trial_ends_at: string | null
  plan_id: string
}

type Plan = {
  id: string
  name: string
  price_mad: number
  features: string[]
}

type Payment = {
  id: string
  order_id: string
  type: string
  plan: string | null
  amount: number
  status: string
  paid_at: string | null
  created_at: string
}

const PLAN_LABELS: Record<string, string> = { starter: 'Starter', pro: 'Pro', enterprise: 'Enterprise' }
const STATUS_CONFIG = {
  trial:     { label: 'Essai gratuit', classes: 'bg-yellow-500/10 text-yellow-400', icon: Clock },
  active:    { label: 'Actif',         classes: 'bg-green-500/10 text-green-400',  icon: CheckCircle },
  past_due:  { label: 'Impayé',        classes: 'bg-red-500/10 text-red-400',      icon: AlertCircle },
  cancelled: { label: 'Annulé',        classes: 'bg-zinc-500/10 text-zinc-400',    icon: AlertCircle },
}

export default function BillingPage() {
  const router = useRouter()
  const [subscription, setSubscription] = useState<Subscription | null>(null)
  const [plans, setPlans] = useState<Plan[]>([])
  const [payments, setPayments] = useState<Payment[]>([])
  const [loading, setLoading] = useState(true)
  const [currentPlan, setCurrentPlan] = useState<Plan | null>(null)

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data: resto } = await supabase
        .from('restaurants')
        .select('id')
        .eq('owner_id', user.id)
        .single()

      if (!resto) { setLoading(false); return }
      const restoId = (resto as { id: string }).id

      const [{ data: sub }, { data: plansData }, { data: paymentsData }] = await Promise.all([
        supabase.from('subscriptions').select('*').eq('restaurant_id', restoId).single(),
        supabase.from('subscription_plans').select('*').eq('is_active', true),
        supabase.from('payments').select('*').eq('restaurant_id', restoId).order('created_at', { ascending: false }).limit(10),
      ])

      const s = sub as Subscription | null
      const ps = plansData as Plan[] | null ?? []
      setSubscription(s)
      setPlans(ps)
      setPayments((paymentsData as Payment[] | null) ?? [])

      if (s) {
        const found = ps.find(p => p.id === s.plan_id)
        if (found) setCurrentPlan(found)
      }
      setLoading(false)
    }
    load()
  }, [])

  function goToCheckout(type: string, plan?: string) {
    const url = `/fr/payment/checkout?type=${type}${plan ? `&plan=${plan}` : ''}`
    router.push(url)
  }

  const daysLeft = subscription?.current_period_end
    ? Math.max(0, Math.ceil((new Date(subscription.current_period_end).getTime() - Date.now()) / 86400000))
    : subscription?.trial_ends_at
      ? Math.max(0, Math.ceil((new Date(subscription.trial_ends_at).getTime() - Date.now()) / 86400000))
      : 0

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <Loader2 className="w-8 h-8 text-primary-400 animate-spin" />
    </div>
  )

  const statusCfg = subscription ? STATUS_CONFIG[subscription.status] : null
  const StatusIcon = statusCfg?.icon ?? Clock

  return (
    <div className="max-w-3xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold text-white mb-1 flex items-center gap-3">
          <CreditCard className="text-primary-400" size={28} />
          Facturation
        </h1>
        <p className="text-zinc-400 text-sm">Gérez votre abonnement et vos paiements</p>
      </div>

      {/* Current subscription status */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
        <h3 className="font-semibold text-white mb-4">Abonnement actuel</h3>
        {subscription ? (
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-lg font-bold text-white capitalize">
                  {currentPlan ? PLAN_LABELS[currentPlan.name] ?? currentPlan.name : 'Plan inconnu'}
                </span>
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${statusCfg?.classes}`}>
                  <StatusIcon size={10} />
                  {statusCfg?.label}
                </span>
              </div>
              {currentPlan && (
                <p className="text-2xl font-bold text-primary-400">{currentPlan.price_mad} MAD<span className="text-sm text-zinc-500 font-normal">/mois</span></p>
              )}
              <p className="text-zinc-500 text-sm mt-1">
                {subscription.status === 'trial'
                  ? `Essai se termine dans ${daysLeft} jour${daysLeft !== 1 ? 's' : ''}`
                  : subscription.status === 'active'
                    ? `Renouvellement dans ${daysLeft} jour${daysLeft !== 1 ? 's' : ''}`
                    : 'Abonnement inactif'}
              </p>
            </div>
            <button
              onClick={() => goToCheckout('subscription', currentPlan?.name ?? 'pro')}
              className="bg-primary-500 hover:bg-primary-400 text-white px-5 py-2.5 rounded-xl font-medium text-sm transition flex items-center gap-2 shrink-0"
            >
              <Zap size={14} />
              {subscription.status === 'active' ? 'Renouveler' : 'Activer l\'abonnement'}
            </button>
          </div>
        ) : (
          <div className="text-zinc-500 text-sm">
            Aucun abonnement actif. Choisissez un plan ci-dessous.
          </div>
        )}
      </div>

      {/* Plans */}
      <div>
        <h3 className="font-semibold text-white mb-4">Changer de plan</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {plans.map(plan => {
            const isCurrentPlan = currentPlan?.id === plan.id
            const features = Array.isArray(plan.features) ? plan.features : JSON.parse(plan.features as unknown as string)
            return (
              <div
                key={plan.id}
                className={`bg-zinc-900 border rounded-2xl p-5 relative ${
                  isCurrentPlan ? 'border-primary-500/50' : 'border-zinc-800'
                }`}
              >
                {isCurrentPlan && (
                  <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-primary-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap">
                    Plan actuel
                  </div>
                )}
                <p className="font-bold text-white capitalize mb-1">{PLAN_LABELS[plan.name] ?? plan.name}</p>
                <p className="text-2xl font-bold text-primary-400 mb-3">
                  {plan.price_mad} <span className="text-sm text-zinc-500 font-normal">MAD/mois</span>
                </p>
                <ul className="space-y-1.5 mb-4">
                  {features.slice(0, 4).map((f: string, i: number) => (
                    <li key={i} className="flex items-center gap-2 text-xs text-zinc-400">
                      <CheckCircle size={11} className="text-primary-500 shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
                <button
                  onClick={() => goToCheckout('subscription', plan.name)}
                  className={`w-full py-2 rounded-xl text-sm font-medium transition flex items-center justify-center gap-1 ${
                    isCurrentPlan
                      ? 'bg-zinc-800 text-zinc-400 cursor-default'
                      : 'bg-primary-500/10 hover:bg-primary-500/20 text-primary-400'
                  }`}
                  disabled={isCurrentPlan}
                >
                  {isCurrentPlan ? 'Plan actuel' : 'Choisir ce plan'} <ChevronRight size={13} />
                </button>
              </div>
            )
          })}
        </div>
      </div>

      {/* Setup fee */}
      <div className="bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-amber-500/20 rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex-1">
            <h3 className="font-bold text-white mb-1">🚀 Setup clé-en-main</h3>
            <p className="text-zinc-400 text-sm">Notre équipe configure votre restaurant à votre place : import Google Maps, création du menu, configuration complète.</p>
          </div>
          <div className="shrink-0 text-right sm:text-left">
            <p className="text-2xl font-bold text-amber-400">500 MAD<span className="text-sm text-zinc-500 font-normal"> unique</span></p>
            <button
              onClick={() => goToCheckout('setup')}
              className="mt-2 bg-amber-500 hover:bg-amber-400 text-white px-4 py-2 rounded-xl text-sm font-medium transition"
            >
              Commander le setup
            </button>
          </div>
        </div>
      </div>

      {/* Payment history */}
      {payments.length > 0 && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-zinc-800">
            <h3 className="font-semibold text-white">Historique des paiements</h3>
          </div>
          <div className="divide-y divide-zinc-800/50">
            {payments.map(p => (
              <div key={p.id} className="px-5 py-3.5 flex items-center gap-4">
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-white font-medium">
                    {p.type === 'setup' ? 'Setup clé-en-main' : `Abonnement ${PLAN_LABELS[p.plan ?? ''] ?? p.plan}`}
                  </p>
                  <p className="text-xs text-zinc-500">
                    {new Date(p.created_at).toLocaleDateString('fr-MA')} · Réf: {p.order_id.slice(0, 16)}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-bold text-white">{p.amount} MAD</p>
                  <span className={`text-xs font-medium ${
                    p.status === 'paid' ? 'text-green-400' :
                    p.status === 'failed' ? 'text-red-400' : 'text-yellow-400'
                  }`}>
                    {p.status === 'paid' ? '✓ Payé' : p.status === 'failed' ? '✗ Échoué' : '⏳ En attente'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
