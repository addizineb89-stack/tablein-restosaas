import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'

// GET /api/dashboard?restaurant_id=... — stats du dashboard
export async function GET(request: NextRequest) {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const restaurantId = searchParams.get('restaurant_id')
  if (!restaurantId) return NextResponse.json({ error: 'restaurant_id requis' }, { status: 400 })

  const today = new Date().toISOString().split('T')[0]
  const monthStart = today.slice(0, 7) + '-01'

  const [
    { data: todayReservations },
    { data: monthReservations },
    { data: recentReservations },
    { data: subscription },
  ] = await Promise.all([
    // Réservations du jour
    supabase.from('reservations')
      .select('id, party_size, status')
      .eq('restaurant_id', restaurantId)
      .eq('reservation_date', today),

    // Réservations du mois
    supabase.from('reservations')
      .select('id, party_size, status')
      .eq('restaurant_id', restaurantId)
      .gte('reservation_date', monthStart),

    // 10 dernières réservations
    supabase.from('reservations')
      .select(`*, time_slots(start_time, end_time)`)
      .eq('restaurant_id', restaurantId)
      .order('created_at', { ascending: false })
      .limit(10),

    // Abonnement actuel
    supabase.from('subscriptions')
      .select(`*, subscription_plans(name, price_mad, max_reservations_per_month)`)
      .eq('restaurant_id', restaurantId)
      .single(),
  ])

  const todayTotal = todayReservations?.length ?? 0
  const todayGuests = todayReservations?.reduce((sum, r) => sum + r.party_size, 0) ?? 0
  const todayConfirmed = todayReservations?.filter(r => r.status === 'confirmed').length ?? 0
  const monthTotal = monthReservations?.length ?? 0
  const monthGuests = monthReservations?.reduce((sum, r) => sum + r.party_size, 0) ?? 0

  return NextResponse.json({
    stats: {
      today: { reservations: todayTotal, guests: todayGuests, confirmed: todayConfirmed },
      month: { reservations: monthTotal, guests: monthGuests },
    },
    recentReservations: recentReservations ?? [],
    subscription: subscription ?? null,
  })
}
