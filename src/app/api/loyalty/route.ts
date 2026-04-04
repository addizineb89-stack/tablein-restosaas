import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const sb = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

// GET /api/loyalty?phone=+212612345678
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const phone = searchParams.get('phone')
  const restaurantId = searchParams.get('restaurant_id')

  if (!phone) return NextResponse.json({ error: 'phone required' }, { status: 400 })

  try {
    // Total points per restaurant
    const { data: pointsData } = await sb
      .from('loyalty_points')
      .select('restaurant_id, points, action_type, created_at')
      .eq('phone', phone)
      .order('created_at', { ascending: false })

    // Group by restaurant
    const byRestaurant: Record<string, number> = {}
    for (const row of pointsData ?? []) {
      if (row.restaurant_id) {
        byRestaurant[row.restaurant_id] = (byRestaurant[row.restaurant_id] || 0) + row.points
      }
    }

    const totalPoints = Object.values(byRestaurant).reduce((a, b) => a + b, 0)

    // Rewards available
    let rewards = []
    if (restaurantId) {
      const { data } = await sb
        .from('loyalty_rewards')
        .select('*')
        .eq('restaurant_id', restaurantId)
        .eq('is_active', true)
        .order('points_required')
      rewards = data ?? []
    }

    return NextResponse.json({
      points: pointsData ?? [],
      byRestaurant,
      totalPoints,
      rewards,
    })
  } catch {
    return NextResponse.json({ error: 'DB error' }, { status: 500 })
  }
}

// POST /api/loyalty
export async function POST(request: NextRequest) {
  const body = await request.json()
  const { action, phone, restaurant_id, amount_mad, prenom } = body

  if (!phone) return NextResponse.json({ error: 'phone required' }, { status: 400 })

  try {
    let points = 0
    let action_type = action

    switch (action) {
      case 'register':
      case 'first_visit':
        // Check if already registered (first_visit bonus only once per restaurant)
        if (restaurant_id) {
          const { count } = await sb.from('loyalty_points')
            .select('*', { count: 'exact', head: true })
            .eq('phone', phone).eq('restaurant_id', restaurant_id).eq('action_type', 'first_visit')
          if ((count ?? 0) === 0) {
            points = 100
            action_type = 'first_visit'
          }
        }
        break
      case 'reservation':
        points = 50
        action_type = 'reservation'
        break
      case 'review':
        points = 20
        action_type = 'review'
        break
      case 'order':
        points = Math.floor((amount_mad || 0) / 10)
        action_type = 'order'
        break
    }

    if (points > 0 && restaurant_id) {
      const { error } = await sb.from('loyalty_points').insert({
        phone, restaurant_id, points, action_type,
      })
      if (error) throw error
    }

    return NextResponse.json({ success: true, points_earned: points, prenom })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
