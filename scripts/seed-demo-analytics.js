// Seeds 90 days of fake analytics + loyalty demo data
const { createClient } = require('@supabase/supabase-js');

const sb = createClient(
  'https://jecysqnbvmprcmkmfxwj.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImplY3lzcW5idm1wcmNta21meHdqIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3NDI3NTA0MSwiZXhwIjoyMDg5ODUxMDQxfQ.g4l0z1YwB9Cbze0JOvLN056qfbb0oSbAZpWbJEQsJ0g'
);

const TARGET_RESTAURANTS = ['La Sqala', "Rick's Cafe", 'Le Cabestan', 'Seven 7 Days'];
const DEMO_PHONES = ['+212612345678', '+212623456789', '+212634567890', '+212645678901', '+212656789012'];

function randomInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function randomFrom(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

// Peak hours: lunch 12-14, dinner 19-22
function randomHour() {
  const r = Math.random();
  if (r < 0.35) return randomInt(12, 14);
  if (r < 0.7) return randomInt(19, 22);
  return randomInt(10, 23);
}

function randomDate(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(randomHour(), randomInt(0, 59), 0, 0);
  return d.toISOString();
}

async function seed() {
  // Find target restaurants
  const { data: restaurants } = await sb.from('restaurants')
    .select('id, name')
    .in('name', TARGET_RESTAURANTS);

  if (!restaurants || restaurants.length === 0) {
    console.log('Target restaurants not found. Looking for any 4 restaurants...');
  }

  // Fallback: pick any 4 restaurants
  let targets = restaurants ?? [];
  if (targets.length < 4) {
    const { data: fallback } = await sb.from('restaurants')
      .select('id, name').eq('is_active', true).limit(4);
    targets = fallback ?? [];
  }

  console.log(`Seeding data for: ${targets.map(r => r.name).join(', ')}`);

  for (const resto of targets) {
    console.log(`\n→ ${resto.name} (${resto.id})`);

    // 1. Page views: 90 days, 2-15 per day, deduped by visitor_id+day
    const pageViews = [];
    for (let day = 0; day < 90; day++) {
      const viewsThisDay = randomInt(2, 15);
      for (let v = 0; v < viewsThisDay; v++) {
        pageViews.push({
          restaurant_id: resto.id,
          visitor_id: `demo_visitor_${randomInt(1, 50)}`,
          created_at: randomDate(day),
        });
      }
    }
    // Insert in batches of 200
    for (let i = 0; i < pageViews.length; i += 200) {
      const { error } = await sb.from('page_views').insert(pageViews.slice(i, i + 200));
      if (error) { console.log('  page_views error:', error.message); break; }
    }
    console.log(`  ✓ ${pageViews.length} page views`);

    // 2. Reservations: 90 days, 0-5 per day
    const reservations = [];
    const statuses = ['confirmed', 'confirmed', 'confirmed', 'pending', 'cancelled'];
    for (let day = 0; day < 90; day++) {
      const count = randomInt(0, 5);
      for (let r = 0; r < count; r++) {
        reservations.push({
          restaurant_id: resto.id,
          customer_name: `Client Demo ${randomInt(1, 200)}`,
          customer_phone: randomFrom(DEMO_PHONES),
          party_size: randomInt(2, 8),
          status: randomFrom(statuses),
          created_at: randomDate(day),
        });
      }
    }
    for (let i = 0; i < reservations.length; i += 200) {
      const { error } = await sb.from('reservations').insert(reservations.slice(i, i + 200));
      if (error) { console.log('  reservations error:', error.message); break; }
    }
    console.log(`  ✓ ${reservations.length} reservations`);

    // 3. Loyalty rewards for this restaurant
    const rewards = [
      { restaurant_id: resto.id, name: 'Thé offert', description: 'Un thé à la menthe offert', points_required: 200, is_active: true },
      { restaurant_id: resto.id, name: 'Dessert gratuit', description: 'Un dessert de votre choix offert', points_required: 500, is_active: true },
      { restaurant_id: resto.id, name: '-20% sur l\'addition', description: 'Réduction de 20% sur votre addition', points_required: 1000, is_active: true },
    ];
    // Check if rewards already exist
    const { count } = await sb.from('loyalty_rewards').select('*', { count: 'exact', head: true }).eq('restaurant_id', resto.id);
    if ((count ?? 0) === 0) {
      const { error } = await sb.from('loyalty_rewards').insert(rewards);
      if (error) { console.log('  loyalty_rewards error:', error.message); }
      else console.log(`  ✓ 3 loyalty rewards created`);
    } else {
      console.log(`  ℹ loyalty rewards already exist (${count})`);
    }

    // 4. Loyalty points for demo clients
    const loyaltyPoints = [];
    for (const phone of DEMO_PHONES) {
      // first_visit bonus
      loyaltyPoints.push({ phone, restaurant_id: resto.id, points: 100, action_type: 'first_visit', created_at: randomDate(randomInt(30, 90)) });
      // Some reservations
      const numRes = randomInt(1, 5);
      for (let r = 0; r < numRes; r++) {
        loyaltyPoints.push({ phone, restaurant_id: resto.id, points: 50, action_type: 'reservation', created_at: randomDate(randomInt(1, 30)) });
      }
      // Maybe a review
      if (Math.random() > 0.5) {
        loyaltyPoints.push({ phone, restaurant_id: resto.id, points: 20, action_type: 'review', created_at: randomDate(randomInt(1, 60)) });
      }
    }
    const { error: lpError } = await sb.from('loyalty_points').insert(loyaltyPoints);
    if (lpError) console.log('  loyalty_points error:', lpError.message);
    else console.log(`  ✓ ${loyaltyPoints.length} loyalty point entries`);
  }

  console.log('\n=== DONE ===');
}

seed().catch(console.error);
