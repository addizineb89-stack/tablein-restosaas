import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const ADMIN_SECRET = process.env.ADMIN_SECRET ?? 'admin1234'

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}))
  const secret = body.secret ?? request.headers.get('x-admin-secret')

  if (secret !== ADMIN_SECRET) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  // Fetch the demo restaurants we created
  const { data: restaurants, error: restoErr } = await supabase
    .from('restaurants')
    .select('id, name, cuisine_tags')
    .eq('is_active', true)
    .order('created_at', { ascending: true })
    .limit(20)

  if (restoErr || !restaurants || restaurants.length === 0) {
    return NextResponse.json({ error: 'No restaurants found', details: restoErr?.message }, { status: 400 })
  }

  const today = new Date()
  const fmt = (d: Date) => d.toISOString().split('T')[0]

  const in2days = new Date(today); in2days.setDate(today.getDate() + 2)
  const in7days = new Date(today); in7days.setDate(today.getDate() + 7)
  const in14days = new Date(today); in14days.setDate(today.getDate() + 14)
  const in30days = new Date(today); in30days.setDate(today.getDate() + 30)

  // Find restaurants by cuisine for targeted promotions
  const findByCuisine = (cuisines: string[]) =>
    restaurants.find(r => cuisines.some(c => (r.cuisine_tags as string[])?.includes(c)))

  const moroccan = findByCuisine(['Marocain', 'Traditionnel'])
  const burger = findByCuisine(['Burger'])
  const sushi = findByCuisine(['Sushi', 'Japonais'])
  const veggie = findByCuisine(['Végétarien', 'Vegan'])
  const pizza = findByCuisine(['Pizza'])

  const promos = [
    moroccan && {
      restaurant_id: moroccan.id,
      title: '🎉 Menu découverte -20%',
      description: 'Profitez de 20% de réduction sur tout le menu. Idéal pour découvrir notre cuisine marocaine authentique.',
      promo_type: 'percentage',
      discount_value: 20,
      start_date: fmt(today),
      end_date: fmt(in14days),
      status: 'active',
      active_days: ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'],
      image_url: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=800&q=80',
    },
    burger && {
      restaurant_id: burger.id,
      title: '🍔 Burger + Frites à 69 Dh',
      description: 'Offre spéciale midi : notre Smash Burger signature avec frites et boisson à seulement 69 Dh. Valable du lundi au vendredi 11h-15h.',
      promo_type: 'fixed_price',
      discount_value: 69,
      start_date: fmt(today),
      end_date: fmt(in30days),
      status: 'active',
      active_days: ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'],
      active_hours_start: '11:00',
      active_hours_end: '15:00',
      image_url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800&q=80',
    },
    sushi && {
      restaurant_id: sushi.id,
      title: '🍣 Happy Hour Sushi -30%',
      description: 'Tous les soirs de 18h à 20h : -30% sur tous les rolls et makis. La meilleure offre sushi de Casablanca !',
      promo_type: 'percentage',
      discount_value: 30,
      start_date: fmt(today),
      end_date: fmt(in2days),
      status: 'active',
      active_days: ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'],
      active_hours_start: '18:00',
      active_hours_end: '20:00',
      image_url: 'https://images.unsplash.com/photo-1553621042-f6e147245754?w=800&q=80',
    },
    veggie && {
      restaurant_id: veggie.id,
      title: '🌿 Menu Vegan Complet à 99 Dh',
      description: 'Bowl + jus pressé + dessert vegan à seulement 99 Dh. Profitez de nos ingrédients bio locaux à prix exceptionnel.',
      promo_type: 'fixed_price',
      discount_value: 99,
      start_date: fmt(today),
      end_date: fmt(in7days),
      status: 'active',
      active_days: ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'],
      image_url: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=800&q=80',
    },
    pizza && {
      restaurant_id: pizza.id,
      title: '🍕 2 Pizzas achetées = 1 offerte',
      description: 'Commandez 2 pizzas et obtenez la 3ème gratuite ! Valable tous les jours de 12h à 22h. Idéal pour partager en famille ou entre amis.',
      promo_type: 'special',
      discount_value: null,
      start_date: fmt(today),
      end_date: fmt(in14days),
      status: 'active',
      active_days: ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'],
      image_url: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=800&q=80',
    },
  ].filter(Boolean)

  if (promos.length === 0) {
    return NextResponse.json({ error: 'No matching restaurants for promotions' }, { status: 400 })
  }

  const { data, error } = await supabase.from('promotions').insert(promos).select('id, title')

  if (error) {
    return NextResponse.json({ error: error.message, hint: error.hint }, { status: 500 })
  }

  return NextResponse.json({
    success: true,
    promotions_created: data?.length ?? 0,
    promotions: data,
  })
}
