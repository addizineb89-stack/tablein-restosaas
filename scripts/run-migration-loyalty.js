// Runs the loyalty + analytics SQL migration via Supabase service role
// Node 22 has built-in fetch

const PROJECT_REF = 'jecysqnbvmprcmkmfxwj';
const SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImplY3lzcW5idm1wcmNta21meHdqIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3NDI3NTA0MSwiZXhwIjoyMDg5ODUxMDQxfQ.g4l0z1YwB9Cbze0JOvLN056qfbb0oSbAZpWbJEQsJ0g';

const SQL = `
CREATE TABLE IF NOT EXISTS public.loyalty_points (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  phone TEXT NOT NULL,
  restaurant_id UUID REFERENCES public.restaurants(id) ON DELETE CASCADE,
  points INTEGER NOT NULL DEFAULT 0,
  action_type TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.loyalty_rewards (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  restaurant_id UUID REFERENCES public.restaurants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  points_required INTEGER NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.page_views (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  restaurant_id UUID REFERENCES public.restaurants(id) ON DELETE CASCADE,
  visitor_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.loyalty_points ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loyalty_rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.page_views ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='loyalty_points' AND policyname='loyalty_points_select') THEN
    CREATE POLICY "loyalty_points_select" ON public.loyalty_points FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='loyalty_points' AND policyname='loyalty_points_insert') THEN
    CREATE POLICY "loyalty_points_insert" ON public.loyalty_points FOR INSERT WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='loyalty_rewards' AND policyname='loyalty_rewards_select') THEN
    CREATE POLICY "loyalty_rewards_select" ON public.loyalty_rewards FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='page_views' AND policyname='page_views_select') THEN
    CREATE POLICY "page_views_select" ON public.page_views FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='page_views' AND policyname='page_views_insert') THEN
    CREATE POLICY "page_views_insert" ON public.page_views FOR INSERT WITH CHECK (true);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS loyalty_points_phone_idx ON public.loyalty_points(phone);
CREATE INDEX IF NOT EXISTS loyalty_points_restaurant_idx ON public.loyalty_points(restaurant_id);
CREATE INDEX IF NOT EXISTS page_views_restaurant_idx ON public.page_views(restaurant_id);
CREATE INDEX IF NOT EXISTS page_views_created_at_idx ON public.page_views(created_at);
`;

async function run() {
  const res = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${SERVICE_KEY}`,
    },
    body: JSON.stringify({ query: SQL }),
  });

  const data = await res.json();
  if (!res.ok) {
    console.error('Management API failed:', JSON.stringify(data));
    console.log('\nPlease run this SQL manually in Supabase SQL Editor:');
    console.log(SQL);
    return;
  }
  console.log('Migration completed successfully!', data);
}

run().catch(err => {
  console.error('Error:', err.message);
  console.log('\nPlease run the SQL file manually:');
  console.log('supabase/migrations/20260404_loyalty_analytics.sql');
});
