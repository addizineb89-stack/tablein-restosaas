import Link from 'next/link'
import { Check, Zap, Building2, Globe, Gift } from 'lucide-react'

const PLANS = [
  {
    name: 'Starter',
    key: 'starter',
    price: 299,
    icon: Zap,
    popular: false,
    description: 'Idéal pour démarrer votre présence en ligne.',
    features: [
      'Page restaurant publique',
      'Réservations en ligne',
      "Jusqu'à 100 réservations/mois",
      "Jusqu'à 20 plats au menu",
      'Dashboard basique',
      'Support email',
    ],
  },
  {
    name: 'Pro',
    key: 'pro',
    price: 599,
    icon: Building2,
    popular: true,
    description: 'Pour les restaurants avec un volume régulier.',
    features: [
      'Tout Starter inclus',
      "Jusqu'à 500 réservations/mois",
      'Menu illimité',
      'Notifications SMS clients',
      'Dashboard avancé & analytics',
      'Support prioritaire',
    ],
  },
  {
    name: 'Enterprise',
    key: 'enterprise',
    price: 999,
    icon: Globe,
    popular: false,
    description: 'Pour les chaînes et groupes de restaurants.',
    features: [
      'Tout Pro inclus',
      'Réservations illimitées',
      'Multi-branches',
      'Accès API',
      'Rapports personnalisés',
      'Manager dédié',
    ],
  },
]

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50">
      {/* Free launch banner */}
      <div className="bg-gradient-to-r from-green-500/20 to-emerald-500/20 border-b border-green-500/20 py-4 px-4 text-center">
        <div className="flex items-center justify-center gap-2 text-green-400 font-semibold text-sm">
          <Gift className="w-4 h-4" />
          Tablein est actuellement <span className="underline">100% GRATUIT</span> pendant notre phase de lancement
        </div>
      </div>

      {/* Header */}
      <div className="text-center pt-16 pb-10 px-4">
        <div className="inline-flex items-center gap-2 bg-green-500/10 border border-green-500/20 rounded-full px-4 py-1.5 text-green-400 text-sm font-medium mb-6">
          <Gift className="w-3.5 h-3.5" /> Phase de lancement — Accès gratuit
        </div>
        <h1 className="text-4xl sm:text-5xl font-bold mb-4">
          Gratuit pendant le lancement
        </h1>
        <p className="text-zinc-400 text-lg max-w-2xl mx-auto">
          Tablein est actuellement <strong className="text-white">100% gratuit</strong> pour tous les restaurateurs.
          Inscrivez-vous maintenant et profitez de toutes les fonctionnalités sans aucun engagement.
        </p>
        <Link
          href="/fr/auth/register"
          className="inline-flex items-center gap-2 mt-8 bg-green-500 hover:bg-green-400 text-white font-bold px-8 py-4 rounded-2xl transition text-lg"
        >
          <Gift className="w-5 h-5" />
          Commencer gratuitement — Maintenant
        </Link>
        <p className="text-zinc-500 text-sm mt-3">Aucune carte bancaire requise · Accès immédiat</p>
      </div>

      {/* Plans — future pricing */}
      <div className="max-w-5xl mx-auto px-4 pb-20">
        <div className="text-center mb-8">
          <p className="text-zinc-500 text-sm">Les plans ci-dessous seront disponibles après la phase de lancement</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 opacity-60">
          {PLANS.map(plan => (
            <div
              key={plan.key}
              className={`relative bg-zinc-900 rounded-3xl border p-8 flex flex-col ${
                plan.popular ? 'border-zinc-600' : 'border-zinc-800'
              }`}
            >
              {/* Bientôt badge */}
              <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                <span className="bg-zinc-700 text-zinc-300 text-xs font-bold px-4 py-1.5 rounded-full">
                  Bientôt
                </span>
              </div>

              <div className="w-12 h-12 rounded-2xl bg-zinc-800 flex items-center justify-center mb-4">
                <plan.icon className="w-6 h-6 text-zinc-400" />
              </div>

              <h2 className="text-xl font-bold mb-1">{plan.name}</h2>
              <p className="text-zinc-500 text-sm mb-6">{plan.description}</p>

              <div className="mb-6">
                <span className="text-4xl font-bold">{plan.price}</span>
                <span className="text-zinc-400 ml-1">MAD/mois</span>
              </div>

              <ul className="space-y-3 mb-8 flex-1">
                {plan.features.map(feature => (
                  <li key={feature} className="flex items-start gap-3 text-sm text-zinc-400">
                    <Check className="w-4 h-4 mt-0.5 shrink-0 text-zinc-500" />
                    {feature}
                  </li>
                ))}
              </ul>

              <button
                disabled
                className="w-full text-center py-3 rounded-xl font-semibold bg-zinc-800 text-zinc-500 cursor-not-allowed"
              >
                Bientôt disponible
              </button>
            </div>
          ))}
        </div>

        {/* FAQ */}
        <div className="mt-16 text-center">
          <h3 className="text-2xl font-bold mb-8">Questions fréquentes</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-left max-w-3xl mx-auto">
            {[
              { q: 'Combien de temps dure la phase gratuite ?', a: "Nous ne fixons pas de date d'expiration pour l'instant. Vous serez prévenus bien à l'avance avant tout changement." },
              { q: 'Dois-je entrer une carte bancaire ?', a: "Non. L'inscription est 100% gratuite, sans carte bancaire, sans engagement." },
              { q: 'Quelles fonctionnalités sont incluses ?', a: 'Toutes : page restaurant, réservations, menu, analytics, programme fidélité, dashboard complet.' },
              { q: 'Que se passe-t-il après le lancement ?', a: 'Les restaurateurs inscrits pendant la phase de lancement bénéficieront de conditions préférentielles.' },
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
