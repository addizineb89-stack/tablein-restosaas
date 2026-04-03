import { type NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import createIntlMiddleware from 'next-intl/middleware'
import { routing } from './i18n/routing'

const intlMiddleware = createIntlMiddleware(routing)

// Routes qui nécessitent une authentification
const protectedRoutes = ['/dashboard']

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Extraire le locale du path (ex: /fr/dashboard → /dashboard)
  const pathnameWithoutLocale = pathname.replace(/^\/(fr|en|ar)/, '') || '/'

  // Vérifier si la route est protégée
  const isProtected = protectedRoutes.some(route =>
    pathnameWithoutLocale.startsWith(route)
  )

  if (isProtected) {
    let response = NextResponse.next({ request })

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll()
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) =>
              request.cookies.set(name, value)
            )
            response = NextResponse.next({ request })
            cookiesToSet.forEach(({ name, value, options }) =>
              response.cookies.set(name, value, options)
            )
          },
        },
      }
    )

    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      // Détecter le locale actuel pour la redirection
      const localeMatch = pathname.match(/^\/(fr|en|ar)/)
      const locale = localeMatch ? localeMatch[1] : 'fr'
      const redirectUrl = new URL(`/${locale}/auth/login`, request.url)
      redirectUrl.searchParams.set('redirect', pathname)
      return NextResponse.redirect(redirectUrl)
    }

    return response
  }

  // Appliquer le middleware i18n pour les autres routes
  return intlMiddleware(request)
}

export const config = {
  matcher: [
    '/',
    '/(fr|en|ar)/:path*',
    '/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
