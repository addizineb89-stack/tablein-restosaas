const { createClient } = require('@supabase/supabase-js');

const sb = createClient(
  'https://jecysqnbvmprcmkmfxwj.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImplY3lzcW5idm1wcmNta21meHdqIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3NDI3NTA0MSwiZXhwIjoyMDg5ODUxMDQxfQ.g4l0z1YwB9Cbze0JOvLN056qfbb0oSbAZpWbJEQsJ0g'
);

const IMAGES = {
  Marocain: [
    'https://images.unsplash.com/photo-1585325701165-f84c2f13308a?w=600&q=80',
    'https://images.unsplash.com/photo-1541518763669-27fef04b14ea?w=600&q=80',
    'https://images.unsplash.com/photo-1590846406792-0adc7f938f1d?w=600&q=80',
    'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=600&q=80',
    'https://images.unsplash.com/photo-1547592180-85f173990554?w=600&q=80',
    'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=600&q=80',
  ],
  Burger: [
    'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&q=80',
    'https://images.unsplash.com/photo-1586190848861-99aa4a171e90?w=600&q=80',
    'https://images.unsplash.com/photo-1550547660-d9450f859349?w=600&q=80',
  ],
  Pizza: [
    'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600&q=80',
    'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=600&q=80',
    'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=600&q=80',
  ],
  Sushi: [
    'https://images.unsplash.com/photo-1553621042-f6e147245754?w=600&q=80',
    'https://images.unsplash.com/photo-1559314809-0d155014e29e?w=600&q=80',
    'https://images.unsplash.com/photo-1617196034183-421b4040ed20?w=600&q=80',
  ],
  Libanais: [
    'https://images.unsplash.com/photo-1544025162-d76694265947?w=600&q=80',
    'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=600&q=80',
  ],
  'Fruits de mer': [
    'https://images.unsplash.com/photo-1559339352-11d035aa65de?w=600&q=80',
    'https://images.unsplash.com/photo-1498654896293-37aacf113fd9?w=600&q=80',
    'https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=600&q=80',
  ],
  Vegetarien: [
    'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600&q=80',
    'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=600&q=80',
  ],
  Cafe: [
    'https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=600&q=80',
    'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=600&q=80',
    'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=600&q=80',
  ],
  Francais: [
    'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600&q=80',
    'https://images.unsplash.com/photo-1466978913421-dad2ebd01d17?w=600&q=80',
  ],
  FastFood: [
    'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?w=600&q=80',
    'https://images.unsplash.com/photo-1550547660-d9450f859349?w=600&q=80',
  ],
  Asiatique: [
    'https://images.unsplash.com/photo-1559314809-0d155014e29e?w=600&q=80',
    'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=600&q=80',
  ],
  default: [
    'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=600&q=80',
    'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=600&q=80',
    'https://images.unsplash.com/photo-1544148103-0773bf10d330?w=600&q=80',
    'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=600&q=80',
  ],
};

