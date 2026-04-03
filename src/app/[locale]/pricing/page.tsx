import Link from 'next/link'
import { Check, Zap, Building2, Globe } from 'lucide-react'

const PLANS = [
  {
    name: 'Starter',
    key: 'starter',
    price: 299,
    icon: Zap,
    color: 'zinc',
    description: 'Idéal pour démarrer votre présence en ligne.',
    features: [
      'Page restaurant publique',
      'Réservations en ligne',
      "Jusqu'à 100 réservations/mois",
      'Jusqu\'à 20 plats au menu',
      'Dashboard basique',
      'Support email',
    ],
  },
  {
    name: 'Pro',
    key: 'pro',
    price: 599,
    icon: Building2,
    color: 'primary',
    popular: true,
    description: 'Pour les restaurants avec un volume régulier.',
    features: [
      'Tout Starter inclus',
      "Jusqu'à 500 réservations/mois",
      'Menu illimité',
      'Notifications SMS clients',
      'Dashboard avancé & analytics',
      'Gestion des créneaux avancée',
      'Support prioritaire',
    ],
  },
  {
    name: 'Enterprise',
    key: 'enterprise',
    price: 999,
    icon: Globe,
    color: 'zinc',
    description: 'Pour les chaînes et groupes de restaurants.',
    features: [
      'Tout Pro inclus',
      'Réservations illimitées',
      'Multi-branches',
      'Accès API',
      'Rapports personnalisés',
      'Manager dédié',
      'SLA garanti 99.9%',
    ],
  },
]

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50">
      {/* Header */}
      <div className="text-center pt-20 pb-12 px-4">
        <div className="inline-flex items-center gap-2 bg-primary-500/10 border border-primary-500/20 rounded-full px-4 py-1.5 text-primary-400 text-sm font-medium mb-6">
          <Zap className="w-3.5 h-3.5" /> 14 jours d&apos;essai gratuit — sans carte bancaire
        </div>
        <h1 className="text-4xl sm:text-5xl font-bold mb-4">
          Tarifs simples &amp; transparents
        </h1>
        <p className="text-zinc-400 text-lg max-w-xl mx-auto">
          Un abonnement mensuel fixe par restaurant. Pas de commission, pas de surprise.
        </p>
      </div>

      {/* Plans */}
      <div className="max-w-5xl mx-auto px-4 pb-20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PLANS.map(plan => (
            <div
              key={plan.key}
              className={`relative bg-zinc-900 rounded-3xl border p-8 flex flex-col ${
                plan.popular
                  ? 'border-primary-500 shadow-lg shadow-primary-500/10'
                  : 'border-zinc-800'
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                  <span className="bg-primary-500 text-white text-xs font-bold px-4 py-1.5 rounded-full">
                    Le plus populaire
                  </span>
                </div>
              )}

              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-4 ${
                plan.popular ? 'bg-primary-500/10' : 'bg-zinc-800'
              }`}>
                <plan.icon className={`w-6 h-6 ${plan.popular ? 'text-primary-400' : 'text-zinc-400'}`} />
              </div>

              <h2 className="text-xl font-bold mb-1">{plan.name}</h2>
              <p className="text-zinc-500 text-sm mb-6">{plan.description}</p>

              <div className="mb-6">
                <span className="text-4xl font-bold">{plan.price}</span>
                <span className="text-zinc-400 ml-1">MAD/mois</span>
              </div>

              <ul className="space-y-3 mb-8 flex-1">
                {plan.features.map(feature => (
                  <li key={feature} className="flex items-start gap-3 text-sm text-zinc-300">
                    <Check className={`w-4 h-4 mt-0.5 shrink-0 ${plan.popular ? 'text-primary-400' : 'text-zinc-400'}`} />
                    {feature}
                  </li>
                ))}
              </ul>

              <Link
                href="/fr/auth/register"
                className={`w-full text-center py-3 rounded-xl font-semibold transition ${
                  plan.popular
                    ? 'bg-primary-500 hover:bg-primary-400 text-white'
                    : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200'
                }`}
              >
                Commencer l&apos;essai gratuit
              </Link>
            </div>
          ))}
        </div>

        {/* FAQ rapide */}
        <div className="mt-16 text-center">
          <h3 className="text-2xl font-bold mb-8">Questions fréquentes</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-left max-w-3xl mx-auto">
            {[
              { q: 'Est-ce que je peux changer de plan ?', a: 'Oui, vous pouvez upgrader ou downgrader à tout moment depuis votre dashboard.' },
              { q: "Comment fonctionne l'essai gratuit ?", a: '14 jours complets sans carte bancaire. Accès à toutes les fonctionnalités du plan Starter.' },
              { q: 'Y a-t-il des frais cachés ?', a: 'Non. Le prix affiché est le prix final. Aucune commission sur les réservations.' },
              { q: 'Comment sont gérés les paiements ?', a: 'Paiement mensuel sécurisé via carte bancaire ou virement. Facture disponible depuis votre espace.' },
            ].map(item => (
              <div key={item.q} className="bg-zinc-900 rounded-2xl border border-zinc-800 p-5">
                <p className="font-semibold text-zinc-200 mb-2">{item.q}</p>
                <p className="text-zinc-500 text-sm">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
