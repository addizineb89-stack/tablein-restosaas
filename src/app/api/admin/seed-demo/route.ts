import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const ADMIN_SECRET = process.env.ADMIN_SECRET ?? 'admin1234'

function getAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}

function makeSlug(name: string): string {
  return name.toLowerCase()
    .replace(/[àáâãäå]/g, 'a').replace(/[èéêë]/g, 'e').replace(/[ìíîï]/g, 'i')
    .replace(/[òóôõö]/g, 'o').replace(/[ùúûü]/g, 'u').replace(/[ç]/g, 'c')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

const DEMO_RESTAURANTS = [
  {
    name: 'Al Fassia',
    city: 'Casablanca',
    address: 'Boulevard Zerktouni, Casablanca',
    description: 'Restaurant gastronomique marocain proposant une cuisine traditionnelle de Fès. Spécialités : pastilla au pigeon, tanjia, couscous aux sept légumes et méchoui d\'agneau rôti. Cadre luxueux avec zellige et moucharabieh.',
    cuisine_tags: ['Marocain', 'Gastronomique'],
    avg_price_mad: 250,
    rating: 4.8,
    reviews_count: 342,
    phone: '+212522201660',
    whatsapp: '+212661234501',
    image_url: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=800&q=80',
    latitude: 33.5898,
    longitude: -7.6038,
    opening_hours: [
      { day: 'Lundi', open: '12:00', close: '23:00' },
      { day: 'Mardi', open: '12:00', close: '23:00' },
      { day: 'Mercredi', open: '12:00', close: '23:00' },
      { day: 'Jeudi', open: '12:00', close: '23:00' },
      { day: 'Vendredi', open: '12:00', close: '23:30' },
      { day: 'Samedi', open: '12:00', close: '23:30' },
      { day: 'Dimanche', open: '12:00', close: '22:30' },
    ],
  },
  {
    name: 'Smash Burger Factory',
    city: 'Casablanca',
    address: 'Maarif, Rue Ibnou Toufail, Casablanca',
    description: 'Le meilleur smash burger de Casablanca ! Viande halal 100% bœuf Angus, double smash avec sauce maison, frites fraîches crinkle cut. Menu complet à partir de 75 Dh. Livraison disponible.',
    cuisine_tags: ['Burger', 'Fast Food'],
    avg_price_mad: 90,
    rating: 4.6,
    reviews_count: 218,
    phone: '+212522332211',
    whatsapp: '+212661234502',
    image_url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800&q=80',
    latitude: 33.5851,
    longitude: -7.6389,
    opening_hours: [
      { day: 'Lundi', open: '11:00', close: '00:00' },
      { day: 'Mardi', open: '11:00', close: '00:00' },
      { day: 'Mercredi', open: '11:00', close: '00:00' },
      { day: 'Jeudi', open: '11:00', close: '00:00' },
      { day: 'Vendredi', open: '11:00', close: '01:00' },
      { day: 'Samedi', open: '11:00', close: '01:00' },
      { day: 'Dimanche', open: '12:00', close: '23:30' },
    ],
  },
  {
    name: 'Pizzeria Napoli',
    city: 'Casablanca',
    address: 'Gauthier, Boulevard Rahal El Meskini, Casablanca',
    description: 'Pizzeria italienne authentique avec four à bois traditionnel. Pâte fermentée 48h, sauce tomate San Marzano, mozzarella fior di latte importée. Plus de 25 variétés de pizza dont la fameuse "Napolitaine" aux anchois.',
    cuisine_tags: ['Pizza', 'Italien'],
    avg_price_mad: 110,
    rating: 4.5,
    reviews_count: 176,
    phone: '+212522447788',
    whatsapp: '+212661234503',
    image_url: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=800&q=80',
    latitude: 33.5934,
    longitude: -7.6172,
    opening_hours: [
      { day: 'Lundi', open: '12:00', close: '23:00' },
      { day: 'Mardi', open: '12:00', close: '23:00' },
      { day: 'Mercredi', open: '12:00', close: '23:00' },
      { day: 'Jeudi', open: '12:00', close: '23:00' },
      { day: 'Vendredi', open: '12:00', close: '23:30' },
      { day: 'Samedi', open: '12:00', close: '23:30' },
      { day: 'Dimanche', open: '12:00', close: '22:00' },
    ],
  },
  {
    name: 'Sushi Tao',
    city: 'Casablanca',
    address: 'Quartier Racine, Rue Soumaya, Casablanca',
    description: 'Restaurant japonais premium au cœur de Casablanca. Chef japonais expérimenté, poisson frais livré chaque matin. Sushis, sashimis, makis California, tempura et ramens authentiques. Happy Hour 18h-20h : -30% sur les rolls.',
    cuisine_tags: ['Sushi', 'Japonais'],
    avg_price_mad: 200,
    rating: 4.7,
    reviews_count: 289,
    phone: '+212522551122',
    whatsapp: '+212661234504',
    image_url: 'https://images.unsplash.com/photo-1553621042-f6e147245754?w=800&q=80',
    latitude: 33.5887,
    longitude: -7.6276,
    opening_hours: [
      { day: 'Mardi', open: '12:00', close: '22:30' },
      { day: 'Mercredi', open: '12:00', close: '22:30' },
      { day: 'Jeudi', open: '12:00', close: '22:30' },
      { day: 'Vendredi', open: '12:00', close: '23:00' },
      { day: 'Samedi', open: '12:00', close: '23:00' },
      { day: 'Dimanche', open: '12:00', close: '22:00' },
    ],
  },
  {
    name: 'Le Petit Beyrouth',
    city: 'Casablanca',
    address: 'Ain Diab, Boulevard de la Corniche, Casablanca',
    description: 'Cuisine libanaise authentique face à l\'Atlantique. Mezzés variés (houmous, baba ghanouj, fattoush), grillades au charbon, shawarma maison et baklava artisanal. Vue mer exceptionnelle, terrasse chauffée en hiver.',
    cuisine_tags: ['Libanais', 'Méditerranéen'],
    avg_price_mad: 150,
    rating: 4.4,
    reviews_count: 198,
    phone: '+212522663344',
    whatsapp: '+212661234505',
    image_url: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=800&q=80',
    latitude: 33.5993,
    longitude: -7.6649,
    opening_hours: [
      { day: 'Lundi', open: '12:00', close: '23:30' },
      { day: 'Mardi', open: '12:00', close: '23:30' },
      { day: 'Mercredi', open: '12:00', close: '23:30' },
      { day: 'Jeudi', open: '12:00', close: '23:30' },
      { day: 'Vendredi', open: '12:00', close: '00:30' },
      { day: 'Samedi', open: '12:00', close: '00:30' },
      { day: 'Dimanche', open: '12:00', close: '23:00' },
    ],
  },
  {
    name: 'Dar Zitoun',
    city: 'Marrakech',
    address: 'Médina, Derb Arset Aouzal, Marrakech',
    description: 'Riad-restaurant au cœur de la Médina de Marrakech. Cuisine marocaine raffinée servie dans un cadre historique du XVIIe siècle. Spécialités : tagine aux pruneaux et amandes, pastilla au lait, couscous royal et thé à la menthe.',
    cuisine_tags: ['Marocain', 'Traditionnel'],
    avg_price_mad: 300,
    rating: 4.9,
    reviews_count: 412,
    phone: '+212524443322',
    whatsapp: '+212661234506',
    image_url: 'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=800&q=80',
    latitude: 31.6294,
    longitude: -7.9876,
    opening_hours: [
      { day: 'Lundi', open: '12:00', close: '22:30' },
      { day: 'Mardi', open: '12:00', close: '22:30' },
      { day: 'Mercredi', open: '12:00', close: '22:30' },
      { day: 'Jeudi', open: '12:00', close: '22:30' },
      { day: 'Vendredi', open: '12:00', close: '23:00' },
      { day: 'Samedi', open: '12:00', close: '23:00' },
      { day: 'Dimanche', open: '12:00', close: '22:00' },
    ],
  },
  {
    name: 'Ocean Grill',
    city: 'Agadir',
    address: 'Bord de mer, Avenue du Prince Moulay Abdallah, Agadir',
    description: 'Fruits de mer frais pêchés chaque matin directement au port d\'Agadir. Crevettes grillées, homard, calamar frit, poisson du jour en sauce chermoula. Tables en terrasse face à la plage d\'Agadir.',
    cuisine_tags: ['Fruits de mer', 'Poisson'],
    avg_price_mad: 180,
    rating: 4.6,
    reviews_count: 267,
    phone: '+212528223344',
    whatsapp: '+212661234507',
    image_url: 'https://images.unsplash.com/photo-1559339352-11d035aa65de?w=800&q=80',
    latitude: 30.4183,
    longitude: -9.5988,
    opening_hours: [
      { day: 'Lundi', open: '11:30', close: '22:30' },
      { day: 'Mardi', open: '11:30', close: '22:30' },
      { day: 'Mercredi', open: '11:30', close: '22:30' },
      { day: 'Jeudi', open: '11:30', close: '22:30' },
      { day: 'Vendredi', open: '11:30', close: '23:00' },
      { day: 'Samedi', open: '11:30', close: '23:00' },
      { day: 'Dimanche', open: '11:30', close: '22:00' },
    ],
  },
  {
    name: 'Café Atlas',
    city: 'Rabat',
    address: 'Avenue Mohammed V, Centre-ville, Rabat',
    description: 'Café-restaurant emblématique de Rabat depuis 1955. Petit-déjeuner marocain complet (msemen, baghrir, amlou), déjeuner rapide et thé à la menthe. Idéal pour une pause au cœur de la capitale.',
    cuisine_tags: ['Café', 'Marocain'],
    avg_price_mad: 60,
    rating: 4.3,
    reviews_count: 156,
    phone: '+212537112233',
    whatsapp: '+212661234508',
    image_url: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=800&q=80',
    latitude: 33.9946,
    longitude: -6.8550,
    opening_hours: [
      { day: 'Lundi', open: '07:00', close: '22:00' },
      { day: 'Mardi', open: '07:00', close: '22:00' },
      { day: 'Mercredi', open: '07:00', close: '22:00' },
      { day: 'Jeudi', open: '07:00', close: '22:00' },
      { day: 'Vendredi', open: '07:00', close: '22:00' },
      { day: 'Samedi', open: '08:00', close: '22:00' },
      { day: 'Dimanche', open: '08:00', close: '21:00' },
    ],
  },
  {
    name: 'Verdura',
    city: 'Casablanca',
    address: 'Quartier Anfa, Casablanca',
    description: 'Restaurant végétarien et vegan 100% bio à Casablanca. Bowls colorés, salades créatives, jus froids pressés, burgers végétaux et desserts sans lactose. Ingredients locaux de saison, certification bio.',
    cuisine_tags: ['Végétarien', 'Vegan', 'Bio'],
    avg_price_mad: 120,
    rating: 4.5,
    reviews_count: 143,
    phone: '+212522889900',
    whatsapp: '+212661234509',
    image_url: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=800&q=80',
    latitude: 33.5944,
    longitude: -7.6523,
    opening_hours: [
      { day: 'Lundi', open: '11:00', close: '21:30' },
      { day: 'Mardi', open: '11:00', close: '21:30' },
      { day: 'Mercredi', open: '11:00', close: '21:30' },
      { day: 'Jeudi', open: '11:00', close: '21:30' },
      { day: 'Vendredi', open: '11:00', close: '22:00' },
      { day: 'Samedi', open: '10:00', close: '22:00' },
      { day: 'Dimanche', open: '10:00', close: '20:00' },
    ],
  },
  {
    name: 'Le Bœuf & L\'Olive',
    city: 'Casablanca',
    address: 'Bd d\'Anfa, Casablanca',
    description: 'Brasserie française à Casablanca. Entrecôte grillée, tartare de bœuf, bavette à l\'échalote, moules marinières et frites fraîches. Cave à vins, terrasse ombragée. Service déjeuner et dîner 7j/7.',
    cuisine_tags: ['Français', 'Brasserie'],
    avg_price_mad: 220,
    rating: 4.4,
    reviews_count: 201,
    phone: '+212522334455',
    whatsapp: '+212661234510',
    image_url: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=800&q=80',
    latitude: 33.5871,
    longitude: -7.6434,
    opening_hours: [
      { day: 'Lundi', open: '12:00', close: '22:30' },
      { day: 'Mardi', open: '12:00', close: '22:30' },
      { day: 'Mercredi', open: '12:00', close: '22:30' },
      { day: 'Jeudi', open: '12:00', close: '22:30' },
      { day: 'Vendredi', open: '12:00', close: '23:00' },
      { day: 'Samedi', open: '12:00', close: '23:00' },
      { day: 'Dimanche', open: '12:00', close: '22:00' },
    ],
  },
  {
    name: 'Snack Malika',
    city: 'Casablanca',
    address: 'Quartier Hay Mohammadi, Casablanca',
    description: 'Snack populaire emblématique du quartier. Sandwiches kefta grillée, mshemmen farci, harira fraîche et jus d\'orange pressé. Idéal pour un repas rapide et savoureux à prix abordable.',
    cuisine_tags: ['Fast Food', 'Marocain'],
    avg_price_mad: 40,
    rating: 4.2,
    reviews_count: 98,
    phone: '+212522778899',
    whatsapp: '+212661234511',
    image_url: 'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?w=800&q=80',
    latitude: 33.5701,
    longitude: -7.5971,
    opening_hours: [
      { day: 'Lundi', open: '08:00', close: '23:00' },
      { day: 'Mardi', open: '08:00', close: '23:00' },
      { day: 'Mercredi', open: '08:00', close: '23:00' },
      { day: 'Jeudi', open: '08:00', close: '23:00' },
      { day: 'Vendredi', open: '08:00', close: '23:30' },
      { day: 'Samedi', open: '08:00', close: '23:30' },
      { day: 'Dimanche', open: '09:00', close: '22:00' },
    ],
  },
  {
    name: 'Riad Jnan Tamsna',
    city: 'Marrakech',
    address: 'Palmeraie, Route de Fès, Marrakech',
    description: 'Restaurant-riad haut de gamme dans la palmeraie de Marrakech. Cuisine fusion maroco-méditerranéenne. Dîner aux chandelles dans les jardins, piscine, spa. Réservation indispensable. Ouvert aux non-résidents sur réservation.',
    cuisine_tags: ['Marocain', 'Gastronomique', 'Méditerranéen'],
    avg_price_mad: 450,
    rating: 4.9,
    reviews_count: 183,
    phone: '+212524329423',
    whatsapp: '+212661234512',
    image_url: 'https://images.unsplash.com/photo-1567521464027-f127ff144326?w=800&q=80',
    latitude: 31.6721,
    longitude: -7.9653,
    opening_hours: [
      { day: 'Lundi', open: '19:00', close: '22:30' },
      { day: 'Mardi', open: '19:00', close: '22:30' },
      { day: 'Mercredi', open: '19:00', close: '22:30' },
      { day: 'Jeudi', open: '19:00', close: '22:30' },
      { day: 'Vendredi', open: '19:00', close: '23:00' },
      { day: 'Samedi', open: '12:00', close: '23:00' },
      { day: 'Dimanche', open: '12:00', close: '22:30' },
    ],
  },
  {
    name: 'Thai Orchid',
    city: 'Casablanca',
    address: 'Triangle d\'Or, Casablanca',
    description: 'Restaurant thaïlandais authentique, seul de son genre à Casablanca. Pad Thai, curry vert au lait de coco, tom yam parfumé, nem croustillants et mango sticky rice. Ingrédients importés directement de Thaïlande.',
    cuisine_tags: ['Asiatique', 'Thaï'],
    avg_price_mad: 170,
    rating: 4.6,
    reviews_count: 164,
    phone: '+212522990011',
    whatsapp: '+212661234513',
    image_url: 'https://images.unsplash.com/photo-1559314809-0d155014e29e?w=800&q=80',
    latitude: 33.5922,
    longitude: -7.6218,
    opening_hours: [
      { day: 'Mardi', open: '12:00', close: '22:30' },
      { day: 'Mercredi', open: '12:00', close: '22:30' },
      { day: 'Jeudi', open: '12:00', close: '22:30' },
      { day: 'Vendredi', open: '12:00', close: '23:00' },
      { day: 'Samedi', open: '12:00', close: '23:00' },
      { day: 'Dimanche', open: '12:00', close: '22:00' },
    ],
  },
  {
    name: 'Casa Marina',
    city: 'Tanger',
    address: 'Port de Tanger, Boulevard Mohammed VI, Tanger',
    description: 'Vue imprenable sur le détroit de Gibraltar. Poissons et fruits de mer ultra-frais, grillades de thon, loup de mer en sauce chermoula, calamar à la tanjaoui. Terrasse panoramique, idéal pour observer les ferries.',
    cuisine_tags: ['Fruits de mer', 'Méditerranéen'],
    avg_price_mad: 160,
    rating: 4.5,
    reviews_count: 221,
    phone: '+212539934455',
    whatsapp: '+212661234514',
    image_url: 'https://images.unsplash.com/photo-1498654896293-37aacf113fd9?w=800&q=80',
    latitude: 35.7900,
    longitude: -5.8123,
    opening_hours: [
      { day: 'Lundi', open: '12:00', close: '22:30' },
      { day: 'Mardi', open: '12:00', close: '22:30' },
      { day: 'Mercredi', open: '12:00', close: '22:30' },
      { day: 'Jeudi', open: '12:00', close: '22:30' },
      { day: 'Vendredi', open: '12:00', close: '23:00' },
      { day: 'Samedi', open: '12:00', close: '23:00' },
      { day: 'Dimanche', open: '12:00', close: '22:00' },
    ],
  },
  {
    name: 'Fès El Bali',
    city: 'Fès',
    address: 'Médina, Rue Talaa Sghira, Fès El Bali',
    description: 'Cuisine fassi authentique dans un palais du XIXe siècle. La tanjia de Fès (spécialité exclusive), le couscous aux sept légumes du vendredi, bastilla au pigeon et cornes de gazelle artisanales. Spectacle de musique andalouse chaque soir.',
    cuisine_tags: ['Marocain', 'Traditionnel', 'Gastronomique'],
    avg_price_mad: 280,
    rating: 4.8,
    reviews_count: 334,
    phone: '+212535634422',
    whatsapp: '+212661234515',
    image_url: 'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=800&q=80',
    latitude: 34.0638,
    longitude: -4.9802,
    opening_hours: [
      { day: 'Lundi', open: '12:00', close: '22:30' },
      { day: 'Mardi', open: '12:00', close: '22:30' },
      { day: 'Mercredi', open: '12:00', close: '22:30' },
      { day: 'Jeudi', open: '12:00', close: '22:30' },
      { day: 'Vendredi', open: '12:00', close: '23:00' },
      { day: 'Samedi', open: '12:00', close: '23:00' },
      { day: 'Dimanche', open: '12:00', close: '22:00' },
    ],
  },
  {
    name: 'Burger Republic',
    city: 'Rabat',
    address: 'Agdal, Avenue de France, Rabat',
    description: 'Burgers artisanaux haut de gamme à Rabat. Pain brioché fait maison, steaks de 180g cuits à la perfection, sauces secrètes, fromages fondants. Menu étudiant -20% de 11h à 14h. Livraison gratuite à Agdal et Hay Riad.',
    cuisine_tags: ['Burger', 'Américain'],
    avg_price_mad: 95,
    rating: 4.4,
    reviews_count: 187,
    phone: '+212537556677',
    whatsapp: '+212661234516',
    image_url: 'https://images.unsplash.com/photo-1586190848861-99aa4a171e90?w=800&q=80',
    latitude: 33.9877,
    longitude: -6.8476,
    opening_hours: [
      { day: 'Lundi', open: '11:00', close: '00:00' },
      { day: 'Mardi', open: '11:00', close: '00:00' },
      { day: 'Mercredi', open: '11:00', close: '00:00' },
      { day: 'Jeudi', open: '11:00', close: '00:00' },
      { day: 'Vendredi', open: '11:00', close: '01:00' },
      { day: 'Samedi', open: '11:00', close: '01:00' },
      { day: 'Dimanche', open: '12:00', close: '23:00' },
    ],
  },
  {
    name: 'Saveurs d\'Orient',
    city: 'Casablanca',
    address: 'CIL, Avenue des FAR, Casablanca',
    description: 'Cuisine libanaise et orientale au cœur de Casablanca. Grand buffet de mezzés (30 plats différents), grillades au charbon, kebbé au four, cheikh el-mahshi et knafeh au fromage. Réservations groupes acceptées.',
    cuisine_tags: ['Libanais', 'Oriental'],
    avg_price_mad: 140,
    rating: 4.3,
    reviews_count: 156,
    phone: '+212522223344',
    whatsapp: '+212661234517',
    image_url: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=800&q=80',
    latitude: 33.5967,
    longitude: -7.6141,
    opening_hours: [
      { day: 'Lundi', open: '12:00', close: '23:00' },
      { day: 'Mardi', open: '12:00', close: '23:00' },
      { day: 'Mercredi', open: '12:00', close: '23:00' },
      { day: 'Jeudi', open: '12:00', close: '23:00' },
      { day: 'Vendredi', open: '12:00', close: '23:30' },
      { day: 'Samedi', open: '12:00', close: '23:30' },
      { day: 'Dimanche', open: '12:00', close: '22:30' },
    ],
  },
  {
    name: 'Green Bowl',
    city: 'Marrakech',
    address: 'Guéliz, Rue de la Liberté, Marrakech',
    description: 'Le restaurant healthy de référence à Marrakech. Açaï bowls, smoothies detox, wraps quinoa, salades de superfoods et granolas maison. Spécial brunch le week-end. Idéal après une session de yoga ou un hammam.',
    cuisine_tags: ['Végétarien', 'Vegan', 'Healthy'],
    avg_price_mad: 130,
    rating: 4.5,
    reviews_count: 112,
    phone: '+212524432211',
    whatsapp: '+212661234518',
    image_url: 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=800&q=80',
    latitude: 31.6341,
    longitude: -8.0026,
    opening_hours: [
      { day: 'Lundi', open: '08:00', close: '21:00' },
      { day: 'Mardi', open: '08:00', close: '21:00' },
      { day: 'Mercredi', open: '08:00', close: '21:00' },
      { day: 'Jeudi', open: '08:00', close: '21:00' },
      { day: 'Vendredi', open: '08:00', close: '21:30' },
      { day: 'Samedi', open: '08:00', close: '22:00' },
      { day: 'Dimanche', open: '09:00', close: '21:00' },
    ],
  },
  {
    name: 'Pizzeria Da Vinci',
    city: 'Marrakech',
    address: 'Guéliz, Avenue Mohammed V, Marrakech',
    description: 'Pizzeria tenue par une famille italienne installée à Marrakech depuis 20 ans. Four à bois traditionnel, pâte maison levée 24h, ingrédients importés d\'Italie. 40 types de pizzas dont la spéciale Marrakchia aux épices locales.',
    cuisine_tags: ['Pizza', 'Italien'],
    avg_price_mad: 120,
    rating: 4.6,
    reviews_count: 243,
    phone: '+212524431100',
    whatsapp: '+212661234519',
    image_url: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=800&q=80',
    latitude: 31.6368,
    longitude: -8.0040,
    opening_hours: [
      { day: 'Lundi', open: '12:00', close: '23:00' },
      { day: 'Mardi', open: '12:00', close: '23:00' },
      { day: 'Mercredi', open: '12:00', close: '23:00' },
      { day: 'Jeudi', open: '12:00', close: '23:00' },
      { day: 'Vendredi', open: '12:00', close: '23:30' },
      { day: 'Samedi', open: '12:00', close: '23:30' },
      { day: 'Dimanche', open: '12:00', close: '22:30' },
    ],
  },
  {
    name: 'Le Comptoir de l\'Ocre',
    city: 'Casablanca',
    address: 'Ain Sebaa, Boulevard Bir Anzarane, Casablanca',
    description: 'Restaurant marocain moderne qui réinterprète les classiques. Tapas marocains, mini-tagines de dégustation, brochettes d\'agneau aux épices ras el hanout et cocktails sans alcool à base de fleur d\'oranger et de rose.',
    cuisine_tags: ['Marocain', 'Fusion'],
    avg_price_mad: 190,
    rating: 4.7,
    reviews_count: 176,
    phone: '+212522441122',
    whatsapp: '+212661234520',
    image_url: 'https://images.unsplash.com/photo-1547592180-85f173990554?w=800&q=80',
    latitude: 33.6073,
    longitude: -7.5469,
    opening_hours: [
      { day: 'Mardi', open: '12:00', close: '22:30' },
      { day: 'Mercredi', open: '12:00', close: '22:30' },
      { day: 'Jeudi', open: '12:00', close: '22:30' },
      { day: 'Vendredi', open: '12:00', close: '23:30' },
      { day: 'Samedi', open: '12:00', close: '23:30' },
      { day: 'Dimanche', open: '12:00', close: '22:00' },
    ],
  },
]

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}))
  const secret = body.secret ?? request.headers.get('x-admin-secret')

  if (secret !== ADMIN_SECRET) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  const supabase = getAdminClient()
  const results: { name: string; status: string; id?: string; error?: string }[] = []
  const insertedIds: string[] = []

  // Fetch or create a demo owner user
  let demoOwnerId: string
  const demoEmail = 'demo-owner@tablein.ma'
  const { data: existingUser } = await supabase.auth.admin.listUsers()
  const existing = existingUser?.users?.find((u) => u.email === demoEmail)

  if (existing) {
    demoOwnerId = existing.id
  } else {
    const { data: newUser, error: createErr } = await supabase.auth.admin.createUser({
      email: demoEmail,
      password: 'tablein-demo-2026',
      email_confirm: true,
      user_metadata: { full_name: 'Demo Owner' },
    })
    if (createErr || !newUser.user) {
      return NextResponse.json({ error: `Cannot create demo user: ${createErr?.message}` }, { status: 500 })
    }
    demoOwnerId = newUser.user.id
    // Wait for profile trigger
    await new Promise(r => setTimeout(r, 800))
  }

  // Get Pro plan id
  const { data: planData } = await supabase
    .from('subscription_plans')
    .select('id')
    .eq('name', 'pro')
    .single()
  const planId = planData ? (planData as { id: string }).id : null

  for (const r of DEMO_RESTAURANTS) {
    try {
      // Skip if already exists
      const { data: dup } = await supabase
        .from('restaurants')
        .select('id')
        .ilike('name', r.name)
        .eq('city', r.city)
        .maybeSingle()

      if (dup) {
        results.push({ name: r.name, status: 'skipped (already exists)', id: (dup as { id: string }).id })
        insertedIds.push((dup as { id: string }).id)
        continue
      }

      const baseSlug = makeSlug(r.name)
      const { data: slugCheck } = await supabase.from('restaurants').select('id').eq('slug', baseSlug).maybeSingle()
      const slug = slugCheck ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug

      const { data: resto, error: restoErr } = await supabase.from('restaurants').insert({
        owner_id: demoOwnerId,
        name: r.name,
        slug,
        city: r.city,
        address: r.address,
        description: r.description,
        cuisine_tags: r.cuisine_tags,
        avg_price_mad: r.avg_price_mad,
        rating: r.rating,
        reviews_count: r.reviews_count,
        phone: r.phone,
        whatsapp: r.whatsapp,
        image_url: r.image_url,
        latitude: r.latitude,
        longitude: r.longitude,
        opening_hours: r.opening_hours,
        is_active: true,
      }).select('id').single()

      if (restoErr) {
        results.push({ name: r.name, status: 'error', error: restoErr.message })
        continue
      }

      const restoId = (resto as { id: string }).id
      insertedIds.push(restoId)

      // Time slots (all 7 days, 12h-22h)
      const slots = []
      for (let day = 0; day <= 6; day++) {
        for (let hour = 12; hour <= 21; hour++) {
          slots.push({
            restaurant_id: restoId,
            day_of_week: day,
            start_time: `${String(hour).padStart(2, '0')}:00`,
            end_time: `${String(hour + 1).padStart(2, '0')}:00`,
            capacity: 20,
            is_active: true,
          })
        }
      }
      await supabase.from('time_slots').insert(slots)

      // Trial subscription
      if (planId) {
        const trialEnd = new Date()
        trialEnd.setDate(trialEnd.getDate() + 30)
        await supabase.from('subscriptions').insert({
          restaurant_id: restoId,
          plan_id: planId,
          status: 'trial',
          trial_ends_at: trialEnd.toISOString(),
          current_period_end: trialEnd.toISOString(),
        })
      }

      results.push({ name: r.name, status: 'created', id: restoId })
    } catch (e) {
      results.push({ name: r.name, status: 'error', error: String(e) })
    }
  }

  // --- Seed 5 demo promotions ---
  const promoResults: { title: string; status: string; error?: string }[] = []

  if (insertedIds.length >= 5) {
    const today = new Date()
    const endDate = new Date(today)
    endDate.setDate(endDate.getDate() + 14) // 2 weeks

    const urgentEnd = new Date(today)
    urgentEnd.setDate(urgentEnd.getDate() + 2) // expires in 2 days

    const DEMO_PROMOS = [
      {
        restaurant_id: insertedIds[0],
        title: '🎉 Menu découverte -20%',
        description: 'Profitez de 20% de réduction sur tout le menu gastronomique pendant 2 semaines. Idéal pour découvrir notre cuisine.',
        promo_type: 'percentage',
        discount_value: 20,
        start_date: today.toISOString().split('T')[0],
        end_date: endDate.toISOString().split('T')[0],
        status: 'active',
        active_days: ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'],
        image_url: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=800&q=80',
      },
      {
        restaurant_id: insertedIds[1],
        title: '🍔 Burger + Frites à 69 Dh',
        description: 'Offre spéciale midi : notre Smash Burger signature avec frites et boisson à seulement 69 Dh. Valable du lundi au vendredi de 11h à 15h.',
        promo_type: 'fixed_price',
        discount_value: 69,
        start_date: today.toISOString().split('T')[0],
        end_date: endDate.toISOString().split('T')[0],
        status: 'active',
        active_days: ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'],
        active_hours_start: '11:00',
        active_hours_end: '15:00',
        image_url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800&q=80',
      },
      {
        restaurant_id: insertedIds[3],
        title: '🍣 Happy Hour Sushi -30%',
        description: 'Tous les soirs de 18h à 20h : -30% sur tous les rolls et makis. La meilleure offre sushi de Casablanca !',
        promo_type: 'percentage',
        discount_value: 30,
        start_date: today.toISOString().split('T')[0],
        end_date: urgentEnd.toISOString().split('T')[0],
        status: 'active',
        active_days: ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'],
        active_hours_start: '18:00',
        active_hours_end: '20:00',
        image_url: 'https://images.unsplash.com/photo-1553621042-f6e147245754?w=800&q=80',
      },
      {
        restaurant_id: insertedIds[5],
        title: '🏯 Dîner romantique à Marrakech',
        description: 'Réservez un dîner pour 2 personnes et recevez un thé à la menthe et des cornes de gazelle offerts. Décor de riad authentique, expérience inoubliable.',
        promo_type: 'special',
        discount_value: null,
        start_date: today.toISOString().split('T')[0],
        end_date: endDate.toISOString().split('T')[0],
        status: 'active',
        active_days: ['Vendredi', 'Samedi', 'Dimanche'],
        image_url: 'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=800&q=80',
      },
      {
        restaurant_id: insertedIds[8],
        title: '🌿 Menu Vegan Complet à 99 Dh',
        description: 'Bowl + jus pressé + dessert vegan à seulement 99 Dh. Profitez de nos ingrédients bio locaux à prix exceptionnel.',
        promo_type: 'fixed_price',
        discount_value: 99,
        start_date: today.toISOString().split('T')[0],
        end_date: endDate.toISOString().split('T')[0],
        status: 'active',
        active_days: ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'],
        image_url: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=800&q=80',
      },
    ]

    for (const promo of DEMO_PROMOS) {
      const { error } = await supabase.from('promotions').insert(promo)
      if (error) {
        promoResults.push({ title: promo.title, status: 'error', error: error.message })
      } else {
        promoResults.push({ title: promo.title, status: 'created' })
      }
    }
  }

  const created = results.filter(r => r.status === 'created').length
  const skipped = results.filter(r => r.status.startsWith('skipped')).length
  const errors = results.filter(r => r.status === 'error').length
  const promosCreated = promoResults.filter(p => p.status === 'created').length

  return NextResponse.json({
    summary: {
      restaurants: { created, skipped, errors, total: results.length },
      promotions: { created: promosCreated, total: promoResults.length },
    },
    restaurants: results,
    promotions: promoResults,
  })
}