const DESCS = {
  Marocain: [
    'Restaurant marocain authentique proposant tajines maison, couscous aux sept légumes et pastilla au pigeon. Cuisine familiale dans un cadre chaleureux.',
    'Spécialités marocaines traditionnelles : tagine aux pruneaux, harira fraîche et cornes de gazelle artisanales. Une expérience culinaire authentique.',
    'Cuisine du terroir marocain : méchoui, rfissa et couscous royal préparés selon les recettes ancestrales transmises de génération en génération.',
    'Saveurs marocaines authentiques dans un décor traditionnel. Tajines mijotés, briouat maison et thé à la menthe servis avec hospitalité.',
  ],
  Burger: [
    'Burgers artisanaux avec viande halal fraîche et pains briochés maison. Large choix de sauces et accompagnements. Livraison disponible.',
    'Smash burgers gourmands, frites fraîches et milk-shakes. Viande 100% halal, cuisson parfaite, sauces secrètes maison.',
  ],
  Pizza: [
    'Pizzeria avec four à bois traditionnel. Pâtes fraîches, pizzas napolitaines et antipasti. Ingrédients de qualité pour une pizza savoureuse.',
    'Pizzas artisanales cuites au feu de bois, pâte fermentée 48h. Plus de 20 variétés disponibles dont des créations originales.',
  ],
  Sushi: [
    'Restaurant japonais avec sushis, makis et sashimis frais préparés à la commande. Poisson de qualité, sauce soja et wasabi authentiques.',
    'Spécialiste du sushi. Rolls California, temaki, chirashi et ramens onctueux. Chef expérimenté, produits frais quotidiens.',
  ],
  Libanais: [
    'Cuisine libanaise authentique : houmous maison, fattoush, shawarma au feu de bois et mezzés variés. Saveurs du Moyen-Orient.',
    'Restaurant libanais avec mezze complet, grillades au charbon et desserts orientaux. Knafeh et baklava maison.',
  ],
  'Fruits de mer': [
    'Fruits de mer frais pêchés chaque matin. Plateau de fruits de mer, crevettes grillées, homard et poisson du jour en sauce chermoula.',
    'Spécialiste des produits de la mer. Huîtres de Oualidia, crevettes, calamar frit et poisson grillé face à l\'Atlantique.',
  ],
  Vegetarien: [
    'Restaurant végétarien et vegan avec ingrédients bio locaux. Bowls colorés, salades créatives, jus froids et desserts sains.',
    'Cuisine plant-based avec des ingrédients de saison. Smoothies, wraps quinoa et granolas maison pour une alimentation équilibrée.',
  ],
  Cafe: [
    'Café-restaurant convivial. Petit-déjeuner marocain complet, déjeuner rapide et thé à la menthe. Ambiance chaleureuse et service souriant.',
    'Salon de thé et pâtisserie. Msemen, baghrir, viennoiseries fraîches et boissons chaudes. Idéal pour une pause gourmande.',
  ],
  Francais: [
    'Brasserie française avec cuisine de saison. Entrecôte grillée, moules marinières, tartare de bœuf et desserts maison.',
    'Restaurant français convivial : sole meunière, steak-frites et crème brûlée artisanale dans une ambiance bistrot.',
  ],
  FastFood: [
    'Restauration rapide avec sandwiches frais, salades et boissons. Service rapide, prix abordables, qualité constante.',
    'Snack populaire avec kefta grillée, merguez maison, brochettes et harira fraîche. Convivial et délicieux.',
  ],
  Asiatique: [
    'Restaurant asiatique fusion avec spécialités chinoises, thaïlandaises et vietnamiennes. Wok, nems, pad thai et soupes asiatiques.',
    'Cuisine asiatique authentique avec riz cantonnais, spring rolls et currys thaïlandais parfumés au lait de coco.',
  ],
  default: [
    'Restaurant proposant une cuisine variée et de qualité dans un cadre agréable. Service attentionné et plats préparés avec des ingrédients frais.',
    'Cuisine savoureuse dans une ambiance conviviale. Menu varié pour satisfaire tous les goûts, avec des plats préparés à la commande.',
    'Restaurant populaire apprécié pour la qualité de ses plats et son service chaleureux. Idéal pour repas en famille ou entre amis.',
  ],
};

const PRICES = {
  Marocain: 130, Burger: 85, Pizza: 95, Sushi: 175, Libanais: 140,
  'Fruits de mer': 160, Vegetarien: 100, Cafe: 55, Francais: 200, FastFood: 50, Asiatique: 120, default: 110,
};
const BASE_RATINGS = {
  Marocain: 4.1, Burger: 4.0, Pizza: 4.0, Sushi: 4.2, Libanais: 4.1,
  'Fruits de mer': 4.1, Vegetarien: 4.1, Cafe: 3.9, Francais: 4.2, FastFood: 3.8, Asiatique: 4.0, default: 4.0,
};

