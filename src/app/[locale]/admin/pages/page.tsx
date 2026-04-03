'use client'

import Link from 'next/link'
import { ExternalLink } from 'lucide-react'

const PAGES = [
  {
    category: '👥 Clients (sans inscription)',
    items: [
      { name: 'Accueil / Recherche restaurants', url: '/fr/restaurants', desc: 'Page principale publique' },
      { name: 'Exemple restaurant', url: '/fr/restaurants', desc: 'Cliquez sur un restaurant pour voir sa page' },
    ]
  },
  {
    category: '🔐 Authentification',
    items: [
      { name: 'Inscription restaurateur', url: '/fr/auth/register', desc: 'Créer un compte' },
      { name: 'Connexion', url: '/fr/auth/login', desc: 'Se connecter' },
    ]
  },
  {
    category: '📊 Dashboard restaurateur',
    items: [
      { name: 'Dashboard principal', url: '/fr/dashboard', desc: 'Vue générale, stats, commandes récentes' },
      { name: 'Gérer le menu', url: '/fr/dashboard/menu', desc: 'Ajouter/modifier les plats' },
      { name: 'Commandes en ligne', url: '/fr/dashboard/orders', desc: 'Voir et gérer les commandes' },
      { name: 'Réservations', url: '/fr/dashboard/reservations', desc: 'Tables réservées' },
      { name: 'Paramètres restaurant', url: '/fr/dashboard/settings', desc: 'Nom, adresse, photos, coordonnées GPS' },
      { name: 'Facturation / Abonnement', url: '/fr/dashboard/billing', desc: 'Plan actuel, paiement' },
    ]
  },
  {
    category: '💳 Paiement',
    items: [
      { name: 'Choisir un plan', url: '/fr/pricing', desc: 'Plans et tarifs' },
      { name: 'Succès paiement', url: '/fr/payment/success', desc: 'Page après paiement réussi' },
      { name: 'Échec paiement', url: '/fr/payment/fail', desc: 'Page après paiement échoué' },
    ]
  },
  {
    category: '⚙️ Admin (import données)',
    items: [
      { name: 'Pipeline complet', url: '/fr/admin/pipeline', desc: 'Apify + Firecrawl + Gemini AI' },
      { name: '✨ Enrichissement', url: '/fr/admin/enrich', desc: 'Compléter les données manquantes (photo, desc, prix...)' },
      { name: 'Import OpenStreetMap', url: '/fr/admin/import', desc: 'Import gratuit OSM' },
      { name: 'Seed (données test)', url: '/fr/admin/seed', desc: 'Générer des données de test' },
    ]
  },
  {
    category: '🔌 API (pour développeurs)',
    items: [
      { name: 'Recherche globale', url: '/api/search/global?q=couscous', desc: 'GET ?q=couscous&cuisine=Marocain' },
      { name: 'Restaurants liste', url: '/api/search/global', desc: 'Tous les restaurants actifs' },
    ]
  },
]

export default function PagesTestPage() {
  return (
    <div className="min-h-screen bg-zinc-950 p-4">
      <div className="max-w-2xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Toutes les pages</h1>
          <p className="text-zinc-500 text-sm mt-1">Cliquez pour tester chaque section</p>
        </div>

        {PAGES.map(section => (
          <div key={section.category} className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-zinc-800 bg-zinc-800/50">
              <p className="font-semibold text-white text-sm">{section.category}</p>
            </div>
            <div className="divide-y divide-zinc-800">
              {section.items.map(page => (
                <a
                  key={page.url}
                  href={page.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between px-4 py-3 hover:bg-zinc-800/50 transition group"
                >
                  <div>
                    <p className="text-white text-sm font-medium group-hover:text-primary-400 transition">{page.name}</p>
                    <p className="text-zinc-500 text-xs mt-0.5">{page.desc}</p>
                    <p className="text-zinc-600 text-[10px] font-mono mt-0.5">{page.url}</p>
                  </div>
                  <ExternalLink size={14} className="text-zinc-600 group-hover:text-primary-400 transition shrink-0 ml-3" />
                </a>
              ))}
            </div>
          </div>
        ))}

        <div className="bg-primary-500/10 border border-primary-500/20 rounded-2xl p-4 text-center">
          <p className="text-primary-400 text-sm font-medium">
            🌐 URL de l'application : <a href="https://tablein-restosaas.vercel.app" target="_blank" className="underline">tablein-restosaas.vercel.app</a>
          </p>
        </div>
      </div>
    </div>
  )
}
