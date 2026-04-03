import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'

// GET /api/reservations?restaurant_id=...&date=...&status=...
export async function GET(request: NextRequest) {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const restaurantId = searchParams.get('restaurant_id')
  const date = searchParams.get('date')
  const status = searchParams.get('status')

  if (!restaurantId) {
    return NextResponse.json({ error: 'restaurant_id requis' }, { status: 400 })
  }

  // Vérifier que le user est bien owner de ce restaurant
  const { data: restaurant } = await supabase
    .from('restaurants')
    .select('id')
    .eq('id', restaurantId)
    .eq('owner_id', user.id)
    .single()

  if (!restaurant) {
    return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })
  }

  let query = supabase
    .from('reservations')
    .select(`
      *,
      time_slots (start_time, end_time)
    `)
    .eq('restaurant_id', restaurantId)
    .order('reservation_date', { ascending: true })
    .order('created_at', { ascending: false })

  if (date) query = query.eq('reservation_date', date)
  if (status) query = query.eq('status', status)

  const { data, error } = await query

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json(data)
}

// PATCH /api/reservations — mettre à jour le statut d'une réservation
export async function PATCH(request: NextRequest) {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  const body = await request.json()
  const { id, status } = body

  if (!id || !status) {
    return NextResponse.json({ error: 'id et status requis' }, { status: 400 })
  }

  const validStatuses = ['pending', 'confirmed', 'cancelled', 'no_show', 'completed']
  if (!validStatuses.includes(status)) {
    return NextResponse.json({ error: 'Statut invalide' }, { status: 400 })
  }

  // RLS s'assure que seul le owner peut modifier
  const { data, error } = await supabase
    .from('reservations')
    .update({ status })
    .eq('id', id)
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json(data)
}