// Normalize tag for lookup
function normalizeTag(tag) {
  if (!tag) return 'default';
  const t = tag.toLowerCase().trim();
  if (t.includes('maroc') || t.includes('tradition') || t.includes('oriental')) return 'Marocain';
  if (t.includes('burger') || t.includes('hambur') || t.includes('smash')) return 'Burger';
  if (t.includes('pizza') || t.includes('itali') || t.includes('napol')) return 'Pizza';
  if (t.includes('sushi') || t.includes('japon') || t.includes('ramen') || t.includes('maki')) return 'Sushi';
  if (t.includes('liban') || t.includes('shawar') || t.includes('falafel')) return 'Libanais';
  if (t.includes('mer') || t.includes('poisson') || t.includes('seafood') || t.includes('crevette')) return 'Fruits de mer';
  if (t.includes('vegan') || t.includes('vegeta') || t.includes('bio') || t.includes('healthy')) return 'Vegetarien';
  if (t.includes('cafe') || t.includes('café') || t.includes('coffee') || t.includes('salon')) return 'Cafe';
  if (t.includes('fran') || t.includes('brass') || t.includes('bistro')) return 'Francais';
  if (t.includes('fast') || t.includes('snack') || t.includes('sandwich') || t.includes('panini')) return 'FastFood';
  if (t.includes('asiat') || t.includes('chinois') || t.includes('thai') || t.includes('wok')) return 'Asiatique';
  return 'default';
}

function hash(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) & 0xffff;
  return h;
}

function pickFrom(arr, id) {
  return arr[hash(id) % arr.length];
}

function getData(tags, id) {
  const normalized = (tags || []).map(normalizeTag);
  const key = normalized.find(k => k !== 'default') || 'default';
  const imgPool = IMAGES[key] || IMAGES.default;
  const descPool = DESCS[key] || DESCS.default;
  const basePrice = PRICES[key] || PRICES.default;
  const baseRating = BASE_RATINGS[key] || BASE_RATINGS.default;

  const priceVariation = ((hash(id + 'p') % 21) - 10);
  const ratingVariation = ((hash(id + 'r') % 11) - 5) * 0.05;
  const finalRating = Math.min(5.0, Math.max(3.5, +(baseRating + ratingVariation).toFixed(1)));
  const reviews = 25 + (hash(id + 'rv') % 180);

  return {
    description: pickFrom(descPool, id),
    image_url: pickFrom(imgPool, id),
    avg_price_mad: basePrice + priceVariation,
    rating: finalRating,
    reviews_count: reviews,
  };
}

async function patchAll() {
  let offset = 0;
  const batchSize = 200;
  let totalPatched = 0;

  while (true) {
    const { data, error } = await sb.from('restaurants')
      .select('id, cuisine_tags')
      .eq('is_active', true)
      .is('description', null)
      .range(offset, offset + batchSize - 1);

    if (error) { console.error('Fetch error:', error.message); break; }
    if (!data || data.length === 0) { console.log('No more rows. Done!'); break; }

    console.log(`Fetched ${data.length} rows (offset ${offset}). Updating...`);

    // Update in parallel chunks of 20
    const chunkSize = 20;
    for (let i = 0; i < data.length; i += chunkSize) {
      const chunk = data.slice(i, i + chunkSize);
      await Promise.all(chunk.map(r => {
        const d = getData(r.cuisine_tags, r.id);
        return sb.from('restaurants')
          .update(d)
          .eq('id', r.id)
          .is('description', null); // safety: only update if still null
      }));
      totalPatched += chunk.length;
      process.stdout.write('.');
    }

    console.log(`\n  => Total patched so far: ${totalPatched}`);
    offset += batchSize;
    if (data.length < batchSize) break;
  }

  console.log('\n=== FINISHED. Total patched:', totalPatched, '===');
}

patchAll().catch(console.error);
