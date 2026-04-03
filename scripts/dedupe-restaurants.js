const { createClient } = require('@supabase/supabase-js');

const sb = createClient(
  'https://jecysqnbvmprcmkmfxwj.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImplY3lzcW5idm1wcmNta21meHdqIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3NDI3NTA0MSwiZXhwIjoyMDg5ODUxMDQxfQ.g4l0z1YwB9Cbze0JOvLN056qfbb0oSbAZpWbJEQsJ0g'
);

const SCORED_FIELDS = ['description', 'phone', 'address', 'image_url', 'whatsapp', 'latitude', 'longitude', 'avg_price_mad'];

function score(r) {
  return SCORED_FIELDS.filter(f => r[f] !== null && r[f] !== undefined && r[f] !== '').length;
}

async function dedupe() {
  // Fetch ALL restaurants (paginate to be safe)
  let all = [];
  let offset = 0;
  const batchSize = 1000;
  while (true) {
    const { data, error } = await sb.from('restaurants')
      .select('id, name, city, description, phone, address, image_url, whatsapp, latitude, longitude, avg_price_mad, rating')
      .range(offset, offset + batchSize - 1);
    if (error) { console.error('Fetch error:', error.message); return; }
    if (!data || data.length === 0) break;
    all = all.concat(data);
    if (data.length < batchSize) break;
    offset += batchSize;
  }

  console.log(`Total fetched: ${all.length} restaurants`);

  // Group by (name, city)
  const groups = {};
  for (const r of all) {
    const key = `${(r.name || '').trim().toLowerCase()}|||${(r.city || '').trim().toLowerCase()}`;
    if (!groups[key]) groups[key] = [];
    groups[key].push(r);
  }

  const duplicateGroups = Object.entries(groups).filter(([, v]) => v.length > 1);
  console.log(`\nFound ${duplicateGroups.length} duplicate groups:\n`);

  if (duplicateGroups.length === 0) {
    console.log('No duplicates found!');
  }

  // Show duplicates before deletion
  for (const [key, records] of duplicateGroups) {
    const [name] = key.split('|||');
    records.sort((a, b) => score(b) - score(a));
    const keep = records[0];
    const toDelete = records.slice(1);
    console.log(`  "${records[0].name}" (${records[0].city}) — ${records.length} copies`);
    console.log(`    KEEP: ${keep.id} (score=${score(keep)})`);
    for (const d of toDelete) {
      console.log(`    DEL:  ${d.id} (score=${score(d)})`);
    }
  }

  if (duplicateGroups.length === 0) return;

  console.log('\n--- Deleting duplicates...\n');
  let totalDeleted = 0;

  for (const [, records] of duplicateGroups) {
    records.sort((a, b) => score(b) - score(a));
    const toDeleteIds = records.slice(1).map(r => r.id);

    const { error: delErr } = await sb.from('restaurants').delete().in('id', toDeleteIds);
    if (delErr) {
      console.error(`  ERROR deleting ${toDeleteIds.join(',')}:`, delErr.message);
    } else {
      totalDeleted += toDeleteIds.length;
      process.stdout.write('.');
    }
  }

  console.log(`\n\nDeleted: ${totalDeleted}`);

  // Verify: check remaining duplicates
  const { data: remaining, error: verErr } = await sb.from('restaurants')
    .select('name, city')
    .eq('is_active', true);

  if (!verErr && remaining) {
    const checkGroups = {};
    for (const r of remaining) {
      const key = `${(r.name || '').trim().toLowerCase()}|||${(r.city || '').trim().toLowerCase()}`;
      checkGroups[key] = (checkGroups[key] || 0) + 1;
    }
    const stillDupe = Object.entries(checkGroups).filter(([, c]) => c > 1);
    console.log(`\nRemaining duplicates after cleanup: ${stillDupe.length}`);
    if (stillDupe.length === 0) console.log('✓ No duplicates remain!');
  }

  // Total count
  const { count } = await sb.from('restaurants').select('*', { count: 'exact', head: true });
  console.log(`Total restaurants in DB: ${count}`);
}

dedupe().catch(console.error);
