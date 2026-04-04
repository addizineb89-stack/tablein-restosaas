// Varies ratings (3.5-4.8) and reviews_count (8-120) for all restaurants
const { createClient } = require('@supabase/supabase-js');

const sb = createClient(
  'https://jecysqnbvmprcmkmfxwj.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImplY3lzcW5idm1wcmNta21meHdqIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3NDI3NTA0MSwiZXhwIjoyMDg5ODUxMDQxfQ.g4l0z1YwB9Cbze0JOvLN056qfbb0oSbAZpWbJEQsJ0g'
);

function hash(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) & 0xffff;
  return h;
}

// Base rating by cuisine
const BASE_RATING = {
  Marocain: 4.1, Burger: 4.0, Pizza: 4.0, Sushi: 4.2, Libanais: 4.1,
  'Fruits de mer': 4.2, Vegetarien: 4.1, Cafe: 3.9, Francais: 4.2,
  FastFood: 3.8, Asiatique: 4.0, default: 4.0,
};

function normalizeTag(tag) {
  if (!tag) return 'default';
  const t = tag.toLowerCase();
  if (t.includes('maroc')) return 'Marocain';
  if (t.includes('burger') || t.includes('hambur') || t.includes('smash')) return 'Burger';
  if (t.includes('pizza')) return 'Pizza';
  if (t.includes('sushi') || t.includes('japon')) return 'Sushi';
  if (t.includes('liban')) return 'Libanais';
  if (t.includes('mer') || t.includes('poisson') || t.includes('seafood')) return 'Fruits de mer';
  if (t.includes('vegan') || t.includes('vegeta')) return 'Vegetarien';
  if (t.includes('cafe') || t.includes('café') || t.includes('coffee')) return 'Cafe';
  if (t.includes('fran') || t.includes('brass')) return 'Francais';
  if (t.includes('fast') || t.includes('snack') || t.includes('sandwich')) return 'FastFood';
  if (t.includes('asiat') || t.includes('chinois') || t.includes('thai')) return 'Asiatique';
  return 'default';
}

function computeRating(id, tags) {
  const key = (tags || []).map(normalizeTag).find(k => k !== 'default') || 'default';
  const base = BASE_RATING[key] || 4.0;
  // variation: -0.5 to +0.7, steps of 0.1
  const variation = ((hash(id + 'r2') % 13) - 5) * 0.1;
  return Math.min(4.9, Math.max(3.5, +(base + variation).toFixed(1)));
}

function computeReviews(id) {
  // Realistic range: 8-120, weighted toward lower values
  const h = hash(id + 'rv2');
  if (h % 10 < 2) return 80 + (h % 41);       // 20%: 80-120 (popular)
  if (h % 10 < 5) return 30 + (h % 40);       // 30%: 30-69 (moderate)
  return 8 + (h % 22);                          // 50%: 8-29 (normal)
}

async function fix() {
  let offset = 0;
  const batchSize = 500;
  let total = 0;

  while (true) {
    const { data, error } = await sb.from('restaurants')
      .select('id, cuisine_tags')
      .eq('is_active', true)
      .range(offset, offset + batchSize - 1);

    if (error) { console.error(error.message); break; }
    if (!data || data.length === 0) break;

    // Chunk updates 20 at a time
    const chunkSize = 20;
    for (let i = 0; i < data.length; i += chunkSize) {
      const chunk = data.slice(i, i + chunkSize);
      await Promise.all(chunk.map(r =>
        sb.from('restaurants').update({
          rating: computeRating(r.id, r.cuisine_tags),
          reviews_count: computeReviews(r.id),
        }).eq('id', r.id)
      ));
      total += chunk.length;
      process.stdout.write('.');
    }

    offset += batchSize;
    if (data.length < batchSize) break;
  }

  console.log(`\n✓ Updated ${total} restaurants`);

  // Verify: count still-identical ratings
  const { data: sample } = await sb.from('restaurants')
    .select('rating').eq('is_active', true).limit(20);
  const ratings = sample?.map(r => r.rating);
  const unique = new Set(ratings).size;
  console.log(`Sample ratings (${unique} unique out of 20): ${ratings?.join(', ')}`);
}

fix().catch(console.error);
