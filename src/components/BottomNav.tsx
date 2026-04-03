'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Search, Home, Heart, User, Globe, Tag } from 'lucide-react'

const NAV_ITEMS = [
  { segment: '', icon: Home, label: { fr: 'Accueil', ar: 'الرئيسية' } },
  { segment: 'restaurants', icon: Search, label: { fr: 'Restaurants', ar: 'مطاعم' } },
  { segment: 'favoris', icon: Heart, label: { fr: 'Favoris', ar: 'مفضلة' } },
  { segment: 'promotions', icon: Tag, label: { fr: 'Promos', ar: 'عروض' } },
  { segment: 'auth/login', icon: User, label: { fr: 'Pro', ar: 'حسابي' } },
]

export default function BottomNav() {
  const pathname = usePathname()
  const router = useRouter()

  // Detect current locale from pathname
  const locale = pathname.startsWith('/ar') ? 'ar' : 'fr'
  const otherLocale = locale === 'fr' ? 'ar' : 'fr'

  function toggleLocale() {
    // Replace /fr/ → /ar/ or /ar/ → /fr/ in current URL
    const newPath = pathname.replace(`/${locale}`, `/${otherLocale}`)
    router.push(newPath)
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-zinc-900/95 backdrop-blur-md border-t border-zinc-800 safe-area-pb">
      <div className="flex items-center justify-around px-2 py-2 max-w-lg mx-auto">
        {NAV_ITEMS.map((item) => {
          const href = `/${locale}/${item.segment}`
          const basePath = `/${locale}/${item.segment}`
          const isActive = item.segment === '' ? pathname === `/${locale}` || pathname === `/${locale}/` : pathname.startsWith(`/${locale}/${item.segment.split('?')[0]}`)
          return (
            <Link
              key={item.segment}
              href={href}
              className={`flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl transition ${
                isActive ? 'text-primary-400' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <item.icon size={22} className={isActive ? 'fill-primary-400/20' : ''} />
              <span className="text-[10px] font-medium">{item.label[locale as 'fr' | 'ar']}</span>
            </Link>
          )
        })}
        {/* Language switcher */}
        <button
          onClick={toggleLocale}
          className="flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl transition text-zinc-500 hover:text-zinc-300"
          title={otherLocale === 'ar' ? 'عربية' : 'Français'}
        >
          <Globe size={22} />
          <span className="text-[10px] font-medium">{locale === 'fr' ? 'عربية' : 'FR'}</span>
        </button>
      </div>
    </nav>
  )
}
