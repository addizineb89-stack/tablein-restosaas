import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabase = () => createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

// GET /api/reviews?restaurant_id=xxx
export async function GET(request: NextRequest) {
  const restaurant_id = request.nextUrl.searchParams.get('restaurant_id')
  if (!restaurant_id) return NextResponse.json({ error: 'restaurant_id requis' }, { status: 400 })

  const { data, error } = await supabase()
    .from('reviews')
    .select('id, reviewer_name, rating, comment, created_at')
    .eq('restaurant_id', restaurant_id)
    .order('created_at', { ascending: false })
    .limit(50)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ reviews: data ?? [] })
}

// POST /api/reviews
// Body: { restaurant_id, reviewer_name, rating, comment }
export async function POST(request: NextRequest) {
  const { restaurant_id, reviewer_name, rating, comment } = await request.json()

  if (!restaurant_id || !reviewer_name || !rating) {
    return NextResponse.json({ error: 'Champs requis manquants' }, { status: 400 })
  }
  if (rating < 1 || rating > 5) {
    return NextResponse.json({ error: 'Note entre 1 et 5' }, { status: 400 })
  }
  if (reviewer_name.trim().length < 2) {
    return NextResponse.json({ error: 'Nom trop court' }, { status: 400 })
  }

  const { data, error } = await supabase()
    .from('reviews')
    .insert({ restaurant_id, reviewer_name: reviewer_name.trim(), rating, comment: comment?.trim() || null })
    .select('id, reviewer_name, rating, comment, created_at')
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ review: data })
}
