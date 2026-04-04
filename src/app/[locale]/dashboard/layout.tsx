'use client'

import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { LayoutDashboard, UtensilsCrossed, Settings, LogOut, CalendarDays, ChevronRight, ShoppingBag, Sparkles, CreditCard, Tag, TrendingUp, Gift } from 'lucide-react'
import { createClient } from '@/lib/supabase'
import NotificationsBell from '@/components/NotificationsBell'

type Restaurant = { id: string; name: string }

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null)

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/fr/auth/login'); return }
      const { data } = await supabase.from('restaurants').select('id, name').eq('owner_id', user.id).single()
      if (data) setRestaurant(data as Restaurant)
    }
    load()
  }, [router])

  async function handleLogout() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/fr/auth/login')
  }

  const nav = [
    { href: '/fr/dashboard', label: 'Overview', icon: LayoutDashboard, exact: true },
    { href: '/fr/dashboard/reservations', label: 'Réservations', icon: CalendarDays },
    { href: '/fr/dashboard/orders', label: 'Commandes', icon: ShoppingBag },
    { href: '/fr/dashboard/menu', label: 'Menu', icon: UtensilsCrossed },
    { href: '/fr/dashboard/promotions', label: 'Promotions', icon: Tag },
    { href: '/fr/dashboard/analytics', label: 'Analytics', icon: TrendingUp },
    { href: '/fr/dashboard/fidelite', label: 'Fidélité', icon: Gift },
    { href: '/fr/dashboard/import', label: 'Import AI', icon: Sparkles },
    { href: '/fr/dashboard/billing', label: 'Facturation', icon: CreditCard },
    { href: '/fr/dashboard/settings', label: 'Paramètres', icon: Settings },
  ]

  const initials = restaurant?.name?.slice(0, 1).toUpperCase() ?? 'R'

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col sm:flex-row">
      <aside className="w-full sm:w-64 bg-zinc-900 border-r border-zinc-800 p-6 flex flex-col gap-4 sm:sticky sm:top-0 sm:h-screen z-20">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 bg-primary-500 rounded-xl flex items-center justify-center font-bold text-white text-xl shrink-0">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-bold text-white leading-tight truncate">{restaurant?.name ?? '...'}</h2>
            <p className="text-xs text-zinc-500">Admin Dashboard</p>
          </div>
          <NotificationsBell restaurantId={restaurant?.id ?? null} />
        </div>

        <nav className="flex-1 flex sm:flex-col gap-1 overflow-x-auto sm:overflow-visible">
          {nav.map(({ href, label, icon: Icon, exact }) => {
            const active = exact ? pathname === href : pathname.startsWith(href)
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-xl font-medium whitespace-nowrap transition text-sm ${
                  active
                    ? 'bg-primary-500/10 text-primary-400'
                    : 'text-zinc-400 hover:text-white hover:bg-zinc-800/50'
                }`}
              >
                <Icon size={18} />
                {label}
                {active && <ChevronRight size={14} className="ml-auto opacity-50" />}
              </Link>
            )
          })}
        </nav>

        <div className="hidden sm:block pt-4 border-t border-zinc-800">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-4 py-2.5 w-full rounded-xl text-zinc-400 hover:text-red-400 hover:bg-red-500/10 transition font-medium text-sm"
          >
            <LogOut size={18} />
            Déconnexion
          </button>
        </div>
      </aside>

      <main className="flex-1 p-6 sm:p-10 overflow-x-hidden">
        {children}
      </main>
    </div>
  )
}
